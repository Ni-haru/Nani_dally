import { migrate } from '@/database/migrate';
import { migrations } from '@/database/migrations';
import { crc32, createZipWriter, readZip } from '@/features/backup/zip';

import { client, creation, expense, material, order, purchase, setUp } from './helpers';
import { openTestDatabase } from './testDatabase';

const now = new Date(2026, 1, 20, 12);
const photo = (size: number, seed: number) =>
  Uint8Array.from({ length: size }, (_, index) => (index * seed) % 256);

/** A notebook with something of everything. */
async function filled() {
  const phone = await setUp();
  const { services, photos } = phone;
  photos.set('dress.jpg', photo(5000, 7));
  photos.set('receipt.jpg', photo(1234, 13));
  photos.set('unused.jpg', photo(10, 3));
  await services.settings.saveLanguage('ary');
  await services.settings.saveRyal({ shown: true, rate: 21 });
  await services.settings.installId();
  await services.expenses.create(expense({ receiptPath: 'receipt.jpg', notes: 'خبز "سخون"' }));
  const silk = await services.materials.create(material(), purchase());
  const clientId = await services.clients.create(client('فاطمة'));
  await services.measurements.create({
    clientId,
    measuredOn: '2026-02-01',
    notes: null,
    measurements: [
      { standardType: 'waist', customTypeId: null, value: 71.5, unit: 'cm', notes: null },
    ],
  });
  const creationId = await services.creations.create(
    creation({
      photos: ['dress.jpg'],
      materials: [{ materialId: silk, name: 'Silk', quantity: 2, unit: 'meter', costMinor: 9 }],
    }),
  );
  await services.orders.create(
    order(clientId, { creationId }),
    { amountMinor: 100, paidOn: '2026-02-01', notes: null },
    '2026-02-01',
  );
  return phone;
}

const tables = ['expenses', 'materials', 'clients', 'measurements', 'creations', 'orders', 'payments'];
const contents = async (db: Awaited<ReturnType<typeof setUp>>['db']) =>
  Promise.all(tables.map((table) => db.getAll(`SELECT * FROM ${table} ORDER BY id`)));

describe('backup', () => {
  it('moves everything to a new phone, photos included', async () => {
    const old = await filled();
    const { uri, fileName } = await old.services.backup.create(now);
    expect(fileName).toBe('nina_dally-2026-02-20.zip');

    const next = await setUp();
    const nextId = await next.services.settings.installId();
    await next.services.expenses.create(expense({ description: 'Will be replaced' }));
    next.exported.set(uri, old.exported.get(uri)!);

    const prepared = await next.services.backup.prepareRestore(uri);
    expect(prepared).toMatchObject({
      createdAt: now, clients: 1, creations: 1, orders: 1, expenses: 2, photos: 2,
    });
    expect((await next.services.expenses.list({ from: '2026-01-01', to: '2026-12-31' }))[0])
      .toMatchObject({ description: 'Will be replaced' });

    await prepared.restore();
    expect(await contents(next.db)).toEqual(await contents(old.db));
    expect([...next.photos.keys()].sort()).toEqual(['dress.jpg', 'receipt.jpg']);
    expect(next.photos.get('dress.jpg')).toEqual(old.photos.get('dress.jpg'));
    expect(await next.services.settings.load()).toMatchObject({
      language: 'ary',
      ryal: { rate: 21 },
    });
    // The lock belongs to the phone, not to the backup.
    expect(await next.services.settings.installId()).toBe(nextId);
  });

  it('refuses damaged, cut-off, foreign and newer files, and changes nothing', async () => {
    const phone = await filled();
    const { services, exported, staged, db } = phone;
    const { uri } = await services.backup.create(now);
    const good = exported.get(uri)!;
    const before = await contents(db);
    const attempt = async (bytes: Uint8Array) => {
      exported.set('try.zip', bytes);
      return services.backup.prepareRestore('try.zip').then(
        () => 'accepted',
        (error: { problem?: string }) => error.problem,
      );
    };

    for (const at of [0.2, 0.5, 0.95]) {
      const changed = good.slice();
      changed[Math.floor(good.length * at) - 200] ^= 0xff;
      expect(await attempt(changed)).toBe('damaged');
    }
    expect(await attempt(good.slice(0, good.length / 2))).toBe('damaged');
    expect(await attempt(new TextEncoder().encode('just a letter'))).toBe('notABackup');
    expect(await attempt(new Uint8Array())).toBe('notABackup');

    const archive = async (files: Record<string, unknown>) => {
      const parts: Uint8Array[] = [];
      const zip = createZipWriter(async (bytes) => void parts.push(bytes));
      for (const [name, value] of Object.entries(files)) {
        await zip.add(name, new TextEncoder().encode(JSON.stringify(value)));
      }
      await zip.finish();
      return new Uint8Array(Buffer.concat(parts));
    };
    const manifest = {
      app: 'nina_dally', backupVersion: 1, createdAt: now.toISOString(), databaseVersion: 2, files: [],
    };
    expect(await attempt(await archive({ 'holiday.txt': 'hello' }))).toBe('notABackup');
    expect(await attempt(await archive({ 'manifest.json': { app: 'other' } }))).toBe('notABackup');
    expect(
      await attempt(
        await archive({ 'manifest.json': { ...manifest, databaseVersion: 99 }, 'data.json': {} }),
      ),
    ).toBe('tooNew');
    // A record pointing to a client who is not in the file.
    expect(
      await attempt(
        await archive({
          'manifest.json': manifest,
          'data.json': {
            orders: [
              {
                id: 'o', reference: 'A-1', client_id: 'nobody', agreed_price_minor: 1,
                ordered_on: '2026-01-01', status: 'pending', created_at: 'x', updated_at: 'x',
              },
            ],
          },
        }),
      ),
    ).toBe('damaged');
    expect(
      await attempt(
        await archive({
          'manifest.json': manifest,
          'data.json': { clients: [{ 'id) VALUES (1); DROP TABLE clients; --': 1 }] },
        }),
      ),
    ).toBe('damaged');

    expect(await contents(db)).toEqual(before);
    expect(staged.size).toBe(0);
  });

  it('upgrades a backup made by the first version of the app', async () => {
    const first = openTestDatabase();
    await migrate(first, migrations.slice(0, 1));
    const at = '2026-01-01T00:00:00.000Z';
    await first.run(
      `INSERT INTO expenses (id, description, amount_minor, spent_on, spent_time, expense_type,
         created_at, updated_at) VALUES ('e1', 'Old', 500, '2026-01-01', '10:00', 'personal', ?, ?)`,
      [at, at],
    );
    const phone = await setUp();
    const output = await phone.files.createExport('v1.zip');
    const zip = createZipWriter(output.write);
    const json = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));
    await zip.add(
      'manifest.json',
      json({ app: 'nina_dally', backupVersion: 1, createdAt: at, databaseVersion: 1, files: [] }),
    );
    await zip.add('data.json', json({ expenses: await first.getAll('SELECT * FROM expenses') }));
    await zip.finish();
    await output.finish();

    await (await phone.services.backup.prepareRestore('v1.zip')).restore();
    const all = { from: '2026-01-01', to: '2026-12-31' };
    expect(await phone.services.expenses.list(all)).toMatchObject([{ description: 'Old' }]);
    expect((await phone.services.categories.list('personal')).length).toBeGreaterThan(0);
  });

  it('cleans up photos that nothing uses', async () => {
    const { services, photos } = await filled();
    await services.backup.removeUnusedPhotos();
    expect([...photos.keys()].sort()).toEqual(['dress.jpg', 'receipt.jpg']);
  });
});

describe('zip', () => {
  it('has the standard checksum', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('reads back what it wrote, whatever the piece size', async () => {
    const parts: Uint8Array[] = [];
    const zip = createZipWriter(async (bytes) => void parts.push(bytes));
    await zip.add('صورة.jpg', photo(300, 5));
    await zip.add('empty.txt', new Uint8Array());
    await zip.finish();
    const whole = new Uint8Array(Buffer.concat(parts));
    for (const size of [1, 7, 1000]) {
      const chunks = (async function* () {
        for (let at = 0; at < whole.length; at += size) yield whole.subarray(at, at + size);
      })();
      const files = [];
      for await (const file of readZip(chunks)) files.push([file.name, file.bytes]);
      expect(files).toEqual([['صورة.jpg', photo(300, 5)], ['empty.txt', new Uint8Array()]]);
    }
  });
});

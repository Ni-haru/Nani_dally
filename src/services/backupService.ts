import { migrate } from '@/database/migrate';
import { migrations } from '@/database/migrations';
import type { Database, SqlValue } from '@/database/types';
import { createZipWriter, readZip } from '@/features/backup/zip';
import type { FileStorage } from '@/storage/types';
import { toDayKey } from '@/utils/date';

const BACKUP_VERSION = 1;
const PHOTO_NAME = /^[\w-]+\.jpg$/;
/** Belongs to this installation of the app, so it is never copied to another. */
const LOCAL_SETTING = 'installId';

/** Parents before children, so rows can be inserted in this order. */
const tables = [
  'settings', 'categories', 'clients', 'custom_measurement_types', 'measurement_sessions',
  'measurements', 'materials', 'material_purchases', 'expenses', 'creations', 'creation_photos',
  'creation_materials', 'creation_expenses', 'orders', 'order_items', 'order_photos', 'payments',
] as const;

type Row = Record<string, SqlValue>;
type Data = Partial<Record<(typeof tables)[number], Row[]>>;

interface Manifest {
  app: 'nina_dally';
  backupVersion: number;
  createdAt: string;
  databaseVersion: number;
  files: { name: string; size: number }[];
}

export type BackupProblem = 'notABackup' | 'damaged' | 'tooNew';

export class BackupError extends Error {
  constructor(
    readonly problem: BackupProblem,
    options?: ErrorOptions,
  ) {
    super(problem, options);
    this.name = 'BackupError';
  }
}

/** A backup that passed every check and is ready to replace the current data. */
export interface PreparedRestore {
  createdAt: Date;
  clients: number;
  creations: number;
  orders: number;
  expenses: number;
  photos: number;
  restore(): Promise<void>;
  cancel(): Promise<void>;
}

type TemporaryDatabase = Database & { close: () => void | Promise<void> };

const encode = (value: unknown) => new TextEncoder().encode(JSON.stringify(value));
const decode = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder().decode(bytes));

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

function parseManifest(bytes: Uint8Array): Manifest {
  const value = decode(bytes);
  if (
    !isRecord(value) ||
    value.app !== 'nina_dally' ||
    !Number.isInteger(value.backupVersion) ||
    !Number.isInteger(value.databaseVersion) ||
    typeof value.createdAt !== 'string' ||
    Number.isNaN(Date.parse(value.createdAt)) ||
    !Array.isArray(value.files) ||
    !value.files.every(
      (file) => isRecord(file) && typeof file.name === 'string' && Number.isInteger(file.size),
    )
  ) {
    throw new BackupError('notABackup');
  }
  return value as unknown as Manifest;
}

async function readTables(db: Database): Promise<Data> {
  const data: Data = {};
  for (const table of tables) {
    data[table] = await db.getAll<Row>(`SELECT * FROM ${table} ORDER BY rowid`);
  }
  data.settings = data.settings?.filter((row) => row.key !== LOCAL_SETTING);
  return data;
}

/** Replaces every table. Must run inside a transaction. */
async function writeTables(db: Database, data: Data): Promise<void> {
  // Links between records are checked at the end, once everything is in place.
  await db.exec('PRAGMA defer_foreign_keys = ON');
  for (const table of [...tables].reverse()) {
    await db.run(
      table === 'settings'
        ? `DELETE FROM settings WHERE key <> '${LOCAL_SETTING}'`
        : `DELETE FROM ${table}`,
    );
  }
  for (const table of tables) {
    const known = new Set(
      (await db.getAll<{ name: string }>(`PRAGMA table_info(${table})`)).map(({ name }) => name),
    );
    for (const row of data[table] ?? []) {
      const columns = Object.keys(row);
      const values = Object.values(row);
      if (
        !columns.every((column) => known.has(column)) ||
        !values.every((value) => value === null || ['string', 'number'].includes(typeof value))
      ) {
        throw new Error(`Unexpected data in ${table}`);
      }
      await db.run(
        `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map(() => '?').join(', ')})`,
        values,
      );
    }
  }
}

const photoNames = async (db: Database): Promise<Set<string>> =>
  new Set(
    (
      await db.getAll<{ name: string }>(
        `SELECT photo_path AS name FROM clients WHERE photo_path IS NOT NULL
         UNION SELECT photo_path FROM materials WHERE photo_path IS NOT NULL
         UNION SELECT receipt_path FROM expenses WHERE receipt_path IS NOT NULL
         UNION SELECT path FROM creation_photos
         UNION SELECT path FROM order_photos`,
      )
    ).map(({ name }) => name),
  );

export function createBackupService(
  db: Database,
  files: FileStorage,
  openTemporary: () => Promise<TemporaryDatabase>,
) {
  /** Deletes photos that no record uses, such as those of an abandoned form. */
  const removeUnusedPhotos = async () => {
    const used = await photoNames(db);
    for (const { name } of await files.listPhotos()) {
      if (!used.has(name)) await files.deletePhoto(name);
    }
  };

  /**
   * Rebuilds the backup in a separate database. An older backup is loaded with
   * the tables of its time, then upgraded like a phone that updates the app.
   */
  const upgrade = async (data: Data, version: number): Promise<Data> => {
    const temporary = await openTemporary();
    try {
      await migrate(temporary, migrations.filter((migration) => migration.version <= version));
      await temporary.transaction(() => writeTables(temporary, data));
      await migrate(temporary, migrations);
      return await readTables(temporary);
    } finally {
      await temporary.close();
    }
  };

  return {
    removeUnusedPhotos,

    async create(now: Date): Promise<{ uri: string; fileName: string }> {
      const data = await readTables(db);
      const used = await photoNames(db);
      const photos = (await files.listPhotos()).filter(({ name }) => used.has(name));
      const manifest: Manifest = {
        app: 'nina_dally',
        backupVersion: BACKUP_VERSION,
        createdAt: now.toISOString(),
        databaseVersion: migrations.at(-1)?.version ?? 0,
        files: photos,
      };
      const fileName = `nina_dally-${toDayKey(now)}.zip`;
      const output = await files.createExport(fileName);
      const zip = createZipWriter(output.write);
      await zip.add('manifest.json', encode(manifest));
      await zip.add('data.json', encode(data));
      for (const { name } of photos) await zip.add(`photos/${name}`, await files.readPhoto(name));
      await zip.finish();
      return { uri: await output.finish(), fileName };
    },

    /** Checks a backup completely. Nothing changes until `restore` is called. */
    async prepareRestore(uri: string): Promise<PreparedRestore> {
      await files.discardStagedPhotos();
      let manifest: Manifest | null = null;
      try {
        let data: Data | null = null;
        const missing = new Map<string, number>();

        for await (const { name, bytes } of readZip(files.readChunks(uri))) {
          if (!manifest) {
            if (name !== 'manifest.json') throw new BackupError('notABackup');
            manifest = parseManifest(bytes);
            if (
              manifest.backupVersion > BACKUP_VERSION ||
              manifest.databaseVersion > (migrations.at(-1)?.version ?? 0)
            ) {
              throw new BackupError('tooNew');
            }
            for (const file of manifest.files) missing.set(file.name, file.size);
          } else if (name === 'data.json') {
            const value = decode(bytes);
            if (!isRecord(value)) throw new BackupError('damaged');
            data = value as Data;
          } else {
            const photo = name.replace(/^photos\//, '');
            if (!PHOTO_NAME.test(photo) || missing.get(photo) !== bytes.length) {
              throw new BackupError('damaged');
            }
            await files.stagePhoto(photo, bytes);
            missing.delete(photo);
          }
        }
        if (!manifest || !data || missing.size > 0) throw new BackupError('damaged');

        const { databaseVersion, createdAt, files: photos } = manifest;
        const ready = await upgrade(data, databaseVersion);
        const countOf = (table: keyof Data) =>
          (ready[table] ?? []).filter((row) => !row.deleted_at).length;
        return {
          createdAt: new Date(createdAt),
          clients: countOf('clients'),
          creations: countOf('creations'),
          orders: countOf('orders'),
          expenses: countOf('expenses'),
          photos: photos.length,
          async restore() {
            // Photos first: they have unique names, so adding them harms nothing
            // if the next step fails. The records are replaced all at once.
            await files.commitStagedPhotos();
            await db.transaction(() => writeTables(db, ready));
            await removeUnusedPhotos();
          },
          cancel: () => files.discardStagedPhotos(),
        };
      } catch (error) {
        await files.discardStagedPhotos();
        if (error instanceof BackupError) throw error;
        throw new BackupError(manifest ? 'damaged' : 'notABackup', { cause: error });
      }
    },
  };
}

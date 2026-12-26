import { migrate } from '@/database/migrate';
import { migrations } from '@/database/migrations';
import type { CreationDraft } from '@/features/creations/types';
import type { ExpenseDraft } from '@/features/expenses/types';
import type { MaterialDraft, PurchaseDraft } from '@/features/materials/types';
import type { OrderDraft } from '@/features/orders/types';
import { createServices } from '@/services';
import type { FileStorage } from '@/storage/types';

import { openTestDatabase } from './testDatabase';

/** The phone's folders, in memory. */
export function createTestFiles() {
  const photos = new Map<string, Uint8Array>();
  const staged = new Map<string, Uint8Array>();
  const exported = new Map<string, Uint8Array>();
  const files: FileStorage = {
    init: async () => {},
    photoUri: (name) => `file:///photos/${name}`,
    savePhoto: async () => {
      throw new Error('Not used in tests');
    },
    listPhotos: async () => [...photos].map(([name, bytes]) => ({ name, size: bytes.length })),
    readPhoto: async (name) => photos.get(name) ?? new Uint8Array(),
    photoAsBase64: async (name) => Buffer.from(photos.get(name) ?? []).toString('base64'),
    deletePhoto: async (name) => void photos.delete(name),
    stagePhoto: async (name, bytes) => void staged.set(name, bytes),
    commitStagedPhotos: async () => {
      for (const [name, bytes] of staged) photos.set(name, bytes);
      staged.clear();
    },
    discardStagedPhotos: async () => staged.clear(),
    createExport: async (fileName) => {
      const parts: Uint8Array[] = [];
      return {
        write: async (bytes) => void parts.push(bytes.slice()),
        finish: async () => {
          exported.set(fileName, new Uint8Array(Buffer.concat(parts)));
          return fileName;
        },
      };
    },
    // Small pieces, as a real file would be read.
    async *readChunks(uri) {
      const bytes = exported.get(uri) ?? new Uint8Array();
      for (let at = 0; at < bytes.length; at += 1000) yield bytes.subarray(at, at + 1000);
    },
  };
  return { files, photos, staged, exported };
}

export async function setUp() {
  const db = openTestDatabase();
  await migrate(db, migrations);
  const storage = createTestFiles();
  return {
    db,
    ...storage,
    services: createServices(db, storage.files, async () => openTestDatabase()),
  };
}

export const expense = (changes: Partial<ExpenseDraft> = {}): ExpenseDraft => ({
  description: 'Bread',
  amountMinor: 1000,
  spentOn: '2026-02-15',
  spentTime: '10:00',
  type: 'personal',
  categoryId: null,
  receiptPath: null,
  notes: null,
  ...changes,
});

export const material = (changes: Partial<MaterialDraft> = {}): MaterialDraft => ({
  name: 'Silk',
  categoryId: 'material-fabric',
  photoPath: null,
  unit: 'meter',
  quantity: 0,
  notes: null,
  ...changes,
});

export const purchase = (changes: Partial<PurchaseDraft> = {}): PurchaseDraft => ({
  quantity: 10,
  totalMinor: 50000,
  supplier: null,
  purchasedOn: '2026-02-10',
  notes: null,
  addToExpenses: true,
  ...changes,
});

export const creation = (changes: Partial<CreationDraft> = {}): CreationDraft => ({
  name: 'Blue caftan',
  description: null,
  createdOn: '2026-02-12',
  status: 'available',
  soldOn: null,
  notes: null,
  photos: [],
  materials: [],
  extras: [],
  laborMinor: 0,
  sellingPriceMinor: null,
  discountMinor: 0,
  deliveryMinor: 0,
  ...changes,
});

export const order = (
  clientId: string,
  changes: Partial<OrderDraft> = {},
): OrderDraft => ({
  clientId,
  creationId: null,
  description: 'Green djellaba',
  photos: [],
  measurementSessionId: null,
  agreedPriceMinor: 80000,
  orderedOn: '2026-02-01',
  dueOn: null,
  status: 'pending',
  notes: null,
  ...changes,
});

export const client = (fullName = 'Khadija') => ({
  fullName,
  phone: null,
  photoPath: null,
  notes: null,
});

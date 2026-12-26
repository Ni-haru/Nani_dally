import { newId } from '@/utils/id';

import { MAX_PHOTO_SIDE, type FileStorage } from './types';

/** Browser preview only. Photos are kept in IndexedDB instead of a folder. */
const urls = new Map<string, string>();
const staged = new Map<string, Blob>();

const request = <T>(action: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    action.onsuccess = () => resolve(action.result);
    action.onerror = () => reject(action.error);
  });

async function store(mode: IDBTransactionMode) {
  const open = indexedDB.open('nina_dally-photos', 1);
  open.onupgradeneeded = () => open.result.createObjectStore('photos');
  return (await request(open)).transaction('photos', mode).objectStore('photos');
}

async function put(name: string, blob: Blob) {
  await request((await store('readwrite')).put(blob, name));
  urls.set(name, URL.createObjectURL(blob));
}

const get = async (name: string): Promise<Blob> => request((await store('readonly')).get(name));

export const fileStorage: FileStorage = {
  async init() {
    for (const key of await request((await store('readonly')).getAllKeys())) {
      const name = String(key);
      urls.set(name, URL.createObjectURL(await get(name)));
    }
  },
  photoUri: (name) => urls.get(name) ?? '',
  async savePhoto(sourceUri) {
    const bitmap = await createImageBitmap(await (await fetch(sourceUri)).blob());
    const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.8));
    if (!blob) throw new Error('The photo could not be read');
    const name = `${newId()}.jpg`;
    await put(name, blob);
    return name;
  },
  async listPhotos() {
    const names = [...urls.keys()];
    return Promise.all(names.map(async (name) => ({ name, size: (await get(name)).size })));
  },
  readPhoto: async (name) => new Uint8Array(await (await get(name)).arrayBuffer()),
  async photoAsBase64(name) {
    const reader = new FileReader();
    reader.readAsDataURL(await get(name));
    await new Promise((done) => (reader.onload = done));
    return String(reader.result).split(',')[1];
  },
  async deletePhoto(name) {
    await request((await store('readwrite')).delete(name));
    urls.delete(name);
  },
  async stagePhoto(name, bytes) {
    staged.set(name, new Blob([bytes.slice()], { type: 'image/jpeg' }));
  },
  async commitStagedPhotos() {
    for (const [name, blob] of staged) await put(name, blob);
    staged.clear();
  },
  discardStagedPhotos: async () => staged.clear(),
  async createExport() {
    const parts: BlobPart[] = [];
    return {
      write: async (bytes) => {
        parts.push(bytes.slice());
      },
      finish: async () => URL.createObjectURL(new Blob(parts)),
    };
  },
  async *readChunks(uri) {
    yield new Uint8Array(await (await fetch(uri)).arrayBuffer());
  },
};

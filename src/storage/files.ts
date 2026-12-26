import { Directory, File, FileMode, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import { newId } from '@/utils/id';

import { MAX_PHOTO_SIDE, type FileStorage } from './types';

const CHUNK = 256 * 1024;

const photos = () => new Directory(Paths.document, 'photos');
const staging = () => new Directory(Paths.cache, 'restore');
const exportsFolder = () => new Directory(Paths.cache, 'exports');

const emptyFolder = (folder: Directory) => {
  if (folder.exists) folder.delete();
  folder.create({ intermediates: true, idempotent: true });
};

const filesIn = (folder: Directory) =>
  folder.exists ? folder.list().filter((item): item is File => item instanceof File) : [];

export const fileStorage: FileStorage = {
  async init() {
    photos().create({ intermediates: true, idempotent: true });
  },

  photoUri: (name) => new File(photos(), name).uri,

  async savePhoto(sourceUri) {
    let image = await ImageManipulator.manipulate(sourceUri).renderAsync();
    if (Math.max(image.width, image.height) > MAX_PHOTO_SIDE) {
      const size =
        image.width >= image.height ? { width: MAX_PHOTO_SIDE } : { height: MAX_PHOTO_SIDE };
      image = await ImageManipulator.manipulate(image).resize(size).renderAsync();
    }
    const saved = await image.saveAsync({ compress: 0.8, format: SaveFormat.JPEG });
    const name = `${newId()}.jpg`;
    await new File(saved.uri).move(new File(photos(), name));
    return name;
  },

  listPhotos: async () => filesIn(photos()).map((file) => ({ name: file.name, size: file.size })),
  readPhoto: (name) => new File(photos(), name).bytes(),
  photoAsBase64: (name) => new File(photos(), name).base64(),

  async deletePhoto(name) {
    const file = new File(photos(), name);
    if (file.exists) file.delete();
  },

  async stagePhoto(name, bytes) {
    staging().create({ intermediates: true, idempotent: true });
    const file = new File(staging(), name);
    file.create({ overwrite: true });
    await file.write(bytes);
  },

  async commitStagedPhotos() {
    for (const file of filesIn(staging())) {
      await file.move(new File(photos(), file.name), { overwrite: true });
    }
  },

  discardStagedPhotos: async () => emptyFolder(staging()),

  async createExport(fileName) {
    emptyFolder(exportsFolder());
    const file = new File(exportsFolder(), fileName);
    file.create();
    const handle = file.open(FileMode.WriteOnly);
    return {
      write: (bytes) => handle.writeBytes(bytes),
      async finish() {
        handle.close();
        return file.uri;
      },
    };
  },

  async *readChunks(uri) {
    const handle = new File(uri).open(FileMode.ReadOnly);
    try {
      while (true) {
        const bytes = await handle.readBytes(CHUNK);
        if (bytes.length === 0) return;
        yield bytes;
      }
    } finally {
      handle.close();
    }
  },
};

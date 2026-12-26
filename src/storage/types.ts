export interface StoredPhoto {
  name: string;
  size: number;
}

/**
 * Photos and files on the phone. The database keeps only a photo's file name:
 * iOS moves the app's folder on every update, so full paths would break.
 */
export interface FileStorage {
  init(): Promise<void>;
  /** Address of a photo for an <Image>. */
  photoUri(name: string): string;
  /** Copies a picked photo into the app, made smaller, and returns its name. */
  savePhoto(sourceUri: string): Promise<string>;
  listPhotos(): Promise<StoredPhoto[]>;
  readPhoto(name: string): Promise<Uint8Array>;
  photoAsBase64(name: string): Promise<string>;
  deletePhoto(name: string): Promise<void>;

  /** Restoring a backup puts photos aside first, and keeps them only if all is well. */
  stagePhoto(name: string, bytes: Uint8Array): Promise<void>;
  commitStagedPhotos(): Promise<void>;
  discardStagedPhotos(): Promise<void>;

  /** Writes a file piece by piece, so large backups do not fill the memory. */
  createExport(fileName: string): Promise<ExportWriter>;
  readChunks(uri: string): AsyncIterable<Uint8Array>;
}

export interface ExportWriter {
  write(bytes: Uint8Array): Promise<void>;
  /** Closes the file and returns its address. */
  finish(): Promise<string>;
}

/** Longest side of a stored photo, in pixels: sharp in a PDF, light in a backup. */
export const MAX_PHOTO_SIDE = 1600;

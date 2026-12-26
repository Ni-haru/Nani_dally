export type FileType = 'application/pdf' | 'application/zip' | 'text/csv' | 'image/jpeg';

/** Browser preview only: files are downloaded instead of shared. */
export async function shareFile(uri: string, _type: FileType, fileName: string): Promise<void> {
  const link = document.createElement('a');
  link.href = uri;
  link.download = fileName;
  link.click();
}

export async function shareText(message: string): Promise<void> {
  await navigator.clipboard.writeText(message);
}

export const canSaveToFolder = false;

export const saveToFolder = async (_uri: string, _type: FileType, _fileName: string) => false;

/** The browser keeps the page as HTML; phones make a real PDF. */
export async function createPdf(html: string, _fileName: string): Promise<string> {
  return URL.createObjectURL(new Blob([html], { type: 'text/html' }));
}

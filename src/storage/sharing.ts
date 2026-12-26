import { Directory, File, FileMode } from 'expo-file-system';
import { printToFileAsync } from 'expo-print';
import { shareAsync } from 'expo-sharing';
import { Platform, Share } from 'react-native';

export type FileType = 'application/pdf' | 'application/zip' | 'text/csv' | 'image/jpeg';

const appleTypes: Record<FileType, string> = {
  'application/pdf': 'com.adobe.pdf',
  'application/zip': 'public.zip-archive',
  'text/csv': 'public.comma-separated-values-text',
  'image/jpeg': 'public.jpeg',
};

/** Opens the phone's share menu: WhatsApp, email, Drive… */
export const shareFile = (uri: string, type: FileType, _fileName: string): Promise<void> =>
  shareAsync(uri, { mimeType: type, UTI: appleTypes[type] });

export async function shareText(message: string): Promise<void> {
  await Share.share({ message });
}

/** On iPhone the share menu already offers "Save to Files". */
export const canSaveToFolder = Platform.OS === 'android';

/** Lets her pick a folder. Returns false if she changed her mind. */
export async function saveToFolder(
  uri: string,
  type: FileType,
  fileName: string,
): Promise<boolean> {
  let folder: Directory;
  try {
    folder = await Directory.pickDirectoryAsync();
  } catch {
    return false;
  }
  const source = new File(uri).open(FileMode.ReadOnly);
  const target = folder.createFile(fileName, type).open(FileMode.WriteOnly);
  try {
    while (true) {
      const bytes = await source.readBytes(256 * 1024);
      if (bytes.length === 0) return true;
      await target.writeBytes(bytes);
    }
  } finally {
    source.close();
    target.close();
  }
}

/** Turns a web page into an A4 PDF and gives the file a readable name. */
export async function createPdf(html: string, fileName: string): Promise<string> {
  const { uri } = await printToFileAsync({ html, width: 595, height: 842, textZoom: 100 });
  const file = new File(uri);
  const named = new File(file.parentDirectory, fileName);
  if (named.exists) named.delete();
  file.rename(fileName);
  return file.uri;
}

import { ElMessiri_600SemiBold } from '@expo-google-fonts/el-messiri/600SemiBold';
import { PlayfairDisplay_600SemiBold } from '@expo-google-fonts/playfair-display/600SemiBold';
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { Tajawal_400Regular } from '@expo-google-fonts/tajawal/400Regular';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { Platform } from 'react-native';

async function asBase64(module: number): Promise<string> {
  const asset = await Asset.fromModule(module).downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  if (Platform.OS !== 'web') return new File(uri).base64();
  const bytes = new Uint8Array(await (await fetch(uri)).arrayBuffer());
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''));
}

/** A PDF cannot see the app's fonts, so they are written into the page itself. */
export async function pdfFontFaces(isRTL: boolean): Promise<string> {
  const [title, body] = await Promise.all([
    asBase64(isRTL ? ElMessiri_600SemiBold : PlayfairDisplay_600SemiBold),
    asBase64(isRTL ? Tajawal_400Regular : DMSans_400Regular),
  ]);
  const face = (family: string, data: string) =>
    `@font-face{font-family:'${family}';src:url(data:font/ttf;base64,${data}) format('truetype')}`;
  return face('Title', title) + face('Body', body);
}

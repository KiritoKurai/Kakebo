// Desar i compartir fitxers de text (CSV, backup JSON).

import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';

export async function shareText(filename: string, content: string, mime: string): Promise<void> {
  const uri = FileSystem.cacheDirectory + filename;
  await FileSystem.writeAsStringAsync(uri, content, { encoding: FileSystem.EncodingType.UTF8 });
  const available = await Sharing.isAvailableAsync();
  if (available) {
    await Sharing.shareAsync(uri, { mimeType: mime, dialogTitle: filename, UTI: mime === 'text/csv' ? 'public.comma-separated-values-text' : 'public.json' });
  } else {
    throw new Error('compartir-no-disponible');
  }
}

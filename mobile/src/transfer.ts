import type { PupilRecord } from '@pupilo/lib/pupils'
import { exportPupil, fileName, readPupilFile } from '@pupilo/lib/transfer'
import { randomUUID } from 'expo-crypto'
import { getDocumentAsync } from 'expo-document-picker'
import { File, Paths } from 'expo-file-system'
import { shareAsync } from 'expo-sharing'

/** Writes a pupil to a file, as the web exports it, and opens the share sheet to save or send it. */
export async function sharePupil(pupil: PupilRecord) {
  const file = new File(Paths.cache, fileName(pupil))
  if (file.exists) file.delete()
  file.create()
  file.writeSync(exportPupil(pupil))
  await shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' })
}

/** Lets the user pick an exported file and reads it as a pupil under a new id; `null` when they cancel. */
export async function pickPupil() {
  const picked = await getDocumentAsync({ type: ['application/json', '*/*'], copyToCacheDirectory: true })
  if (picked.canceled || !picked.assets[0]) return null
  return readPupilFile(new File(picked.assets[0].uri), randomUUID())
}

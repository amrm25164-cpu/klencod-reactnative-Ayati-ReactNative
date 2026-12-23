import RNFS from 'react-native-fs';
import {ReciterInfo} from '../types';
import {getRealAudioDurationMs} from './nativeBridge';

const AUDIO_CACHE_ROOT = `${RNFS.DocumentDirectoryPath}/audio_cache`;

/**
 * Resolves a single per-ayah MP3 file from:
 *  1. Local cache
 *  2. Bundled offline assets/audio/{folder}/ (Juz Amma)
 *  3. https://everyayah.com/data/{folder}/{surah3}{ayah3}.mp3
 *
 * Returns exact file duration measured via Android MediaMetadataRetriever — NEVER word count.
 */
export async function resolveAyahAudio(
  reciter: ReciterInfo,
  surahNumber: number,
  ayahNumber: number,
): Promise<{path: string; durationMs: number} | null> {
  const s = String(surahNumber).padStart(3, '0');
  const a = String(ayahNumber).padStart(3, '0');
  const fileName = `${s}${a}.mp3`;
  const dir = `${AUDIO_CACHE_ROOT}/${reciter.everyAyahFolder}`;
  const target = `${dir}/${fileName}`;

  await RNFS.mkdir(dir).catch(() => {});

  // 1. Existing cache
  try {
    if (await RNFS.exists(target)) {
      const stat = await RNFS.stat(target);
      if (Number(stat.size) > 1024) {
        const dur = await getRealAudioDurationMs(target);
        if (dur > 0) return {path: target, durationMs: dur};
      }
    }
  } catch {
    // continue
  }

  // 2. Bundled offline asset
  try {
    const assetPath = `audio/${reciter.everyAyahFolder}/${fileName}`;
    await RNFS.copyFileAssets(assetPath, target);
    const dur = await getRealAudioDurationMs(target);
    if (dur > 0) return {path: target, durationMs: dur};
  } catch {
    // asset not bundled, try network
  }

  // 3. Download per-ayah MP3 from EveryAyah.com
  const url = `https://everyayah.com/data/${reciter.everyAyahFolder}/${fileName}`;
  try {
    const dl = RNFS.downloadFile({
      fromUrl: url,
      toFile: target,
      connectionTimeout: 12000,
      readTimeout: 15000,
    });
    const res = await dl.promise;
    if (res.statusCode >= 200 && res.statusCode < 300) {
      const dur = await getRealAudioDurationMs(target);
      if (dur > 0) return {path: target, durationMs: dur};
    }
  } catch {
    // fail safely
  }

  return null;
}

import {NativeModules} from 'react-native';
import {AyahItem, AyatiSettings, LibraryVideo} from '../types';

interface AyatiNativeSpec {
  getAudioDurationMs(filePath: string): Promise<number>;
  exportVideo(payloadJson: string): Promise<{outputPath: string; galleryUri?: string}>;
  listLibraryVideos(): Promise<LibraryVideo[]>;
  deleteLibraryVideo(filePath: string): Promise<boolean>;
}

const NativeAyati = NativeModules.AyatiExporter as AyatiNativeSpec | undefined;

export async function getRealAudioDurationMs(filePath: string): Promise<number> {
  if (!NativeAyati) return 0;
  try {
    return await NativeAyati.getAudioDurationMs(filePath);
  } catch {
    return 0;
  }
}

export async function runNativeFfmpegExport(params: {
  ayahs: AyahItem[];
  surahNameAr: string;
  settings: AyatiSettings;
}): Promise<{ok: true; outputPath: string; galleryUri?: string} | {ok: false; errorAr: string}> {
  if (!NativeAyati) {
    return {
      ok: false,
      errorAr:
        'محرك FFmpeg الأصلي غير متاح في هذه النسخة (تأكد من تشغيل التطبيق كنسخة Android مبنية مع AyatiExporterModule وffmpeg-kit-full).',
    };
  }
  try {
    const res = await NativeAyati.exportVideo(JSON.stringify(params));
    return {ok: true, outputPath: res.outputPath, galleryUri: res.galleryUri};
  } catch (e: any) {
    const msg = typeof e?.message === 'string' ? e.message : 'فشل التصدير عبر FFmpeg على هذا الجهاز.';
    return {ok: false, errorAr: msg};
  }
}

export async function listLibraryVideos(): Promise<LibraryVideo[]> {
  if (!NativeAyati) return [];
  try {
    return await NativeAyati.listLibraryVideos();
  } catch {
    return [];
  }
}

export async function deleteLibraryVideo(filePath: string): Promise<boolean> {
  if (!NativeAyati) return false;
  try {
    return await NativeAyati.deleteLibraryVideo(filePath);
  } catch {
    return false;
  }
}

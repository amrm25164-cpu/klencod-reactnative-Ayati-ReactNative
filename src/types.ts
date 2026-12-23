export type TafsirSourceId = 'none' | 'muyassar' | 'jalalayn';
export type AyahNumberStyleId = 'octagon' | 'brackets' | 'circle' | 'none';
export type BackgroundTypeId = 'solid' | 'artwork' | 'imported_image' | 'imported_video';
export type AspectRatioId = '9:16' | '16:9' | '1:1' | '4:5' | 'custom';
export type ResolutionId = '720' | '1080' | '1440';
export type QualityId = 'high' | 'medium' | 'light';

export interface SurahMeta {
  number: number;
  nameArabic: string;
  ayahCount: number;
  revelationType: 'مكية' | 'مدنية';
}

export interface AyahItem {
  surahNumber: number;
  ayahNumber: number;
  textUthmani: string;
  tafsirText?: string;
  audioPath?: string;
  durationMs: number;
}

export interface ReciterInfo {
  id: string;
  nameAr: string;
  styleAr: string;
  everyAyahFolder: string;
  bitrateKbps: number;
}

export interface FontOption {
  id: string;
  displayNameAr: string;
  fontFamily: string;
  fileName: string;
  license: string;
}

export interface ArtworkPreset {
  id: string;
  labelAr: string;
  topColor: string;
  bottomColor: string;
  accentColor: string;
}

export interface StylePreset {
  id: string;
  nameAr: string;
  fontId: string;
  fontSizeSp: number;
  textColorHex: string;
  verticalPosition: number;
  numberStyleId: AyahNumberStyleId;
  backgroundTypeId: BackgroundTypeId;
  backgroundColorHex: string;
  artworkId: string;
  tafsirSourceId: TafsirSourceId;
  aspectRatioId: AspectRatioId;
}

export interface AyatiSettings {
  schemaVersion: number;
  lastSurahNumber: number;
  fromAyah: number;
  toAyah: number;
  reciterId: string;
  fontId: string;
  fontSizeSp: number;
  textColorHex: string;
  tafsirColorHex: string;
  verticalPosition: number;
  numberStyleId: AyahNumberStyleId;
  backgroundTypeId: BackgroundTypeId;
  backgroundColorHex: string;
  artworkId: string;
  importedMediaUri: string | null;
  tafsirSourceId: TafsirSourceId;
  aspectRatioId: AspectRatioId;
  customWidthPx: number;
  customHeightPx: number;
  resolutionId: ResolutionId;
  fps: 30 | 60;
  qualityId: QualityId;
  exportWithoutAudio: boolean;
  lastFileName: string;
  presets: StylePreset[];
}

export interface LibraryVideo {
  fileName: string;
  filePath: string;
  sizeBytes: number;
  createdAtMs: number;
  durationMs: number;
}

export function computeExportDimensions(s: AyatiSettings): {width: number; height: number} {
  if (s.aspectRatioId === 'custom') {
    const w = Math.max(360, Math.min(2160, s.customWidthPx));
    const h = Math.max(360, Math.min(2160, s.customHeightPx));
    return {width: w % 2 === 0 ? w : w + 1, height: h % 2 === 0 ? h : h + 1};
  }
  const shortSide = s.resolutionId === '720' ? 720 : s.resolutionId === '1440' ? 1440 : 1080;
  const ratios: Record<Exclude<AspectRatioId, 'custom'>, [number, number]> = {
    '9:16': [9, 16],
    '16:9': [16, 9],
    '1:1': [1, 1],
    '4:5': [4, 5],
  };
  const [wr, hr] = ratios[s.aspectRatioId];
  const raw =
    wr <= hr
      ? {width: shortSide, height: Math.round((shortSide * hr) / wr)}
      : {width: Math.round((shortSide * wr) / hr), height: shortSide};
  return {
    width: raw.width % 2 === 0 ? raw.width : raw.width + 1,
    height: raw.height % 2 === 0 ? raw.height : raw.height + 1,
  };
}

export function estimateFileSizeBytes(s: AyatiSettings, totalDurationMs: number): number {
  if (totalDurationMs <= 0) return 0;
  const baseKbps = s.qualityId === 'high' ? 6500 : s.qualityId === 'light' ? 2200 : 4000;
  const resScale = s.resolutionId === '720' ? 0.55 : s.resolutionId === '1440' ? 1.65 : 1.0;
  const fpsScale = s.fps >= 60 ? 1.35 : 1.0;
  const audioKbps = s.exportWithoutAudio ? 0 : 128;
  const bytesPerSec = ((baseKbps * resScale * fpsScale + audioKbps) * 1000) / 8;
  return Math.round(bytesPerSec * (totalDurationMs / 1000));
}

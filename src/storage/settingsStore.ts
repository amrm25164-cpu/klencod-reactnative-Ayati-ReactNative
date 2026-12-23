import AsyncStorage from '@react-native-async-storage/async-storage';
import {DEFAULT_PRESETS} from '../constants/catalogs';
import {AyatiSettings} from '../types';

export const PRIMARY_STORAGE_KEY = 'ayati_settings_v1';
const LEGACY_KEYS = ['ayati_settings', 'ayati_prefs_json', 'settings'];

export const DEFAULT_SETTINGS: AyatiSettings = {
  schemaVersion: 1,
  lastSurahNumber: 112,
  fromAyah: 1,
  toAyah: 4,
  reciterId: 'alafasy',
  fontId: 'amiri_quran',
  fontSizeSp: 42,
  textColorHex: '#F4F7F5',
  tafsirColorHex: '#D4AF37',
  verticalPosition: 0.48,
  numberStyleId: 'octagon',
  backgroundTypeId: 'artwork',
  backgroundColorHex: '#06130E',
  artworkId: 'emerald_arch',
  importedMediaUri: null,
  tafsirSourceId: 'muyassar',
  aspectRatioId: '9:16',
  customWidthPx: 1080,
  customHeightPx: 1920,
  resolutionId: '1080',
  fps: 30,
  qualityId: 'medium',
  exportWithoutAudio: false,
  lastFileName: 'ayati_112_1_4',
  presets: DEFAULT_PRESETS,
};

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise(resolve => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) {
        settled = true;
        resolve(fallback);
      }
    }, ms);
    promise
      .then(v => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(v);
        }
      })
      .catch(() => {
        if (!settled) {
          settled = true;
          clearTimeout(timer);
          resolve(fallback);
        }
      });
  });
}

/**
 * Loads settings from a SINGLE persistent key (`ayati_settings_v1`).
 * Migrates from older keys if present, and never blocks first render.
 */
export async function loadSettings(): Promise<AyatiSettings> {
  const raw = await withTimeout(AsyncStorage.getItem(PRIMARY_STORAGE_KEY), 1500, null);
  let jsonStr = raw;

  if (!jsonStr) {
    for (const oldKey of LEGACY_KEYS) {
      const legacy = await withTimeout(AsyncStorage.getItem(oldKey), 800, null);
      if (legacy) {
        jsonStr = legacy;
        AsyncStorage.setItem(PRIMARY_STORAGE_KEY, legacy).catch(() => {});
        break;
      }
    }
  }

  if (!jsonStr) {
    return DEFAULT_SETTINGS;
  }

  try {
    const parsed = JSON.parse(jsonStr) as Partial<AyatiSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      presets: Array.isArray(parsed.presets) && parsed.presets.length > 0 ? parsed.presets : DEFAULT_PRESETS,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AyatiSettings): void {
  AsyncStorage.setItem(PRIMARY_STORAGE_KEY, JSON.stringify(settings)).catch(() => {});
}

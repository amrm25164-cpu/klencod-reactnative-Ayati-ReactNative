import RNFS from 'react-native-fs';
import {TAFSIR_OPTIONS} from '../constants/catalogs';
import {AyahItem, TafsirSourceId} from '../types';

const CACHE_DIR = `${RNFS.DocumentDirectoryPath}/quran_cache`;

async function fetchJsonWithTimeout(url: string, timeoutMs = 12000): Promise<any | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {signal: controller.signal});
    if (!resp.ok) return null;
    return await resp.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function readBundledJuzAmma(edition: string, surahNumber: number): Promise<Record<string, string> | null> {
  if (surahNumber < 78 || surahNumber > 114) return null;
  const map: Record<string, string> = {
    'quran-uthmani': 'quran/juz_amma_uthmani.json',
    'ar.muyassar': 'quran/juz_amma_muyassar.json',
    'ar.jalalayn': 'quran/juz_amma_jalalayn.json',
  };
  const assetPath = map[edition];
  if (!assetPath) return null;
  try {
    const text = await RNFS.readFileAssets(assetPath, 'utf8');
    const json = JSON.parse(text) as Record<string, Record<string, string>>;
    return json[String(surahNumber)] ?? null;
  } catch {
    return null;
  }
}

async function loadSurahEdition(
  surahNumber: number,
  edition: string,
): Promise<{data: Record<string, string>; offline: boolean} | null> {
  // 1. Offline Juz Amma bundle (surahs 78..114)
  const bundled = await readBundledJuzAmma(edition, surahNumber);
  if (bundled && Object.keys(bundled).length > 0) {
    return {data: bundled, offline: true};
  }

  // 2. Local cache
  await RNFS.mkdir(CACHE_DIR).catch(() => {});
  const cachePath = `${CACHE_DIR}/${edition}_${surahNumber}.json`;
  try {
    if (await RNFS.exists(cachePath)) {
      const cached = JSON.parse(await RNFS.readFile(cachePath, 'utf8')) as Record<string, string>;
      if (Object.keys(cached).length > 0) {
        return {data: cached, offline: true};
      }
    }
  } catch {
    // ignore corrupt cache
  }

  // 3. Verified API: api.alquran.cloud (KFGQPC Uthmani Hafs + published Tafsir)
  const url = `https://api.alquran.cloud/v1/surah/${surahNumber}/${edition}`;
  const resp = await fetchJsonWithTimeout(url, 12000);
  const ayahs = resp?.data?.ayahs;
  if (Array.isArray(ayahs) && ayahs.length > 0) {
    const map: Record<string, string> = {};
    for (const a of ayahs) {
      if (a?.numberInSurah && typeof a?.text === 'string') {
        map[String(a.numberInSurah)] = a.text.trim();
      }
    }
    RNFS.writeFile(cachePath, JSON.stringify(map), 'utf8').catch(() => {});
    return {data: map, offline: false};
  }
  return null;
}

/**
 * Loads ONLY verified KFGQPC Uthmani Hafs text and Muyassar/Jalalayn tafsir.
 * Never types, invents, or paraphrases an ayah.
 */
export async function loadAyahRange(
  surahNumber: number,
  fromAyah: number,
  toAyah: number,
  tafsirId: TafsirSourceId,
): Promise<{ayahs: AyahItem[]; offline: boolean} | {errorAr: string}> {
  const uthmani = await loadSurahEdition(surahNumber, 'quran-uthmani');
  if (!uthmani) {
    return {
      errorAr:
        'تعذّر تحميل نص السورة العثماني. تأكد من الاتصال بالإنترنت أو شغّل scripts/fetch_assets.py لتضمين جزء عم (٧٨–١١٤) أوفلاين.',
    };
  }

  const tafsirEdition = TAFSIR_OPTIONS.find(t => t.id === tafsirId)?.apiEdition ?? null;
  const tafsir = tafsirEdition ? await loadSurahEdition(surahNumber, tafsirEdition) : null;

  const items: AyahItem[] = [];
  for (let n = fromAyah; n <= toAyah; n++) {
    const text = uthmani.data[String(n)];
    if (!text) continue;
    items.push({
      surahNumber,
      ayahNumber: n,
      textUthmani: text,
      tafsirText: tafsir?.data[String(n)],
      durationMs: 0,
    });
  }

  if (items.length === 0) {
    return {errorAr: 'لم يتم العثور على الآيات المطلوبة في هذه السورة.'};
  }
  return {ayahs: items, offline: uthmani.offline};
}

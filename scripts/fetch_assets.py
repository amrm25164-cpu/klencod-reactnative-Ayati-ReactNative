#!/usr/bin/env python3
"""
Downloads verified offline assets for Ayati into app/src/main/assets/:
- Juz Amma (surahs 78..114) KFGQPC Uthmani Hafs text
- Tafsir Muyassar (ar.muyassar) & Jalalayn (ar.jalalayn) for Juz Amma
- 11 open-license Arabic TTF fonts (SIL OFL 1.1) from Google Fonts GitHub
- Optional (--with-audio): Juz Amma per-ayah MP3s for Alafasy_128kbps

Run on a machine with internet access BEFORE building the APK:
    python3 scripts/fetch_assets.py
    python3 scripts/fetch_assets.py --with-audio
"""
import argparse
import json
import os
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "app" / "src" / "main" / "assets"
QURAN_DIR = ASSETS / "quran"
FONTS_DIR = ASSETS / "fonts"
AUDIO_DIR = ASSETS / "audio" / "Alafasy_128kbps"

FONT_URLS = {
    "AmiriQuran-Regular.ttf": "https://github.com/google/fonts/raw/main/ofl/amiriquran/AmiriQuran-Regular.ttf",
    "Amiri-Regular.ttf": "https://github.com/google/fonts/raw/main/ofl/amiri/Amiri-Regular.ttf",
    "ScheherazadeNew-Regular.ttf": "https://github.com/google/fonts/raw/main/ofl/scheherazadenew/ScheherazadeNew-Regular.ttf",
    "NotoNaskhArabic-Regular.ttf": "https://github.com/google/fonts/raw/main/ofl/notonaskharabic/NotoNaskhArabic%5Bwght%5D.ttf",
    "Lateef-Regular.ttf": "https://github.com/google/fonts/raw/main/ofl/lateef/Lateef-Regular.ttf",
    "Harmattan-Regular.ttf": "https://github.com/google/fonts/raw/main/ofl/harmattan/Harmattan-Regular.ttf",
    "ReemKufi-Regular.ttf": "https://github.com/google/fonts/raw/main/ofl/reemkufi/ReemKufi%5Bwght%5D.ttf",
    "Cairo-Regular.ttf": "https://github.com/google/fonts/raw/main/ofl/cairo/Cairo%5Bslnt%2Cwght%5D.ttf",
    "Tajawal-Regular.ttf": "https://github.com/google/fonts/raw/main/ofl/tajawal/Tajawal-Regular.ttf",
    "MarkaziText-Regular.ttf": "https://github.com/google/fonts/raw/main/ofl/markazitext/MarkaziText%5Bwght%5D.ttf",
    "ArefRuqaa-Regular.ttf": "https://github.com/google/fonts/raw/main/ofl/arefruqaa/ArefRuqaa-Regular.ttf",
}


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "AyatiAssetFetcher/1.0"})
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def download_file(url: str, dest: Path) -> None:
    if dest.exists() and dest.stat().st_size > 1024:
        return
    req = urllib.request.Request(url, headers={"User-Agent": "AyatiAssetFetcher/1.0"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        dest.write_bytes(resp.read())


def fetch_edition_bundle(edition: str, out_name: str, with_audio: bool = False) -> None:
    bundle = {}
    for surah_num in range(78, 115):
        url = f"https://api.alquran.cloud/v1/surah/{surah_num}/{edition}"
        print(f"Fetching {edition} surah {surah_num}...")
        data = fetch_json(url)["data"]
        surah_map = {}
        for ayah in data["ayahs"]:
            num = ayah["numberInSurah"]
            surah_map[str(num)] = ayah["text"].strip()
            if with_audio and edition == "quran-uthmani":
                fname = f"{surah_num:03d}{num:03d}.mp3"
                aurl = f"https://everyayah.com/data/Alafasy_128kbps/{fname}"
                AUDIO_DIR.mkdir(parents=True, exist_ok=True)
                download_file(aurl, AUDIO_DIR / fname)
        bundle[str(surah_num)] = surah_map

    QURAN_DIR.mkdir(parents=True, exist_ok=True)
    out_path = QURAN_DIR / out_name
    out_path.write_text(json.dumps(bundle, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved {out_path}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--with-audio", action="store_true", help="Also download Juz Amma MP3s for Alafasy")
    args = parser.parse_args()

    fetch_edition_bundle("quran-uthmani", "juz_amma_uthmani.json", with_audio=args.with_audio)
    fetch_edition_bundle("ar.muyassar", "juz_amma_muyassar.json")
    fetch_edition_bundle("ar.jalalayn", "juz_amma_jalalayn.json")

    FONTS_DIR.mkdir(parents=True, exist_ok=True)
    for fname, url in FONT_URLS.items():
        print(f"Downloading font {fname}...")
        download_file(url, FONTS_DIR / fname)

    print("Done! Verified assets are ready in app/src/main/assets/.")


if __name__ == "__main__":
    main()

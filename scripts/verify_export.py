#!/usr/bin/env python3
"""
Verifies an exported Ayati MP4 against the quality bar:
1. Video codec, resolution, fps, pixel format
2. Audio codec and duration sync (audio vs video end delta)
3. MP4 atom order: confirms `moov` appears BEFORE `mdat` (faststart)
4. Per-frame bright-pixel count to confirm ZERO blank frames

Usage:
    python3 scripts/verify_export.py path/to/output.mp4
"""
import json
import struct
import subprocess
import sys
from pathlib import Path


def check_moov_before_mdat(mp4_path: Path) -> bool:
    moov_pos = None
    mdat_pos = None
    with mp4_path.open("rb") as f:
        pos = 0
        file_size = mp4_path.stat().st_size
        while pos + 8 <= file_size:
            f.seek(pos)
            header = f.read(8)
            if len(header) < 8:
                break
            size, box_type = struct.unpack(">I4s", header)
            name = box_type.decode("ascii", errors="ignore")
            if name == "moov" and moov_pos is None:
                moov_pos = pos
            elif name == "mdat" and mdat_pos is None:
                mdat_pos = pos
            if size == 1:
                ext = f.read(8)
                size = struct.unpack(">Q", ext)[0]
            elif size == 0:
                break
            pos += size
    return moov_pos is not None and mdat_pos is not None and moov_pos < mdat_pos


def ffprobe_info(mp4_path: Path) -> dict:
    cmd = [
        "ffprobe", "-v", "error", "-print_format", "json",
        "-show_format", "-show_streams", str(mp4_path)
    ]
    out = subprocess.check_output(cmd, text=True)
    return json.loads(out)


def count_blank_frames(
    mp4_path: Path,
    sample_w: int = 160,
    luma_threshold: int = 120,
    min_bright_pixels: int = 20
) -> tuple[int, int]:
    """Extracts raw grayscale frames via ffmpeg and counts frames with fewer than min_bright_pixels."""
    info = ffprobe_info(mp4_path)
    vstream = next(s for s in info["streams"] if s["codec_type"] == "video")
    w = int(vstream["width"])
    h = int(vstream["height"])
    scale_h = max(1, int(round(h * sample_w / w)))
    frame_bytes = sample_w * scale_h

    cmd = [
        "ffmpeg", "-v", "error", "-i", str(mp4_path),
        "-vf", f"scale={sample_w}:{scale_h},format=gray",
        "-f", "rawvideo", "-"
    ]
    raw = subprocess.check_output(cmd)
    total = len(raw) // frame_bytes
    blank = 0
    for i in range(total):
        chunk = raw[i * frame_bytes:(i + 1) * frame_bytes]
        bright = sum(1 for b in chunk if b >= luma_threshold)
        if bright < min_bright_pixels:
            blank += 1
    return total, blank


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/verify_export.py <file.mp4>")
        return 2

    mp4_path = Path(sys.argv[1])
    if not mp4_path.exists():
        print(f"File not found: {mp4_path}")
        return 1

    info = ffprobe_info(mp4_path)
    streams = info.get("streams", [])
    vstream = next((s for s in streams if s.get("codec_type") == "video"), None)
    astream = next((s for s in streams if s.get("codec_type") == "audio"), None)

    if not vstream:
        print("FAIL: No video stream found.")
        return 1

    moov_first = check_moov_before_mdat(mp4_path)
    v_dur = float(vstream.get("duration") or info["format"].get("duration") or 0.0)
    a_dur = float(astream.get("duration") or 0.0) if astream else None
    delta = abs(v_dur - a_dur) if a_dur is not None else 0.0
    total_frames, blank_frames = count_blank_frames(mp4_path)

    print(f"File: {mp4_path.name}")
    print(f"Video: {vstream.get('codec_name')} {vstream.get('width')}x{vstream.get('height')} @ {vstream.get('r_frame_rate')} pix_fmt={vstream.get('pix_fmt')} dur={v_dur:.3f}s")
    if astream:
        print(f"Audio: {astream.get('codec_name')} {astream.get('sample_rate')}Hz dur={a_dur:.3f}s (delta={delta:.3f}s)")
    else:
        print("Audio: none (export-without-audio)")
    print(f"moov before mdat (faststart): {'PASS' if moov_first else 'FAIL'}")
    print(f"Frames checked: {total_frames}, blank frames: {blank_frames} ({'PASS' if blank_frames == 0 else 'FAIL'})")

    ok = moov_first and blank_frames == 0 and (a_dur is None or delta < 0.25)
    print(f"OVERALL: {'PASS' if ok else 'FAIL'}")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python3
"""Scan the flat videos/ directory and regenerate catalog.js."""

import json
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
VIDEOS = ROOT / "videos"
OUTPUT = ROOT / "catalog.js"

KINDS = {
    "words": ("单元单词", "Words"),
    "a-learn": ("A Let's learn", "A · Learn"),
    "a-talk": ("A Let's talk", "A · Talk"),
    "b-learn": ("B Let's learn", "B · Learn"),
    "b-talk": ("B Let's talk", "B · Talk"),
}


def probe(path):
    result = subprocess.run(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration,size:stream=codec_type,codec_name,width,height",
            "-of",
            "json",
            str(path),
        ],
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        check=True,
    )
    data = json.loads(result.stdout)
    video = next(stream for stream in data["streams"] if stream["codec_type"] == "video")
    has_audio = any(stream["codec_type"] == "audio" for stream in data["streams"])
    if not has_audio:
        raise ValueError(f"视频没有音轨: {path.name}")
    if video.get("codec_name") != "h264":
        raise ValueError(f"视频不是 H.264 编码: {path.name}")
    return {
        "duration": round(float(data["format"]["duration"]), 2),
        "size": int(data["format"]["size"]),
        "width": int(video["width"]),
        "height": int(video["height"]),
    }


def main():
    units = []
    for unit_number in range(1, 7):
        items = []
        for kind, (label, subtitle) in KINDS.items():
            item_id = f"u{unit_number:02d}-{kind}"
            video_path = VIDEOS / f"{item_id}.mp4"
            poster_path = ROOT / "posters" / f"{item_id}.jpg"
            if not video_path.is_file():
                raise FileNotFoundError(video_path)
            if not poster_path.is_file():
                raise FileNotFoundError(poster_path)
            items.append(
                {
                    "id": item_id,
                    "unit": unit_number,
                    "kind": kind,
                    "label": label,
                    "subtitle": subtitle,
                    "file": f"videos/{video_path.name}",
                    "poster": f"posters/{poster_path.name}",
                    **probe(video_path),
                }
            )
        units.append({"number": unit_number, "items": items})

    unexpected = sorted(
        path.name for path in VIDEOS.glob("*.mp4") if path.stem not in {
            item["id"] for unit in units for item in unit["items"]
        }
    )
    if unexpected:
        raise ValueError(f"发现未登记的 MP4: {unexpected}")

    catalog = {
        "title": "六年级上册英语跟读",
        "edition": "人教版 · 小学英语 · 六年级上册",
        "units": units,
    }
    OUTPUT.write_text(
        "window.COURSE_CATALOG = " + json.dumps(catalog, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
        newline="\n",
    )
    total_size = sum(item["size"] for unit in units for item in unit["items"])
    total_duration = sum(item["duration"] for unit in units for item in unit["items"])
    print(
        f"{len(units)} 个单元 | {sum(len(unit['items']) for unit in units)} 条视频 | "
        f"{total_duration / 60:.1f} 分钟 | {total_size / 1024 / 1024:.2f} MiB"
    )


if __name__ == "__main__":
    main()

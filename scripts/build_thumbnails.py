#!/usr/bin/env python3
"""Makes small previews of the Taiwan FDA pill photos, which can be several megabytes each.

Usage: python3 scripts/build_thumbnails.py --minutes 25   (needs Pillow)
Existing previews are skipped, so repeated runs finish the job. The app falls back to the
original photo when a preview is missing.
"""
import argparse
import concurrent.futures
import io
import json
import pathlib
import re
import time
import urllib.request

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / "public/data/tw-drugs.json"
OUTPUT = ROOT / "public/thumbs"
SOURCE = "https://mcp.fda.gov.tw/insert/shapeImg/"
WORKERS = 4  # stay gentle with the government server
SIZE = (240, 240)


def make(image):
    name = image.split("?")[0]
    with urllib.request.urlopen(SOURCE + image, timeout=60) as response:
        picture = Image.open(io.BytesIO(response.read()))
    picture.thumbnail(SIZE)
    temporary = OUTPUT / f"{name}.tmp"
    picture.convert("RGBA").save(temporary, "WEBP", quality=70)
    temporary.replace(OUTPUT / f"{name}.webp")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--minutes", type=float, default=25)
    deadline = time.monotonic() + parser.parse_args().minutes * 60

    OUTPUT.mkdir(parents=True, exist_ok=True)
    images = {d["img"] for d in json.loads(DATA.read_text(encoding="utf-8"))["drugs"] if "img" in d}
    todo = sorted(
        i for i in images
        if re.fullmatch(r"[0-9a-fA-F-]+", i.split("?")[0]) and not (OUTPUT / f"{i.split('?')[0]}.webp").exists()
    )
    made = failed = 0
    with concurrent.futures.ThreadPoolExecutor(WORKERS) as pool:
        for start in range(0, len(todo), WORKERS * 5):
            if time.monotonic() > deadline:
                break
            for job in concurrent.futures.as_completed([pool.submit(make, i) for i in todo[start:start + WORKERS * 5]]):
                if job.exception() is None:
                    made += 1
                else:
                    failed += 1
                    if failed <= 3:
                        # Shown as an annotation on the GitHub run.
                        print(f"::warning::photo preview failed: {job.exception()!r}")
            if made == 0 and failed >= 40:
                print("Every download failed; giving up.")
                break
    total = sum(1 for _ in OUTPUT.glob("*.webp"))
    print(f"::notice::photo previews: made {made}, failed {failed}, available {total} of {len(images)}")


if __name__ == "__main__":
    main()

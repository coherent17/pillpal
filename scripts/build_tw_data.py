#!/usr/bin/env python3
"""Builds public/data/tw-drugs.json from Taiwan FDA open data.

Usage: python3 scripts/build_tw_data.py
The government site rejects cross-origin browser requests, so the app cannot read it directly.
"""
import datetime
import io
import json
import pathlib
import urllib.request
import zipfile

URL = "https://data.fda.gov.tw/opendata/exportDataList.do?method=ExportData&InfoId={}&logType=5"
OUTPUT = pathlib.Path(__file__).resolve().parent.parent / "public/data/tw-drugs.json"
IMAGE_PREFIX = "https://mcp.fda.gov.tw/insert/shapeImg/"
LICENSES, APPEARANCE = 36, 42


def download(info_id):
    with urllib.request.urlopen(URL.format(info_id), timeout=600) as response:
        archive = zipfile.ZipFile(io.BytesIO(response.read()))
    return json.loads(archive.read(archive.namelist()[0]).decode("utf-8-sig"))


def parts(value):
    """Splits the ';;' / ';;;' separated fields and removes duplicates."""
    return list(dict.fromkeys(p.strip() for p in (value or "").split(";") if p.strip()))


def main():
    today = datetime.date.today()
    appearance = {}
    for row in download(APPEARANCE):
        key = row["許可證字號"]
        if key not in appearance or not appearance[key].get("外觀圖檔連結"):
            appearance[key] = row

    drugs = {}
    for row in download(LICENSES):
        key = row["許可證字號"]
        category = (row.get("藥品類別") or "").strip()
        # Skip cancelled or expired licences, raw materials and empty capsules.
        if row.get("註銷狀態") or (row.get("有效日期") or "") < today.strftime("%Y/%m/%d"):
            continue
        if "原料" in category or "原料" in row.get("許可證種類", "") or "空膠囊" in category + row.get("許可證種類", ""):
            continue
        look = appearance.get(key, {})
        image = look.get("外觀圖檔連結") or ""
        drug = {
            "id": key,
            "zh": (row.get("中文品名") or "").strip(),
            "en": (row.get("英文品名") or "").strip(),
            "use": (row.get("適應症") or "").strip()[:400],
            "ing": parts(row.get("主成分略述")),
            "cat": category,
            "form": (row.get("劑型") or "").strip(),
            "colors": parts(look.get("顏色")),
            "shapes": parts(look.get("形狀")),
            "mark": " ".join(filter(None, (look.get("標註一"), look.get("標註二")))).strip(),
            "img": image[len(IMAGE_PREFIX):] if image.startswith(IMAGE_PREFIX) else "",
        }
        drugs[key] = {k: v for k, v in drug.items() if v}

    if len(drugs) < 5000:
        raise SystemExit(f"Only {len(drugs)} drugs found; refusing to overwrite the data file.")
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(
        json.dumps({"updated": today.isoformat(), "drugs": list(drugs.values())}, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    print(f"{len(drugs)} drugs, {sum('img' in d for d in drugs.values())} with photos, {OUTPUT.stat().st_size} bytes")


if __name__ == "__main__":
    main()

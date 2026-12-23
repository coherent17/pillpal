#!/usr/bin/env python3
"""Draws the PillPal icon and logo as SVG and renders them to PNG with Chrome's headless mode.

The mark is a friendly alarm clock with a capsule on its face, so it reads as "medicine reminder" at a glance. Set CHROME to a browser if it is not found.
Needs no Python packages.
"""
import math
import os
import pathlib
import shutil
import struct
import subprocess
import sys
import tempfile
import zlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
C = 512  # the middle of the 1024 canvas

TEAL_LIGHT, TEAL_DEEP = "#2bd0c4", "#00778a"
INK = "#1b2b30"
CX, CY = 512, 548  # the middle of the clock face


def point(radius, degrees):
    """A point on the clock face, with 0 degrees at the top and angles increasing clockwise."""
    angle = math.radians(degrees - 90)
    return CX + radius * math.cos(angle), CY + radius * math.sin(angle)


def background():
    return f"""
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{TEAL_LIGHT}"/><stop offset="1" stop-color="{TEAL_DEEP}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.3" cy="0.25" r="0.8">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.38"/><stop offset="0.7" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <rect width="1024" height="1024" fill="url(#glow)"/>"""


def symbol(mono=False):
    """A cute alarm clock with a capsule on its face. It fits in a box about 670 wide and 790 high, around (512, 542)."""
    if mono:
        ticks = "".join(
            f'<line x1="{point(205, d)[0]:.0f}" y1="{point(205, d)[1]:.0f}" x2="{point(240, d)[0]:.0f}" y2="{point(240, d)[1]:.0f}" '
            f'stroke="#fff" stroke-width="{14 if d % 90 == 0 else 9}" stroke-linecap="round"/>' for d in range(0, 360, 30))
        return f"""
  <defs><mask id="face"><rect width="1024" height="1024" fill="#fff"/><circle cx="{CX}" cy="{CY}" r="268" fill="#000"/></mask></defs>
  <g fill="#fff" stroke="#fff" stroke-linecap="round">
    <circle cx="290" cy="262" r="112" stroke="none"/><circle cx="734" cy="262" r="112" stroke="none"/>
    <line x1="330" y1="820" x2="262" y2="906" stroke-width="56"/><line x1="694" y1="820" x2="762" y2="906" stroke-width="56"/>
    <circle cx="{CX}" cy="{CY}" r="340" stroke="none" mask="url(#face)"/>
  </g>
  {ticks}
  <g transform="rotate(-38 512 576)" fill="#fff"><rect x="372" y="508" width="280" height="136" rx="68"/></g>"""
    ticks = "".join(
        f'<line x1="{point(205, d)[0]:.0f}" y1="{point(205, d)[1]:.0f}" x2="{point(240, d)[0]:.0f}" y2="{point(240, d)[1]:.0f}" '
        f'stroke="#ffb02e" stroke-width="{13 if d % 90 == 0 else 8}" stroke-linecap="round"/>' for d in range(0, 360, 30))
    return f"""
  <defs>
    <linearGradient id="amber" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffdc7e"/><stop offset="1" stop-color="#ffa92a"/></linearGradient>
    <linearGradient id="white" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d6eaec"/></linearGradient>
    <linearGradient id="teal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34cfc4"/><stop offset="1" stop-color="#00928f"/></linearGradient>
    <filter id="drop" x="-40%" y="-30%" width="180%" height="180%">
      <feDropShadow dx="0" dy="28" stdDeviation="26" flood-color="#00262f" flood-opacity="0.42"/>
    </filter>
  </defs>
  <g filter="url(#drop)">
    <circle cx="290" cy="262" r="112" fill="#f29a12"/><circle cx="734" cy="262" r="112" fill="#f29a12"/>
    <circle cx="290" cy="262" r="62" fill="#ffc24d" fill-opacity="0.55"/><circle cx="734" cy="262" r="62" fill="#ffc24d" fill-opacity="0.55"/>
    <line x1="330" y1="820" x2="262" y2="906" stroke="#f29a12" stroke-width="56" stroke-linecap="round"/>
    <line x1="694" y1="820" x2="762" y2="906" stroke="#f29a12" stroke-width="56" stroke-linecap="round"/>
    <circle cx="{CX}" cy="{CY}" r="340" fill="url(#amber)"/>
    <circle cx="{CX}" cy="{CY}" r="274" fill="url(#white)"/>
  </g>
  {ticks}
  <g transform="rotate(-38 512 576)">
    <clipPath id="pill"><rect x="372" y="508" width="280" height="136" rx="68"/></clipPath>
    <g clip-path="url(#pill)">
      <rect x="372" y="508" width="140" height="136" fill="url(#teal)"/><rect x="512" y="508" width="140" height="136" fill="url(#amber)"/>
      <rect x="404" y="522" width="190" height="14" rx="7" fill="#ffffff" fill-opacity="0.6"/>
      <rect x="508" y="508" width="7" height="136" fill="#00262f" fill-opacity="0.15"/>
    </g>
  </g>
  <g transform="translate(512 392)">
    <circle cx="-34" cy="0" r="11" fill="{INK}"/><circle cx="34" cy="0" r="11" fill="{INK}"/>
    <path d="M -16 20 Q 0 36 16 20" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round"/>
  </g>"""


def svg(size, *, scale=1.0, bg=True, mono=False, rounded=False):
    # The clock is drawn around (512, 542), so it is moved to the middle of the canvas first.
    inner = f'<g transform="translate({C} {C}) scale({scale}) translate({-C} -542)">{symbol(mono)}</g>'
    body = (background() if bg else "") + inner
    if rounded:
        body = f'<clipPath id="mask"><rect width="1024" height="1024" rx="229"/></clipPath><g clip-path="url(#mask)">{body}</g>'
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="0 0 1024 1024">{body}</svg>')


BANNER = """<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="400" viewBox="0 0 1280 400">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b9c98"/><stop offset="1" stop-color="#00404c"/></linearGradient>
    <radialGradient id="glow" cx="0.2" cy="0.1" r="0.8"><stop offset="0" stop-color="#fff" stop-opacity="0.28"/><stop offset="0.7" stop-color="#fff" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1280" height="400" fill="url(#bg)"/><rect width="1280" height="400" fill="url(#glow)"/>
  <g fill="none" stroke="#fff" stroke-opacity="0.07" stroke-width="3"><circle cx="1090" cy="200" r="330"/><circle cx="1090" cy="200" r="250"/><circle cx="1090" cy="200" r="170"/></g>
  <filter id="lift" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#00161c" flood-opacity="0.45"/></filter>
  <clipPath id="m"><rect width="1024" height="1024" rx="229"/></clipPath>
  <g filter="url(#lift)"><g transform="translate(120 56) scale(0.28)"><g clip-path="url(#m)">{icon}</g></g></g>
  <rect x="121" y="57" width="285" height="285" rx="63.5" fill="none" stroke="#ffffff" stroke-opacity="0.28" stroke-width="2"/>
  <text x="440" y="206" font-family="'Segoe UI','Helvetica Neue',Arial,sans-serif" font-size="108" font-weight="700" fill="#fff" letter-spacing="-2">PillPal</text>
  <text x="444" y="270" font-family="'Microsoft JhengHei','PingFang TC','Noto Sans TC',sans-serif" font-size="44" font-weight="600" fill="#ffd36b">吃藥提醒</text>
  <text x="444" y="322" font-family="'Segoe UI','Helvetica Neue',Arial,sans-serif" font-size="29" fill="#ffffff" fill-opacity="0.82">Simple, friendly medicine reminders</text>
</svg>"""


def banner():
    # The icon is drawn in the same 1024 space, so it is embedded as it is.
    return BANNER.replace("{icon}", background() + f'<g transform="translate(512 512) scale(0.92) translate(-512 -542)">{symbol()}</g>')


# What to produce: path, SVG, pixel size, keep transparency.
def targets():
    return [
        ("assets/icon.png", svg(1024, scale=0.95), 1024, False),
        ("assets/adaptive-foreground.png", svg(1024, bg=False, scale=0.64), 1024, True),
        ("assets/adaptive-background.png", f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">{background()}</svg>', 1024, False),
        ("assets/adaptive-monochrome.png", svg(1024, bg=False, mono=True, scale=0.64), 1024, True),
        ("assets/favicon.png", svg(48, scale=1.02), 48, False),
        ("public/icons/icon-192.png", svg(192, scale=0.9), 192, False),
        ("public/icons/icon-512.png", svg(512, scale=0.9), 512, False),
        ("public/icons/apple-touch-icon.png", svg(180, scale=0.95), 180, False),
        ("docs/logo.png", svg(512, scale=0.95, rounded=True), 512, True),
    ]


def find_chrome():
    for candidate in filter(None, [os.environ.get("CHROME"), "google-chrome", "chromium", "chromium-browser", "chrome",
                                   "/mnt/c/Program Files/Google/Chrome/Application/chrome.exe",
                                   "/mnt/c/Program Files (x86)/Google/Chrome/Application/chrome.exe"]):
        found = shutil.which(candidate) or (candidate if os.path.exists(candidate) else None)
        if found:
            return found
    sys.exit("No Chrome found. Install Chrome or set CHROME to its path.")


def render(chrome, markup, width, height, out_path):
    windows = chrome.endswith(".exe")  # Chrome for Windows, started from WSL
    if windows:
        temp = subprocess.run(["cmd.exe", "/c", "echo %TEMP%"], capture_output=True, text=True, cwd="/mnt/c").stdout.strip()
        work = pathlib.Path(subprocess.run(["wslpath", "-u", temp], capture_output=True, text=True).stdout.strip()) / "pillpal-icons"
        work.mkdir(exist_ok=True)
    else:
        work = pathlib.Path(tempfile.mkdtemp())
    src, png = work / "mark.svg", work / "mark.png"
    src.write_text(markup, encoding="utf-8")
    png.unlink(missing_ok=True)
    as_path = (lambda p: subprocess.run(["wslpath", "-w", str(p)], capture_output=True, text=True).stdout.strip()) if windows else str
    url = "file:///" + as_path(src).replace("\\", "/") if windows else src.as_uri()
    subprocess.run([chrome, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                    "--default-background-color=00000000", f"--window-size={width},{height}",
                    f"--screenshot={as_path(png)}", url], capture_output=True, timeout=120)
    if not png.exists():
        sys.exit(f"Chrome did not produce {out_path}")
    return png.read_bytes()


def drop_alpha(data):
    """Rewrites an 8-bit RGBA PNG without its alpha channel, which app stores reject in icons."""
    width, height, depth, kind = struct.unpack(">IIBB", data[16:26])
    if (depth, kind) == (8, 2):
        return data  # Chrome already wrote it without alpha
    assert (depth, kind) == (8, 6), "expected an 8-bit RGB or RGBA PNG"
    pos, idat = 8, b""
    while pos < len(data):
        length, name = struct.unpack(">I4s", data[pos:pos + 8])
        if name == b"IDAT":
            idat += data[pos + 8:pos + 8 + length]
        pos += 12 + length
    raw, stride, rows, previous = zlib.decompress(idat), width * 4, [], bytearray(width * 4)
    for y in range(height):
        row_start = y * (stride + 1)
        filter_type, line = raw[row_start], bytearray(raw[row_start + 1:row_start + 1 + stride])
        for i in range(stride):
            left = line[i - 4] if i >= 4 else 0
            up = previous[i]
            upper_left = previous[i - 4] if i >= 4 else 0
            if filter_type == 1:
                line[i] = (line[i] + left) & 255
            elif filter_type == 2:
                line[i] = (line[i] + up) & 255
            elif filter_type == 3:
                line[i] = (line[i] + (left + up) // 2) & 255
            elif filter_type == 4:
                p = left + up - upper_left
                pa, pb, pc = abs(p - left), abs(p - up), abs(p - upper_left)
                line[i] = (line[i] + (left if pa <= pb and pa <= pc else up if pb <= pc else upper_left)) & 255
        previous = line
        rows.append(b"\x00" + bytes(b for i, b in enumerate(line) if i % 4 != 3))

    def chunk(kind_, body):
        return struct.pack(">I", len(body)) + kind_ + body + struct.pack(">I", zlib.crc32(kind_ + body))

    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(b"".join(rows), 9)) + chunk(b"IEND", b""))


if __name__ == "__main__":
    chrome = find_chrome()
    jobs = [(path, markup, size, size, alpha) for path, markup, size, alpha in targets()]
    jobs.append(("docs/banner.png", banner(), 1280, 400, False))
    for path, markup, width, height, alpha in jobs:
        data = render(chrome, markup, width, height, path)
        target = ROOT / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data if alpha else drop_alpha(data))
        print(path)

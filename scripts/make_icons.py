#!/usr/bin/env python3
"""Draws the PillPal icon and logo as SVG and renders them to PNG with Chrome's headless mode.

The mark is a two-tone capsule (white and amber, like the mascot) inside a progress ring, so it
reads as "medicine" and "on schedule" at a glance. Set CHROME to a browser if it is not found.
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

TEAL_LIGHT, TEAL_DEEP = "#0b9c98", "#00404c"


def point(radius, degrees):
    """A point on the ring, with 0 degrees at the top and angles increasing clockwise."""
    angle = math.radians(degrees - 90)
    return C + radius * math.cos(angle), C + radius * math.sin(angle)


def background():
    return f"""
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="{TEAL_LIGHT}"/><stop offset="1" stop-color="{TEAL_DEEP}"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.36" cy="0.3" r="0.75">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.30"/><stop offset="0.6" stop-color="#ffffff" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <rect width="1024" height="1024" fill="url(#glow)"/>
  <g fill="none" stroke="#ffffff" stroke-opacity="0.07" stroke-width="3">
    <circle cx="{C}" cy="{C}" r="470"/><circle cx="{C}" cy="{C}" r="410"/>
  </g>"""


def symbol(mono=False):
    """The ring and capsule, centred, inside a circle of radius about 331."""
    ink = "#ffffff"
    ticks = "".join(
        f'<line x1="{point(256, d)[0]:.1f}" y1="{point(256, d)[1]:.1f}" x2="{point(256 + (30 if d % 90 == 0 else 18), d)[0]:.1f}" '
        f'y2="{point(256 + (30 if d % 90 == 0 else 18), d)[1]:.1f}"/>'
        for d in range(0, 360, 30)
    )
    end = point(318, 270)
    start = point(318, 0)
    ring = f"""
  <circle cx="{C}" cy="{C}" r="318" fill="none" stroke="{ink}" stroke-opacity="{0.35 if mono else 0.16}" stroke-width="26"/>
  <path d="M {start[0]:.1f} {start[1]:.1f} A 318 318 0 1 1 {end[0]:.1f} {end[1]:.1f}" fill="none"
        stroke="{ink if mono else 'url(#arc)'}" stroke-width="26" stroke-linecap="round"
        />
  <g stroke="{ink}" stroke-opacity="{0.55 if mono else 0.4}" stroke-width="7" stroke-linecap="round">{ticks}</g>"""
    knob = "" if mono else f"""
  <circle cx="{end[0]:.1f}" cy="{end[1]:.1f}" r="34" fill="#ffc148" fill-opacity="0.35"/>
  <circle cx="{end[0]:.1f}" cy="{end[1]:.1f}" r="19" fill="#ffffff"/>"""
    if mono:
        capsule = f"""
  <g transform="rotate(-45 {C} {C})">
    <path fill="{ink}" fill-rule="evenodd" d="M 391 417 H 506 V 607 H 391 A 95 95 0 0 1 391 417 Z"/>
    <path fill="{ink}" d="M 518 417 H 633 A 95 95 0 0 1 633 607 H 518 Z"/>
  </g>"""
    else:
        capsule = f"""
  <g filter="url(#drop)">
    <g transform="rotate(-45 {C} {C})">
      <clipPath id="pill"><rect x="296" y="417" width="432" height="190" rx="95"/></clipPath>
      <g clip-path="url(#pill)">
        <rect x="296" y="417" width="216" height="190" fill="url(#white)"/>
        <rect x="512" y="417" width="216" height="190" fill="url(#amber)"/>
        <rect x="296" y="512" width="432" height="95" fill="url(#shade)"/>
        <rect x="508" y="417" width="8" height="190" fill="#00404c" fill-opacity="0.22"/>
        <rect x="334" y="435" width="324" height="19" rx="9.5" fill="#ffffff" fill-opacity="0.6"/>
        <circle cx="686" cy="445" r="9.5" fill="#ffffff" fill-opacity="0.55"/>
      </g>
    </g>
  </g>"""
    defs = "" if mono else """
  <defs>
    <linearGradient id="arc" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#ff9f1a"/>
    </linearGradient>
    <linearGradient id="white" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cde3e6"/>
    </linearGradient>
    <linearGradient id="amber" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffd36b"/><stop offset="1" stop-color="#f08f0e"/>
    </linearGradient>
    <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#00262e" stop-opacity="0"/><stop offset="1" stop-color="#00262e" stop-opacity="0.22"/>
    </linearGradient>
    <filter id="drop" x="-30%" y="-30%" width="160%" height="170%">
      <feDropShadow dx="0" dy="26" stdDeviation="26" flood-color="#00212a" flood-opacity="0.5"/>
    </filter>
  </defs>"""
    return defs + ring + knob + capsule


def svg(size, *, scale=1.0, bg=True, mono=False, rounded=False):
    inner = f'<g transform="translate({C} {C}) scale({scale}) translate({-C} {-C})">{symbol(mono)}</g>'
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
  <text x="444" y="322" font-family="'Segoe UI','Helvetica Neue',Arial,sans-serif" font-size="29" fill="#ffffff" fill-opacity="0.82">A medicine reminder made for older adults</text>
</svg>"""


def banner():
    # The icon is drawn in the same 1024 space, so it is embedded as it is.
    return BANNER.replace("{icon}", background() + symbol())


# What to produce: path, SVG, pixel size, keep transparency.
def targets():
    return [
        ("assets/icon.png", svg(1024, scale=1.12), 1024, False),
        ("assets/adaptive-foreground.png", svg(1024, bg=False), 1024, True),
        ("assets/adaptive-background.png", f'<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">{background()}</svg>', 1024, False),
        ("assets/adaptive-monochrome.png", svg(1024, bg=False, mono=True), 1024, True),
        ("assets/favicon.png", svg(48, scale=1.25), 48, False),
        ("public/icons/icon-192.png", svg(192, scale=1.0), 192, False),
        ("public/icons/icon-512.png", svg(512, scale=1.0), 512, False),
        ("public/icons/apple-touch-icon.png", svg(180, scale=1.12), 180, False),
        ("docs/logo.png", svg(512, scale=1.12, rounded=True), 512, True),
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

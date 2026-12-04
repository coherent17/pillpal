#!/usr/bin/env python3
"""Draws the PillPal icon (a two-tone capsule) as PNG files, using only the standard library."""
import math
import pathlib
import struct
import zlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
TEAL, WHITE, AMBER = (0, 105, 107), (255, 255, 255), (255, 193, 72)


def color_at(x, y):
    """x and y run from -0.5 to 0.5."""
    angle = math.radians(-45)
    u = x * math.cos(angle) - y * math.sin(angle)
    v = x * math.sin(angle) + y * math.cos(angle)
    half_length, radius = 0.16, 0.13
    distance = math.hypot(max(abs(u) - half_length, 0), v)
    if distance > radius:
        return TEAL
    if abs(u) < 0.008:
        return TEAL
    return AMBER if u < 0 else WHITE


def png(size, path):
    offsets = (0.25, 0.75)
    rows = bytearray()
    for j in range(size):
        rows.append(0)
        for i in range(size):
            samples = [color_at((i + dx) / size - 0.5, (j + dy) / size - 0.5) for dx in offsets for dy in offsets]
            rows.extend(sum(channel) // 4 for channel in zip(*samples))

    def chunk(kind, data):
        return struct.pack(">I", len(data)) + kind + data + struct.pack(">I", zlib.crc32(kind + data))

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0))
        + chunk(b"IDAT", zlib.compress(bytes(rows), 9))
        + chunk(b"IEND", b"")
    )


if __name__ == "__main__":
    for size, name in [(1024, "assets/icon.png"), (48, "assets/favicon.png"),
                       (192, "public/icons/icon-192.png"), (512, "public/icons/icon-512.png")]:
        png(size, ROOT / name)
        print(name)

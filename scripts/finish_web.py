#!/usr/bin/env python3
"""Adds what makes the exported web page installable and usable offline."""
import pathlib

PAGE = pathlib.Path(__file__).resolve().parent.parent / "dist/index.html"
HEAD = """<link rel="manifest" href="/pillpal/manifest.webmanifest">
<meta name="theme-color" content="#00696b">
<link rel="apple-touch-icon" href="/pillpal/icons/icon-192.png">
<meta name="apple-mobile-web-app-title" content="PillPal">
<script>if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/pillpal/sw.js'));</script>
"""

html = PAGE.read_text(encoding="utf-8")
if "</head>" not in html:
    raise SystemExit("index.html has no </head>")
PAGE.write_text(html.replace('lang="en"', 'lang="zh-Hant"').replace("</head>", HEAD + "</head>", 1), encoding="utf-8")
print("web page finished")

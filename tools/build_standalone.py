#!/usr/bin/env python3
"""Build i.html for static hosts that can publish only one HTML file."""

import json
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
MEDIA_BASE = "https://liuchenyu26131.github.io/grad06english/"
OUTPUT = ROOT / "i.html"


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def main():
    page = read("index.html")
    styles = read("styles.css")
    catalog = read("catalog.js")
    app = read("app.js")

    replacements = {
        '<link rel="icon" href="favicon.svg" type="image/svg+xml">': (
            f'<link rel="icon" href="{MEDIA_BASE}favicon.svg" type="image/svg+xml">'
        ),
        '  <link rel="stylesheet" href="styles.css">': "  <style>\n" + styles + "  </style>",
        '  <script src="catalog.js" defer></script>\n': "",
        '  <script src="app.js" defer></script>\n': "",
    }
    for old, new in replacements.items():
        if old not in page:
            raise ValueError(f"index.html 缺少预期片段: {old!r}")
        page = page.replace(old, new, 1)

    scripts = (
        "<script>\n"
        f"window.COURSE_MEDIA_BASE = {json.dumps(MEDIA_BASE)};\n"
        "</script>\n<script>\n"
        + catalog
        + "</script>\n<script>\n"
        + app
        + "</script>\n"
    )
    if "</body>" not in page:
        raise ValueError("index.html 缺少 </body>")
    page = page.replace("</body>", scripts + "</body>", 1)

    for external in ('href="styles.css"', 'src="catalog.js"', 'src="app.js"', 'href="favicon.svg"'):
        if external in page:
            raise ValueError(f"单文件仍依赖外部资源: {external}")

    OUTPUT.write_text(page, encoding="utf-8", newline="\n")
    print(f"{OUTPUT.name}: {OUTPUT.stat().st_size} bytes | media base: {MEDIA_BASE}")


if __name__ == "__main__":
    main()

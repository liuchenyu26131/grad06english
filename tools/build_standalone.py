#!/usr/bin/env python3
"""Build i.html for static hosts that can publish only one HTML file."""

import hashlib
import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
MEDIA_BASE = "https://liuchenyu26131.github.io/grad06english/"
OUTPUT = ROOT / "i.html"
INDEX = ROOT / "index.html"
ASSETS = ("styles.css", "catalog.js", "app.js", "favicon.svg")


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


def content_hash(data):
    normalized = data.replace(b"\r\n", b"\n")
    return hashlib.sha256(normalized).hexdigest()[:10]


def stamp_index_assets(page):
    versions = {}
    for asset in ASSETS:
        data = (ROOT / asset).read_bytes()
        version = content_hash(data)
        versions[asset] = version
        pattern = re.compile(re.escape(asset) + r"(?:\?v=[0-9a-f]+)?")
        page, count = pattern.subn(f"{asset}?v={version}", page)
        if count != 1:
            raise ValueError(f"index.html 中 {asset} 的引用数量异常: {count}")
    INDEX.write_text(page, encoding="utf-8", newline="\n")
    return page, versions


def main():
    page, versions = stamp_index_assets(read("index.html"))
    styles = read("styles.css")
    catalog = read("catalog.js")
    app = read("app.js")
    favicon_link = f'<link rel="icon" href="favicon.svg?v={versions["favicon.svg"]}" type="image/svg+xml">'

    replacements = {
        favicon_link: (
            f'<link rel="icon" href="{MEDIA_BASE}favicon.svg?v={versions["favicon.svg"]}" type="image/svg+xml">'
        ),
        f'  <link rel="stylesheet" href="styles.css?v={versions["styles.css"]}">': "  <style>\n" + styles + "  </style>",
        f'  <script src="catalog.js?v={versions["catalog.js"]}" defer></script>\n': "",
        f'  <script src="app.js?v={versions["app.js"]}" defer></script>\n': "",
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

    for external in ('href="styles.css', 'src="catalog.js', 'src="app.js', 'href="favicon.svg'):
        if external in page:
            raise ValueError(f"单文件仍依赖外部资源: {external}")

    OUTPUT.write_text(page, encoding="utf-8", newline="\n")
    standalone_version = content_hash(OUTPUT.read_bytes())[:12]
    print(f"{OUTPUT.name}: {OUTPUT.stat().st_size} bytes | media base: {MEDIA_BASE}")
    print("assets: " + " | ".join(f"{name}?v={version}" for name, version in versions.items()))
    print(f"standalone cache-busting: i.html?v={standalone_version}")


if __name__ == "__main__":
    main()

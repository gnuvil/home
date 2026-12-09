"""Add a content-hash version to the CSS/JS links in index.html.

Cloudflare and browsers cache style.css / script.js / model.js for hours. If the
file names never change, a deploy can serve new HTML with an old stylesheet.
This rewrites e.g. href="style.css" to href="style.css?v=1a2b3c4d", where the
version is the first 8 hex digits of the file's SHA-1. Only files whose content
changed get a new version, so unchanged files stay cached.

Run before committing:  python scripts/stamp-assets.py
"""
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ["style.css", "script.js", "model.js"]


def file_version(path: Path) -> str:
    # Hash with normalized line endings so Windows (CRLF) and Linux checkouts agree.
    data = path.read_bytes().replace(b"\r\n", b"\n")
    return hashlib.sha1(data).hexdigest()[:8]


def main() -> int:
    index = ROOT / "index.html"
    html = index.read_text(encoding="utf-8")
    changed = False
    for name in ASSETS:
        version = file_version(ROOT / name)
        pattern = re.compile(r'((?:href|src)=")' + re.escape(name) + r'(?:\?v=[0-9a-f]+)?(")')
        html, count = pattern.subn(r"\g<1>" + name + "?v=" + version + r"\g<2>", html)
        if count == 0:
            print(f"warning: {name} is not referenced in index.html", file=sys.stderr)
        else:
            print(f"{name}?v={version}")
            changed = True
    if changed:
        index.write_text(html, encoding="utf-8", newline="\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())

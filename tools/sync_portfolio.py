#!/usr/bin/env python3
"""Sync root index.html, brand logo/favicons, banner, and portfolio chrome assets
from https://github.com/prathameshnium/Prathamesh_Deshmukh_Academic_Portfolio.

Zero external dependencies (Python standard library only).

Efficiency features:
- Compares upstream HEAD SHA via `git ls-remote` against `tools/.sync-state`
  and exits immediately (0 file downloads) when upstream is unchanged.
- Fetches changed assets concurrently via ThreadPoolExecutor when an update is needed.

Usage:
    python3 tools/sync_portfolio.py          # Sync only if upstream SHA changed
    python3 tools/sync_portfolio.py --force  # Force full re-sync regardless of SHA
    python3 tools/sync_portfolio.py --check  # Exit non-zero if local files differ
"""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import re
import subprocess
import sys
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parent.parent
SYNC_STATE_FILE = ROOT / "tools" / ".sync-state"

UPSTREAM_REPO = "prathameshnium/Prathamesh_Deshmukh_Academic_Portfolio"
UPSTREAM_BRANCH = "main"
UPSTREAM_GIT_URL = f"https://github.com/{UPSTREAM_REPO}.git"
RAW_BASE = f"https://raw.githubusercontent.com/{UPSTREAM_REPO}/{UPSTREAM_BRANCH}/"
PORTFOLIO_URL = "https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/"
ROOT_URL = "https://prathameshnium.github.io/"
ROOT_GOOGLE_VERIFICATION = "WoJ2SuFteO4FFKOlZvqY9tYfbrh2TnFoi-uyAOZRGQk"

AUTHORITATIVE_SAME_AS = [
    "https://github.com/prathameshnium",
    "https://gitlab.com/prathameshnium",
    "https://orcid.org/0009-0008-3278-0837",
    "https://openalex.org/authors/A5107399061",
    "https://scholar.google.com/citations?user=DJgzI30AAAAJ&hl=en&oi=ao",
    "https://www.scopus.com/authid/detail.uri?authorId=59544780300",
    "https://www.webofscience.com/wos/author/record/OFN-9289-2025",
    "https://www.linkedin.com/in/prathamesh-k-deshmukh",
    "https://www.researchgate.net/profile/Prathamesh-Deshmukh-6",
    "https://lefttosolve.com/a/prathameshnium",
    "https://bsky.app/profile/prathameshnium.bsky.social",
    "https://fediscience.org/@prathamesh",
]

# Binary and verbatim assets synced directly from upstream.
STATIC_ASSETS: list[tuple[str, str]] = [
    # Root favicon & PWA logo set (newer atomic-orbit "pd" logo)
    ("favicon.ico", "favicon.ico"),
    ("favicon-16x16.png", "favicon-16x16.png"),
    ("favicon-32x32.png", "favicon-32x32.png"),
    ("apple-touch-icon.png", "apple-touch-icon.png"),
    ("android-chrome-192x192.png", "android-chrome-192x192.png"),
    ("android-chrome-512x512.png", "android-chrome-512x512.png"),
    # Newer hysteresis-loop social banner
    ("_assets/banner.png", "assets/banner.png"),
    # Fonts (Inter + Junicode)
    ("_assets/fonts/inter-v12-latin-regular.woff2", "assets/portfolio/fonts/inter-v12-latin-regular.woff2"),
    ("_assets/fonts/inter-v12-latin-500.woff2", "assets/portfolio/fonts/inter-v12-latin-500.woff2"),
    ("_assets/fonts/inter-v12-latin-700.woff2", "assets/portfolio/fonts/inter-v12-latin-700.woff2"),
    ("_assets/fonts/junicode-v2-latin-regular.woff2", "assets/portfolio/fonts/junicode-v2-latin-regular.woff2"),
    ("_assets/fonts/junicode-v2-latin-700.woff2", "assets/portfolio/fonts/junicode-v2-latin-700.woff2"),
    # Font Awesome minimal subset
    ("_assets/vendor/fontawesome/icons.css", "assets/portfolio/vendor/fontawesome/icons.css"),
    ("_assets/vendor/fontawesome/fa-brands-400.woff", "assets/portfolio/vendor/fontawesome/fa-brands-400.woff"),
    ("_assets/vendor/fontawesome/fa-regular-400.woff", "assets/portfolio/vendor/fontawesome/fa-regular-400.woff"),
    ("_assets/vendor/fontawesome/fa-solid-900.woff", "assets/portfolio/vendor/fontawesome/fa-solid-900.woff"),
    ("_assets/vendor/fontawesome/LICENSE.txt", "assets/portfolio/vendor/fontawesome/LICENSE.txt"),
    # Stylesheets and scripts
    ("_assets/style.css", "assets/portfolio/style.css"),
    ("_assets/interactive.css", "assets/portfolio/interactive.css"),
    ("_assets/js/interactive.js", "assets/portfolio/js/interactive.js"),
    ("_assets/js/analytics.js", "assets/portfolio/js/analytics.js"),
]

TRANSFORMED_SOURCES = (
    "_assets/fonts.css",
    "site.webmanifest",
    "_assets/js/main.js",
    "index.html",
)


def get_upstream_sha(timeout: int = 15) -> str:
    """Return the latest commit SHA of upstream main using a single lightweight git ls-remote."""
    try:
        proc = subprocess.run(
            ["git", "ls-remote", UPSTREAM_GIT_URL, f"refs/heads/{UPSTREAM_BRANCH}"],
            capture_output=True,
            text=True,
            timeout=timeout,
            check=True,
        )
        line = proc.stdout.strip().splitlines()[0]
        sha = line.split()[0]
        if re.fullmatch(r"[0-9a-f]{40}", sha):
            return sha
    except (OSError, subprocess.SubprocessError, IndexError):
        pass

    # Fallback to GitHub commits API if git is unavailable.
    req = urllib.request.Request(
        f"https://api.github.com/repos/{UPSTREAM_REPO}/commits/{UPSTREAM_BRANCH}",
        headers={
            "Accept": "application/vnd.github.sha",
            "User-Agent": "prathameshnium.github.io-sync/1.0",
        },
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8").strip()


def read_local_sha() -> str:
    if not SYNC_STATE_FILE.is_file():
        return ""
    return SYNC_STATE_FILE.read_text(encoding="utf-8").strip()


def fetch_bytes(rel_path: str, timeout: int = 20) -> bytes:
    url = RAW_BASE + rel_path
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "prathameshnium.github.io-sync/1.0"},
    )
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read()


def transform_fonts_css(text: str) -> str:
    return text.replace("../_assets/fonts/", "./fonts/")


def transform_webmanifest(text: str) -> str:
    data = json.loads(text)
    data["theme_color"] = "#0f172a"
    data["background_color"] = "#0f172a"
    data["scope"] = "./"
    data["start_url"] = "./index.html"
    return json.dumps(data, indent=4) + "\n"


def transform_main_js(text: str) -> str:
    """Adapt Academic Portfolio's shared header/footer script for the root origin."""
    prefix_block_re = re.compile(
        r"const inPagesDir = window\.location\.pathname\.includes\('/pages/'\);\s*"
        r"const P = inPagesDir \? '' : 'pages/';[^\n]*\n\s*"
        r"const R = inPagesDir \? '\.\./' : '';[^\n]*\n\s*"
        r"const H = inPagesDir \? '\.\./index\.html' : '';[^\n]*",
        re.MULTILINE,
    )
    prefix_replacement = (
        f"const PORTFOLIO_BASE = '{PORTFOLIO_URL}';\n"
        "    const P = PORTFOLIO_BASE + 'pages/';       // prefix for Academic Portfolio subpages\n"
        "    const R = PORTFOLIO_BASE;                  // prefix for Academic Portfolio root files\n"
        "    const H = '';                              // home-page section anchors stay on root"
    )
    if prefix_block_re.search(text):
        text = prefix_block_re.sub(prefix_replacement, text, count=1)
    else:
        raise RuntimeError("Could not locate path prefix block in upstream _assets/js/main.js")

    text = text.replace(
        '<a href="${R}index.html" class="site-brand',
        '<a href="index.html" class="site-brand',
    )
    text = text.replace(
        '<a href="${R}index.html" class="nav-link whitespace-nowrap">Home</a>',
        '<a href="index.html" class="nav-link whitespace-nowrap">Home</a>',
    )
    text = text.replace(
        '<a href="${R}index.html" class="block w-full text-left py-2 px-4 rounded-lg bg-accent-orange/10 border border-accent-orange text-accent-orange font-semibold">Home</a>',
        '<a href="index.html" class="block w-full text-left py-2 px-4 rounded-lg bg-accent-orange/10 border border-accent-orange text-accent-orange font-semibold">Home</a>',
    )

    desktop_target = '<a href="${P}computational-works.html" class="${dropdownLink}">Computational Works</a>'
    desktop_addition = (
        '<a href="projects.html" class="${dropdownLink}">Interactive Projects</a>\n'
        '                        ' + desktop_target
    )
    if 'href="projects.html"' not in text and desktop_target in text:
        text = text.replace(desktop_target, desktop_addition, 1)

    mobile_target = '<a href="${P}computational-works.html" class="block py-2 nav-link">Computational Works</a>'
    mobile_addition = (
        '<a href="projects.html" class="block py-2 nav-link">Interactive Projects</a>\n'
        '                    ' + mobile_target
    )
    if mobile_target in text:
        text = text.replace(mobile_target, mobile_addition, 1)

    email_helper = """
    // Click-to-copy email without static mailto: links
    function setupEmailCopyButtons() {
        document.querySelectorAll('[data-copy-email]').forEach(button => {
            const labelEl = button.querySelector('[data-email-label]');
            const originalText = labelEl ? labelEl.textContent : button.textContent;
            let timer;
            button.addEventListener('click', () => {
                clearTimeout(timer);
                const addr = 'prathameshnium' + '@' + 'duck' + '.' + 'com';
                copyText(addr).then(() => {
                    if (labelEl) {
                        labelEl.textContent = 'Email copied!';
                    }
                    button.classList.add('text-accent-orange');
                    timer = setTimeout(() => {
                        if (labelEl) {
                            labelEl.textContent = originalText;
                        }
                        button.classList.remove('text-accent-orange');
                    }, 2000);
                });
            });
        });
    }
"""
    if "setupEmailCopyButtons" not in text:
        text = text.replace(
            "    function setupCitationButtons()",
            email_helper + "\n    function setupCitationButtons()",
            1,
        )
        text = text.replace(
            "        setupCitationButtons();",
            "        setupCitationButtons();\n        setupEmailCopyButtons();",
            1,
        )

    return text


def transform_json_ld(html: str) -> str:
    pattern = re.compile(
        r'(<script type="application/ld\+json">\s*)(.*?)(\s*</script>)',
        re.DOTALL,
    )
    match = pattern.search(html)
    if not match:
        return html
    data = json.loads(match.group(2))
    data["url"] = ROOT_URL
    data.setdefault("alternateName", ["Prathamesh Deshmukh", "prathameshnium"])
    existing = list(data.get("sameAs", []))
    seen = set(existing)
    for url in AUTHORITATIVE_SAME_AS:
        base_key = url.split("&", 1)[0].rstrip("/")
        if not any(e.split("&", 1)[0].rstrip("/") == base_key for e in seen):
            existing.append(url)
            seen.add(url)
    data["sameAs"] = existing
    rendered = json.dumps(data, indent=2, ensure_ascii=False)
    return html[: match.start()] + match.group(1) + rendered + match.group(3) + html[match.end() :]


def transform_index_html(html: str) -> str:
    """Adapt Academic Portfolio index.html for root https://prathameshnium.github.io/."""
    if ROOT_GOOGLE_VERIFICATION not in html:
        html = html.replace(
            '<meta name="google-site-verification"',
            f'<meta name="google-site-verification" content="{ROOT_GOOGLE_VERIFICATION}">\n    <meta name="google-site-verification"',
            1,
        )

    html = re.sub(
        r"Physics PhD,\s*Researcher",
        "Physics PhD Scholar, Researcher",
        html,
    )
    html = html.replace(
        "Physics PhD, Scientific Programmer",
        "Physics PhD Scholar, Scientific Programmer",
    )

    html = html.replace(
        f'<link rel="canonical" href="{PORTFOLIO_URL}">',
        f'<link rel="canonical" href="{ROOT_URL}">',
    )
    html = html.replace(
        f'<meta property="og:url" content="{PORTFOLIO_URL}">',
        f'<meta property="og:url" content="{ROOT_URL}">',
    )
    banner_root = f"{ROOT_URL}assets/banner.png"
    html = html.replace(
        f"{PORTFOLIO_URL}_assets/banner.png",
        banner_root,
    )
    if 'name="theme-color"' not in html:
        html = html.replace(
            '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
            '<meta name="viewport" content="width=device-width, initial-scale=1.0">\n    <meta name="theme-color" content="#0f172a">',
            1,
        )
    if 'property="og:image:width"' not in html:
        html = html.replace(
            f'<meta property="og:image" content="{banner_root}">',
            f'<meta property="og:image" content="{banner_root}">\n'
            '    <meta property="og:image:width" content="1200">\n'
            '    <meta property="og:image:height" content="630">\n'
            '    <meta property="og:image:alt" content="Prathamesh Keshao Deshmukh — Experimental Condensed Matter Physics &amp; Scientific Automation">',
            1,
        )

    html = html.replace(
        'href="llms.txt"',
        f'href="{PORTFOLIO_URL}llms.txt"',
    )
    html = html.replace(
        'href="llms-full.txt"',
        f'href="{PORTFOLIO_URL}llms-full.txt"',
    )

    html = html.replace(
        "connect-src 'self'",
        "connect-src 'self' https://prathameshnium.github.io",
        1,
    )
    html = html.replace(
        "img-src 'self' data:",
        "img-src 'self' https://prathameshnium.github.io data:",
        1,
    )
    html = html.replace(
        "form-action 'self'",
        "form-action 'self' https://prathameshnium.github.io",
        1,
    )

    html = html.replace('href="_assets/', 'href="assets/portfolio/')
    html = html.replace('src="_assets/', 'src="assets/portfolio/')

    html = re.sub(
        r'(href|action)="pages/([^"]+)"',
        rf'\1="{PORTFOLIO_URL}pages/\2"',
        html,
    )

    html = html.replace(
        f'<a href="{PORTFOLIO_URL}pages/computational-works.html" class="stat-link text-center" aria-label="View all projects">',
        '<a href="projects.html" class="stat-link text-center" aria-label="View interactive projects">',
    )

    mailto_re = re.compile(
        r'<a\s+href="mailto:prathameshnium\[at\]duck\[dot\]com"\s+class="([^"]*)">\s*'
        r'<i([^>]*)></i>\s*'
        r'<span([^>]*)>prathameshnium\[at\]duck\[dot\]com</span>\s*'
        r'</a>',
        re.DOTALL,
    )
    html = mailto_re.sub(
        r'<button type="button" data-copy-email class="\1" aria-label="Copy email address" title="Click to copy email address">'
        r'\n                        <i\2></i>'
        r'\n                        <span\3 data-email-label>prathameshnium[at]duck[dot]com</span>'
        r'\n                    </button>',
        html,
    )

    html = transform_json_ld(html)

    banner_comment = (
        "<!-- Synced from prathameshnium/Prathamesh_Deshmukh_Academic_Portfolio/index.html "
        "via tools/sync_portfolio.py -->\n"
    )
    if banner_comment not in html:
        html = html.replace("<!DOCTYPE html>\n", "<!DOCTYPE html>\n" + banner_comment, 1)

    return html


def sync_all(check_only: bool = False, force: bool = False) -> bool:
    """Sync all files. Returns True if any file changed (or would change in --check mode)."""
    upstream_sha = get_upstream_sha()
    local_sha = read_local_sha()

    if not force and local_sha and local_sha == upstream_sha:
        print(f"Upstream unchanged ({upstream_sha[:12]}). Skipping downloads.")
        return False

    # Fetch all required upstream files concurrently to minimize network wall-clock time.
    all_sources = [src for src, _ in STATIC_ASSETS] + list(TRANSFORMED_SOURCES)
    with ThreadPoolExecutor(max_workers=6) as pool:
        fetched = dict(zip(all_sources, pool.map(fetch_bytes, all_sources)))

    changed = False

    def write_if_changed(rel_dest: str, content: bytes) -> None:
        nonlocal changed
        dest = ROOT / rel_dest
        if dest.exists() and dest.read_bytes() == content:
            return
        changed = True
        if check_only:
            print(f"[OUT OF SYNC] {rel_dest}")
            return
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_bytes(content)
        print(f"[UPDATED] {rel_dest}")

    for src_rel, dest_rel in STATIC_ASSETS:
        write_if_changed(dest_rel, fetched[src_rel])

    fonts_css = transform_fonts_css(fetched["_assets/fonts.css"].decode("utf-8"))
    write_if_changed("assets/portfolio/fonts.css", fonts_css.encode("utf-8"))

    manifest = transform_webmanifest(fetched["site.webmanifest"].decode("utf-8"))
    write_if_changed("site.webmanifest", manifest.encode("utf-8"))

    main_js = transform_main_js(fetched["_assets/js/main.js"].decode("utf-8"))
    write_if_changed("assets/portfolio/js/main.js", main_js.encode("utf-8"))

    index_html = transform_index_html(fetched["index.html"].decode("utf-8"))
    write_if_changed("index.html", index_html.encode("utf-8"))

    if not check_only and upstream_sha:
        state_bytes = (upstream_sha + "\n").encode("utf-8")
        if not SYNC_STATE_FILE.exists() or SYNC_STATE_FILE.read_bytes() != state_bytes:
            SYNC_STATE_FILE.write_bytes(state_bytes)
            print(f"[UPDATED] tools/.sync-state ({upstream_sha[:12]})")

    return changed


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--check",
        action="store_true",
        help="Check whether synced files match upstream without writing.",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="Fetch and re-check all upstream files even when the cached commit SHA matches.",
    )
    args = parser.parse_args(argv)

    try:
        changed = sync_all(check_only=args.check, force=args.force)
    except urllib.error.URLError as exc:
        print(f"Sync failed (network error): {exc}", file=sys.stderr)
        return 2

    if args.check:
        if changed:
            print("One or more synced files differ from upstream.", file=sys.stderr)
            return 1
        print("All synced files are up to date.")
        return 0

    print("Sync complete." if changed else "Already up to date.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

"""Zero-dependency structural, security, sync, and ground-truth tests for prathameshnium.github.io."""

from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
import unittest
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

import sync_portfolio  # noqa: E402

PROJECTS_HTML = ROOT / "projects.html"
INDEX_HTML = ROOT / "index.html"
STYLE_CSS = ROOT / "assets" / "style.css"
MAIN_JS = ROOT / "assets" / "main.js"
SITEMAP_XML = ROOT / "sitemap.xml"
LLMS_TXT = ROOT / "llms.txt"
README_MD = ROOT / "Readme.md"
MANIFEST_JSON = ROOT / "site.webmanifest"
BANNER_PNG = ROOT / "assets" / "banner.png"


class SiteHTMLParser(HTMLParser):
    """Collects tags, attributes, and script contents for static inspection."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.elements = []
        self.scripts = []
        self._in_script = False
        self._current_script = None

    def handle_starttag(self, tag, attrs):
        attr_dict = {k.lower(): v for k, v in attrs}
        self.elements.append((tag.lower(), attr_dict))
        if tag.lower() == "script":
            self._in_script = True
            self._current_script = {"attrs": attr_dict, "content": ""}

    def handle_startendtag(self, tag, attrs):
        attr_dict = {k.lower(): v for k, v in attrs}
        self.elements.append((tag.lower(), attr_dict))

    def handle_data(self, data):
        if self._in_script and self._current_script is not None:
            self._current_script["content"] += data

    def handle_endtag(self, tag):
        if tag.lower() == "script" and self._in_script:
            self.scripts.append(self._current_script)
            self._in_script = False
            self._current_script = None


def parse_html(path: Path) -> SiteHTMLParser:
    parser = SiteHTMLParser()
    parser.feed(path.read_text(encoding="utf-8"))
    return parser


class SiteTestCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.projects_text = PROJECTS_HTML.read_text(encoding="utf-8")
        cls.projects_doc = parse_html(PROJECTS_HTML)
        cls.index_text = INDEX_HTML.read_text(encoding="utf-8")
        cls.index_doc = parse_html(INDEX_HTML)
        cls.css_text = STYLE_CSS.read_text(encoding="utf-8")
        cls.js_text = MAIN_JS.read_text(encoding="utf-8")

    def test_landmarks_single_h1_and_skip_link(self):
        for name, doc in (("projects.html", self.projects_doc), ("index.html", self.index_doc)):
            tags = [tag for tag, _ in doc.elements]
            self.assertEqual(tags.count("h1"), 1, f"{name} must contain exactly one <h1>")
            for landmark in ("header", "main", "footer"):
                self.assertIn(landmark, tags, f"Missing <{landmark}> landmark in {name}")

        proj_tags = [tag for tag, _ in self.projects_doc.elements]
        self.assertIn("nav", proj_tags, "Missing <nav> landmark in projects.html")

        skip_links = [
            attrs
            for tag, attrs in self.projects_doc.elements
            if tag == "a" and "skip" in (attrs.get("class") or "").split()
        ]
        self.assertTrue(skip_links, "Missing skip link in projects.html")
        self.assertEqual(skip_links[0].get("href"), "#projects")

    def test_valid_json_ld_and_same_as(self):
        expected_profiles = {
            "https://lefttosolve.com/a/prathameshnium",
            "https://openalex.org/authors/A5107399061",
            "https://www.webofscience.com/wos/author/record/OFN-9289-2025",
            "https://orcid.org/0009-0008-3278-0837",
            "https://www.scopus.com/authid/detail.uri?authorId=59544780300",
            "https://bsky.app/profile/prathameshnium.bsky.social",
            "https://fediscience.org/@prathamesh",
        }
        for name, doc in (("projects.html", self.projects_doc), ("index.html", self.index_doc)):
            ld_scripts = [
                s for s in doc.scripts if s["attrs"].get("type") == "application/ld+json"
            ]
            self.assertEqual(len(ld_scripts), 1, f"Expected one JSON-LD script block in {name}")
            data = json.loads(ld_scripts[0]["content"])
            self.assertEqual(data.get("@type"), "Person")
            self.assertIn("Prathamesh", data.get("name", ""))
            same_as = set(data.get("sameAs", []))
            for url in expected_profiles:
                self.assertIn(url, same_as, f"Missing {url} in JSON-LD sameAs ({name})")
            self.assertTrue(
                any("scholar.google.com/citations?user=DJgzI30AAAAJ" in u for u in same_as),
                f"Missing Google Scholar ID in JSON-LD sameAs ({name})",
            )

    def test_strict_csp_and_security_headers(self):
        for name, doc in (("projects.html", self.projects_doc), ("index.html", self.index_doc)):
            metas = [attrs for tag, attrs in doc.elements if tag == "meta"]
            csp_metas = [
                m.get("content", "")
                for m in metas
                if (m.get("http-equiv") or "").lower() == "content-security-policy"
            ]
            self.assertEqual(len(csp_metas), 1, f"{name} must define a CSP meta tag")
            csp = csp_metas[0]
            script_src_match = re.search(r"script-src\s+([^;]+)", csp)
            self.assertIsNotNone(script_src_match, f"CSP must specify script-src in {name}")
            script_src = script_src_match.group(1)
            self.assertIn("'self'", script_src)
            self.assertNotIn("'unsafe-inline'", script_src)
            self.assertNotIn("'unsafe-eval'", script_src)

            referrer_metas = [
                m.get("content", "") for m in metas if (m.get("name") or "").lower() == "referrer"
            ]
            self.assertIn("strict-origin-when-cross-origin", referrer_metas)

            # Zero inline event handlers across HTML pages.
            for tag, attrs in doc.elements:
                inline_handlers = [k for k in attrs if k.startswith("on")]
                self.assertEqual(
                    inline_handlers,
                    [],
                    f"Inline event handler(s) {inline_handlers} found on <{tag}> in {name}",
                )

            # Zero executable inline <script> blocks across HTML pages.
            for script in doc.scripts:
                attrs = script["attrs"]
                is_json_ld = attrs.get("type") == "application/ld+json"
                has_src = bool(attrs.get("src"))
                self.assertTrue(
                    is_json_ld or has_src,
                    f"Executable inline <script> found in {name}: {script['content'][:80]!r}",
                )

    def test_local_href_and_src_resolve(self):
        for name, doc in (("projects.html", self.projects_doc), ("index.html", self.index_doc)):
            for tag, attrs in doc.elements:
                for attr in ("href", "src"):
                    val = attrs.get(attr)
                    if not val:
                        continue
                    if val.startswith(("http://", "https://", "#", "mailto:", "data:")):
                        continue
                    local_path = (ROOT / val.split("?", 1)[0].split("#", 1)[0]).resolve()
                    self.assertTrue(
                        local_path.is_file(),
                        f"Broken local {attr}={val!r} on <{tag}> in {name}",
                    )

    def test_images_have_dimensions_and_decoding(self):
        for name, doc in (("projects.html", self.projects_doc), ("index.html", self.index_doc)):
            imgs = [attrs for tag, attrs in doc.elements if tag == "img"]
            if name == "projects.html":
                self.assertGreater(len(imgs), 0, "Expected images in projects.html")
            for img in imgs:
                src = img.get("src", "<unknown>")
                for dim in ("width", "height"):
                    val = img.get(dim)
                    self.assertIsNotNone(val, f"<img> missing explicit {dim} in {name}: {src}")
                    self.assertRegex(val, r"^\d+$", f"<img> {dim}={val!r} must be numeric: {src}")
                    self.assertGreater(int(val), 0, f"<img> {dim} must be > 0: {src}")
                self.assertEqual(
                    img.get("decoding"),
                    "async",
                    f"<img> missing decoding='async' in {name}: {src}",
                )

    def test_target_blank_links_have_noopener_noreferrer(self):
        for name, doc in (("projects.html", self.projects_doc), ("index.html", self.index_doc)):
            for tag, attrs in doc.elements:
                if tag == "a" and attrs.get("target") == "_blank":
                    rel_tokens = set((attrs.get("rel") or "").lower().split())
                    self.assertTrue(
                        {"noopener", "noreferrer"}.issubset(rel_tokens),
                        f"Missing rel='noopener noreferrer' on {attrs.get('href')} in {name}",
                    )

    def test_required_links_brand_assets_and_social_metadata(self):
        # Verify newer synced logo/favicon set and banner exist locally.
        for filename in (
            "favicon.ico",
            "favicon-16x16.png",
            "favicon-32x32.png",
            "apple-touch-icon.png",
            "android-chrome-192x192.png",
            "android-chrome-512x512.png",
            "site.webmanifest",
        ):
            self.assertTrue((ROOT / filename).is_file(), f"Missing synced root asset: {filename}")
        self.assertTrue(BANNER_PNG.is_file(), "Missing synced assets/banner.png")
        manifest = json.loads(MANIFEST_JSON.read_text(encoding="utf-8"))
        self.assertEqual(manifest.get("theme_color"), "#0f172a")

        hrefs = {
            attrs.get("href")
            for tag, attrs in self.projects_doc.elements
            if tag in ("a", "link") and attrs.get("href")
        }
        required_urls = [
            "https://lefttosolve.com/a/prathameshnium",
            "https://github.com/lefttosolve2/open-math-agents",
            "https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/",
            "https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/pages/cv.html",
            "https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/llms.txt",
            "https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/llms-full.txt",
            "https://prathameshnium.github.io/ITMS-Integrated-Transport-Measurement-System/",
            "https://github.com/prathameshnium/ITMS-Integrated-Transport-Measurement-System",
            "https://doi.org/10.5281/zenodo.18377216",
            "favicon-32x32.png",
            "apple-touch-icon.png",
            "site.webmanifest",
        ]
        for url in required_urls:
            self.assertIn(url, hrefs, f"Required URL missing from projects.html: {url}")

        # Alternate markdown links for AI/LLM discovery on both pages.
        for name, doc in (("projects.html", self.projects_doc), ("index.html", self.index_doc)):
            alt_md_hrefs = {
                attrs.get("href")
                for tag, attrs in doc.elements
                if tag == "link"
                and attrs.get("rel") == "alternate"
                and attrs.get("type") == "text/markdown"
            }
            self.assertIn(
                "https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/llms.txt",
                alt_md_hrefs,
                f"Missing llms.txt alternate link in {name}",
            )
            self.assertIn(
                "https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/llms-full.txt",
                alt_md_hrefs,
                f"Missing llms-full.txt alternate link in {name}",
            )

        # Copy for AI button present in projects.html nav.
        copy_ai_btns = [
            attrs
            for tag, attrs in self.projects_doc.elements
            if tag == "button" and attrs.get("id") == "copy-ai"
        ]
        self.assertEqual(len(copy_ai_btns), 1, "Missing #copy-ai button in projects.html nav")

        # Social cards point to the synced 1200x630 banner on both pages.
        banner = "https://prathameshnium.github.io/assets/banner.png"
        for name, doc in (("projects.html", self.projects_doc), ("index.html", self.index_doc)):
            metas = [attrs for tag, attrs in doc.elements if tag == "meta"]
            self.assertTrue(
                any(m.get("name") == "twitter:card" and m.get("content") == "summary_large_image" for m in metas),
                f"twitter:card must be summary_large_image in {name}",
            )
            self.assertTrue(
                any(m.get("property") == "og:image" and m.get("content") == banner for m in metas),
                f"og:image must point to synced 1200x630 banner in {name}",
            )
            self.assertTrue(
                any(m.get("name") == "twitter:image" and m.get("content") == banner for m in metas),
                f"twitter:image must point to synced 1200x630 banner in {name}",
            )

        # Verify temperature slider removed and 3D flip logo (GitHub -> PD) present.
        self.assertNotIn('id="temp"', self.projects_text)
        self.assertNotIn("tempbox", self.projects_text)
        self.assertNotIn("Spin Lattice Temperature", self.projects_text)
        img_srcs = {attrs.get("src") for tag, attrs in self.projects_doc.elements if tag == "img"}
        self.assertIn("https://github.com/prathameshnium.png", img_srcs)
        self.assertIn("android-chrome-192x192.png", img_srcs)

        # No stale ITMS-Hardware URLs.
        self.assertNotIn("ITMS-Hardware", self.projects_text)

    def test_ground_truth_guardrails(self):
        for path in (PROJECTS_HTML, INDEX_HTML, LLMS_TXT, README_MD):
            text = path.read_text(encoding="utf-8")
            self.assertNotRegex(
                text,
                r"\bDr\.?\s+Prathamesh\b",
                f"Must not refer to Prathamesh as Dr. in {path.name}",
            )

        # Titles must not imply a completed PhD.
        for name, text in (("projects.html", self.projects_text), ("index.html", self.index_text)):
            self.assertIn("PhD Scholar", text, f"Expected 'PhD Scholar' in {name}")
            self.assertNotIn("Physics PhD</title>", text)
            self.assertNotRegex(text, r"<title>[^<]*Physics PhD,", f"Title implies completed PhD in {name}")

        # Must not list DFT as a portfolio skill.
        for path in (PROJECTS_HTML, INDEX_HTML, LLMS_TXT):
            text = path.read_text(encoding="utf-8")
            self.assertNotRegex(text, r"\bDFT\b", f"Must not list DFT in {path.name}")

        # Email must stay literally obfuscated without raw @ or mailto: in static HTML.
        for name, text in (("projects.html", self.projects_text), ("index.html", self.index_text)):
            self.assertIn("prathameshnium[at]duck[dot]com", text, f"Missing obfuscated email in {name}")
            self.assertNotIn("prathameshnium@duck.com", text)
            self.assertNotIn("pdeshmukh@csr.res.in", text)
            self.assertNotRegex(text, r"mailto:", f"Avoid raw mailto: in static HTML ({name})")

    def test_synced_index_home_and_sitemap(self):
        # index.html serves the synced homepage directly (no meta refresh or noindex).
        metas = [attrs for tag, attrs in self.index_doc.elements if tag == "meta"]
        self.assertFalse(
            any((m.get("http-equiv") or "").lower() == "refresh" for m in metas),
            "index.html should serve the synced homepage directly without meta refresh redirect",
        )
        robots = [m.get("content", "") for m in metas if (m.get("name") or "").lower() == "robots"]
        self.assertTrue(any("index" in r and "noindex" not in r for r in robots), "index.html must be indexable")

        # Preserves root Google Search Console verification tag.
        verifications = [
            m.get("content", "") for m in metas if (m.get("name") or "").lower() == "google-site-verification"
        ]
        self.assertIn(sync_portfolio.ROOT_GOOGLE_VERIFICATION, verifications)

        canonical_links = [
            attrs.get("href")
            for tag, attrs in self.index_doc.elements
            if tag == "link" and attrs.get("rel") == "canonical"
        ]
        self.assertIn("https://prathameshnium.github.io/", canonical_links)

        # Sitemap XML validity and entries.
        tree = ET.parse(SITEMAP_XML)
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        locs = [el.text.strip() for el in tree.getroot().findall("sm:url/sm:loc", ns) if el.text]
        self.assertIn("https://prathameshnium.github.io/", locs)
        self.assertIn("https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/", locs)
        self.assertIn("https://prathameshnium.github.io/projects.html", locs)
        self.assertIn(
            "https://prathameshnium.github.io/ITMS-Integrated-Transport-Measurement-System/",
            locs,
        )
        self.assertFalse(any("ITMS-Hardware" in loc for loc in locs))

    def test_css_and_js_performance_guards(self):
        self.assertNotRegex(
            self.css_text,
            r"transition\s*:\s*all\b",
            "Replace transition: all with explicit GPU-friendly properties",
        )
        self.assertIn("content-visibility: auto", self.css_text)
        self.assertIn("contain-intrinsic-size: auto 600px", self.css_text)
        self.assertIn("#0f172a", self.css_text)
        self.assertIn("#1e293b", self.css_text)
        self.assertIn("#f59e0b", self.css_text)
        self.assertIn("Junicode", self.css_text)

        # Ensure onScroll uses cached maxScroll instead of reading scrollHeight per frame.
        on_scroll_match = re.search(r"function onScroll\(\)\s*\{([^}]*)\}", self.js_text)
        self.assertIsNotNone(on_scroll_match)
        self.assertNotIn("scrollHeight", on_scroll_match.group(1))
        self.assertIn("ResizeObserver", self.js_text)
        self.assertIn("15 * 60 * 1000", self.js_text)
        self.assertIn("rootMargin: '250px'", self.js_text)
        self.assertIn("cancelAnimationFrame", self.js_text)

    def test_sync_portfolio_transforms(self):
        sample_fonts = "src: url('../_assets/fonts/inter-v12-latin-regular.woff2') format('woff2');"
        self.assertIn("url('./fonts/inter-v12-latin-regular.woff2')", sync_portfolio.transform_fonts_css(sample_fonts))

        sample_html = (
            '<!DOCTYPE html><html><head>'
            '<meta name="google-site-verification" content="UPSTREAM">'
            '<meta name="viewport" content="width=device-width, initial-scale=1.0">'
            '<title>Prathamesh Deshmukh | Physics PhD, Researcher &amp; Scientific Programmer</title>'
            '<meta property="og:url" content="https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/">'
            '<meta property="og:image" content="https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/_assets/banner.png">'
            '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; img-src \'self\' data:; connect-src \'self\'; form-action \'self\';">'
            '<link rel="canonical" href="https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/">'
            '<link rel="stylesheet" href="_assets/style.css">'
            '</head><body>'
            '<a href="pages/research.html">Research</a>'
            '<a href="mailto:prathameshnium[at]duck[dot]com" class="flex items-center social-icon">'
            '<i class="fas fa-envelope"></i><span class="text-lg">prathameshnium[at]duck[dot]com</span></a>'
            '</body></html>'
        )
        out = sync_portfolio.transform_index_html(sample_html)
        self.assertIn(sync_portfolio.ROOT_GOOGLE_VERIFICATION, out)
        self.assertIn("Physics PhD Scholar, Researcher", out)
        self.assertIn('href="https://prathameshnium.github.io/"', out)
        self.assertIn('content="https://prathameshnium.github.io/assets/banner.png"', out)
        self.assertIn('href="assets/portfolio/style.css"', out)
        self.assertIn('href="https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/pages/research.html"', out)
        self.assertNotIn("mailto:", out)
        self.assertIn("data-copy-email", out)


if __name__ == "__main__":
    unittest.main()

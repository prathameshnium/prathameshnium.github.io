"""Zero-dependency structural, security, and ground-truth tests for prathameshnium.github.io."""

from html.parser import HTMLParser
import json
from pathlib import Path
import re
import unittest
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parent.parent
PROJECTS_HTML = ROOT / "projects.html"
INDEX_HTML = ROOT / "index.html"
STYLE_CSS = ROOT / "assets" / "style.css"
MAIN_JS = ROOT / "assets" / "main.js"
SITEMAP_XML = ROOT / "sitemap.xml"
LLMS_TXT = ROOT / "llms.txt"
README_MD = ROOT / "Readme.md"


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
        tags = [tag for tag, _ in self.projects_doc.elements]
        self.assertEqual(tags.count("h1"), 1, "projects.html must contain exactly one <h1>")
        for landmark in ("main", "nav", "footer"):
            self.assertIn(landmark, tags, f"Missing <{landmark}> landmark in projects.html")

        skip_links = [
            attrs
            for tag, attrs in self.projects_doc.elements
            if tag == "a" and "skip" in (attrs.get("class") or "").split()
        ]
        self.assertTrue(skip_links, "Missing skip link in projects.html")
        self.assertEqual(skip_links[0].get("href"), "#projects")

    def test_valid_json_ld_and_same_as(self):
        ld_scripts = [
            s for s in self.projects_doc.scripts if s["attrs"].get("type") == "application/ld+json"
        ]
        self.assertEqual(len(ld_scripts), 1, "Expected one JSON-LD script block")
        data = json.loads(ld_scripts[0]["content"])
        self.assertEqual(data.get("@type"), "Person")
        self.assertIn("Prathamesh", data.get("name", ""))
        same_as = set(data.get("sameAs", []))
        expected_profiles = {
            "https://lefttosolve.com/a/prathameshnium",
            "https://openalex.org/authors/A5107399061",
            "https://www.webofscience.com/wos/author/record/OFN-9289-2025",
            "https://orcid.org/0009-0008-3278-0837",
            "https://www.scopus.com/authid/detail.uri?authorId=59544780300",
            "https://scholar.google.com/citations?user=DJgzI30AAAAJ",
            "https://bsky.app/profile/prathameshnium.bsky.social",
            "https://fediscience.org/@prathamesh",
        }
        for url in expected_profiles:
            self.assertIn(url, same_as, f"Missing {url} in JSON-LD sameAs")

    def test_strict_csp_and_security_headers(self):
        metas = [attrs for tag, attrs in self.projects_doc.elements if tag == "meta"]
        csp_metas = [
            m.get("content", "")
            for m in metas
            if (m.get("http-equiv") or "").lower() == "content-security-policy"
        ]
        self.assertEqual(len(csp_metas), 1, "projects.html must define a CSP meta tag")
        csp = csp_metas[0]
        script_src_match = re.search(r"script-src\s+([^;]+)", csp)
        self.assertIsNotNone(script_src_match, "CSP must specify script-src")
        script_src = script_src_match.group(1)
        self.assertIn("'self'", script_src)
        self.assertNotIn("'unsafe-inline'", script_src)
        self.assertNotIn("'unsafe-eval'", script_src)

        referrer_metas = [
            m.get("content", "") for m in metas if (m.get("name") or "").lower() == "referrer"
        ]
        self.assertIn("strict-origin-when-cross-origin", referrer_metas)

        # Zero inline event handlers across HTML pages.
        for name, doc in (("projects.html", self.projects_doc), ("index.html", self.index_doc)):
            for tag, attrs in doc.elements:
                inline_handlers = [k for k in attrs if k.startswith("on")]
                self.assertEqual(
                    inline_handlers,
                    [],
                    f"Inline event handler(s) {inline_handlers} found on <{tag}> in {name}",
                )

        # Zero executable inline <script> blocks in projects.html and index.html.
        for name, doc in (("projects.html", self.projects_doc), ("index.html", self.index_doc)):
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
        imgs = [attrs for tag, attrs in self.projects_doc.elements if tag == "img"]
        self.assertGreater(len(imgs), 0, "Expected images in projects.html")
        for img in imgs:
            src = img.get("src", "<unknown>")
            for dim in ("width", "height"):
                val = img.get(dim)
                self.assertIsNotNone(val, f"<img> missing explicit {dim}: {src}")
                self.assertRegex(val, r"^\d+$", f"<img> {dim}={val!r} must be numeric: {src}")
                self.assertGreater(int(val), 0, f"<img> {dim} must be > 0: {src}")
            self.assertEqual(
                img.get("decoding"),
                "async",
                f"<img> missing decoding='async': {src}",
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

    def test_required_links_and_social_metadata(self):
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
        ]
        for url in required_urls:
            self.assertIn(url, hrefs, f"Required URL missing from projects.html: {url}")

        # Alternate markdown links for AI/LLM discovery.
        alt_md_hrefs = {
            attrs.get("href")
            for tag, attrs in self.projects_doc.elements
            if tag == "link"
            and attrs.get("rel") == "alternate"
            and attrs.get("type") == "text/markdown"
        }
        self.assertIn(
            "https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/llms.txt",
            alt_md_hrefs,
        )
        self.assertIn(
            "https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/llms-full.txt",
            alt_md_hrefs,
        )

        # Copy for AI button present.
        copy_ai_btns = [
            attrs
            for tag, attrs in self.projects_doc.elements
            if tag == "button" and attrs.get("id") == "copy-ai"
        ]
        self.assertEqual(len(copy_ai_btns), 1, "Missing #copy-ai button in nav")

        # Social card upgrade.
        metas = [attrs for tag, attrs in self.projects_doc.elements if tag == "meta"]
        banner = "https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/_assets/banner.png"
        self.assertTrue(
            any(m.get("name") == "twitter:card" and m.get("content") == "summary_large_image" for m in metas),
            "twitter:card must be summary_large_image",
        )
        self.assertTrue(
            any(m.get("property") == "og:image" and m.get("content") == banner for m in metas),
            "og:image must point to the 1200x630 banner",
        )
        self.assertTrue(
            any(m.get("name") == "twitter:image" and m.get("content") == banner for m in metas),
            "twitter:image must point to the 1200x630 banner",
        )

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

        # Title must not imply a completed PhD.
        self.assertIn("PhD Scholar", self.projects_text)
        self.assertNotIn("Physics PhD</title>", self.projects_text)

        # Must not list DFT as a portfolio skill.
        for path in (PROJECTS_HTML, LLMS_TXT):
            text = path.read_text(encoding="utf-8")
            self.assertNotRegex(text, r"\bDFT\b", f"Must not list DFT in {path.name}")

        # Email must stay literally obfuscated in static HTML.
        self.assertIn("prathameshnium[at]duck[dot]com", self.projects_text)
        self.assertNotIn("prathameshnium@duck.com", self.projects_text)
        self.assertNotIn("pdeshmukh@csr.res.in", self.projects_text)
        self.assertNotRegex(self.projects_text, r"mailto:", "Avoid raw mailto: in static HTML")

    def test_index_redirect_and_sitemap(self):
        canonical_links = [
            attrs.get("href")
            for tag, attrs in self.index_doc.elements
            if tag == "link" and attrs.get("rel") == "canonical"
        ]
        self.assertIn(
            "https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/",
            canonical_links,
        )
        refresh_metas = [
            attrs.get("content", "")
            for tag, attrs in self.index_doc.elements
            if tag == "meta" and (attrs.get("http-equiv") or "").lower() == "refresh"
        ]
        self.assertTrue(
            any("Prathamesh_Deshmukh_Academic_Portfolio/" in c for c in refresh_metas),
            "index.html must retain meta refresh redirect",
        )

        # Sitemap XML validity and entries.
        tree = ET.parse(SITEMAP_XML)
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        locs = [el.text.strip() for el in tree.getroot().findall("sm:url/sm:loc", ns) if el.text]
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

        # Ensure onScroll uses cached maxScroll instead of reading scrollHeight per frame.
        on_scroll_match = re.search(r"function onScroll\(\)\s*\{([^}]*)\}", self.js_text)
        self.assertIsNotNone(on_scroll_match)
        self.assertNotIn("scrollHeight", on_scroll_match.group(1))
        self.assertIn("ResizeObserver", self.js_text)
        self.assertIn("15 * 60 * 1000", self.js_text)
        self.assertIn("rootMargin: '250px'", self.js_text)
        self.assertIn("cancelAnimationFrame", self.js_text)


if __name__ == "__main__":
    unittest.main()

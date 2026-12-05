# AGENTS.md

Guidelines for humans and coding agents working in `prathameshnium/prathameshnium.github.io`.

## Repository Layout

- `index.html` — Root redirect to `https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/` (retains `<link rel="canonical">`, `<meta http-equiv="refresh">`, Google site verification, and external `assets/redirect.js`).
- `projects.html` — Interactive GitHub Pages project portfolio with the magnetic spin-field hero canvas, temperature (`T_c`) slider, light/dark toggle, filterable `#projects` grid, lazy-loaded `#activity` GitHub API section, `#toolkit` icons, and Konami code easter egg.
- `assets/theme-init.js` — Small blocking script loaded before CSS to apply the saved or system theme without a flash (keeps `projects.html` free of inline executable scripts under strict CSP).
- `assets/redirect.js` — External redirect helper for `index.html` preserving query parameters and URL fragments.
- `assets/style.css` — Design tokens, dark/light themes, layout, and GPU-friendly transitions.
- `assets/main.js` — Client-side interactivity (spin-field canvas with visibility/intersection pausing, zero-reflow cached scroll progress bar, viewport-aware scroll reveals, `Copy for AI` `llms.txt` button, project filters, citation tabs, Tupper's formula mini-demo, and lazy-loaded 15-minute cached GitHub stats).
- `robots.txt` — Root crawler policy (blocks plagiarism/similarity-detection bots; allows reputable search engines and AI crawlers).
- `sitemap.xml` — Sitemap for the root project sites and Academic Portfolio entry point.
- `llms.txt` — Root LLM-readable index pointing to the Academic Portfolio and project sites.
- `tests/test_site.py` — Zero-dependency Python `unittest` suite checking accessibility, JSON-LD, CSP, links, image dimensions, performance guards, and ground-truth facts.
- `.github/workflows/deploy.yml` — Single-job CI + GitHub Pages deploy workflow (`actions/checkout@v6`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5`).

## Ground-Truth Author Rules (Strict)

- **Name:** Prathamesh Keshao Deshmukh (handle: `prathameshnium`).
- **Role:** PhD scholar (in progress, joined May 9, 2022) in experimental condensed matter physics at **UGC-DAE Consortium for Scientific Research (Mumbai Centre)** under **Dr. Sudip Mukherjee**, registered with **Savitribai Phule Pune University**.
- **Never** write "Dr. Prathamesh" or imply the PhD is completed.
- **Never** list `DFT` as a portfolio skill.
- **Contact:** Keep the email literally obfuscated in static HTML (`prathameshnium[at]duck[dot]com`); never include raw `@` email addresses, `mailto:` links, phone numbers, or street addresses in static markup.
- **Authoritative IDs:**
  - ORCID: `0009-0008-3278-0837`
  - OpenAlex: `A5107399061`
  - Scopus: `59544780300`
  - Web of Science: `OFN-9289-2025`
  - Google Scholar: `DJgzI30AAAAJ`
  - Left to Solve: `https://lefttosolve.com/a/prathameshnium`

## Visual, Security & Performance Invariants

- Preserve the existing visual identity, palette, typography, card structure, and interactive widgets.
- Keep `script-src 'self'` strict in CSP: zero inline executable `<script>` blocks and zero inline `on*` event handlers (JSON-LD `<script type="application/ld+json">` is allowed).
- Every `target="_blank"` link must include `rel="noopener noreferrer"`.
- Every `<img>` must include explicit `width`, `height`, and `decoding="async"`.
- Avoid `transition: all` in CSS; keep `content-visibility: auto; contain-intrinsic-size: auto 600px;` on below-the-fold sections.
- Keep `<canvas id="field">` paused whenever off-screen, hidden, or under `prefers-reduced-motion: reduce`, and keep GitHub API calls lazy-loaded with a 15-minute `sessionStorage` cache.

## Running Tests & Local Preview

Run the zero-dependency test suite before committing:

```bash
python -m unittest discover -s tests -v
```

Preview locally:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/projects.html`.

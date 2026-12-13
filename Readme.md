# prathameshnium.github.io

![Prathamesh Keshao Deshmukh — Experimental Condensed Matter Physics & Scientific Automation](assets/banner.png)

Source code for my GitHub Pages root site and interactive project portfolio:

- **Homepage (live-synced Academic Portfolio mirror, no redirect):** **[https://prathameshnium.github.io/](https://prathameshnium.github.io/)**
- **Interactive Project Portfolio:** **[https://prathameshnium.github.io/projects.html](https://prathameshnium.github.io/projects.html)**
- **Full Academic Portfolio & Subpages:** **[https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/](https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/)**

It links to my open-source research software, hardware, formal verification work, repositories, and live demos, sharing the same design system, fonts (`Inter` + `Junicode`), `pd` atomic-orbit logo, and hysteresis-loop banner as the Academic Portfolio.

## Repository Layout

Plain HTML, CSS, and JavaScript with no framework and no build step:

- `index.html` — Directly served, SEO-friendly mirror of the [Academic Portfolio](https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/) homepage synced automatically by `tools/sync_portfolio.py` (no meta/JS redirect, full OpenGraph/Twitter/JSON-LD metadata).
- `projects.html` — Interactive project portfolio page styled to match the Academic Portfolio with strict CSP (`script-src 'self'`), structured JSON-LD metadata, and `llms.txt` discovery links.
- `tools/sync_portfolio.py` — Zero-dependency Python sync script that pulls the latest homepage, favicons/logo, banner, fonts, and shared chrome from `prathameshnium/Prathamesh_Deshmukh_Academic_Portfolio`.
- `assets/banner.png` & root `favicon*.png` / `favicon.ico` / `apple-touch-icon.png` / `android-chrome-*.png` / `site.webmanifest` — Synced brand banner and `pd` atomic-orbit icons.
- `assets/portfolio/` — Synced fonts (`Inter`, `Junicode`), icon font subset, styles, and root-adapted chrome scripts for `index.html` and `projects.html`.
- `assets/theme-init.js` — External pre-paint theme initializer for `projects.html` (defaults to dark to match the Academic Portfolio without flash).
- `assets/style.css` — Academic-Portfolio-aligned dark/light themes, layout, and GPU-friendly transitions for `projects.html`.
- `assets/main.js` — Spin-field hero canvas, dropdown navigation, project filters, citation copy tabs, Tupper's formula mini-demo, `Copy Info for AI` (`llms.txt`) button, and lazy-loaded GitHub stats.
- `robots.txt`, `sitemap.xml`, `llms.txt` — Crawler policy, sitemap, and LLM-readable root index.
- `tests/test_site.py` — Zero-dependency Python `unittest` verification suite.
- `.github/workflows/deploy.yml` — Low-overhead automated sync (once-daily SHA pre-check cron that skips checkout when unchanged, instant push-triggered `repository_dispatch`, or manual `workflow_dispatch`), test verification, and GitHub Pages deployment workflow.

## Automatic Sync With `Prathamesh_Deshmukh_Academic_Portfolio`

This repository stays up to date with `Prathamesh_Deshmukh_Academic_Portfolio` with minimal GitHub Actions usage:

1. **Instant push-triggered sync (`repository_dispatch`, recommended):** Runs only when you actually update `Prathamesh_Deshmukh_Academic_Portfolio`. Add a step at the end of `Prathamesh_Deshmukh_Academic_Portfolio/.github/workflows/deploy.yml` (with a PAT stored as secret `ROOT_SITE_DISPATCH_TOKEN` having `contents: write` on `prathameshnium/prathameshnium.github.io`):

   ```yaml
   - name: Trigger root site sync
     run: |
       curl -fsSL -X POST \
         -H "Accept: application/vnd.github+json" \
         -H "Authorization: Bearer ${{ secrets.ROOT_SITE_DISPATCH_TOKEN }}" \
         https://api.github.com/repos/prathameshnium/prathameshnium.github.io/dispatches \
         -d '{"event_type":"sync-portfolio"}'
   ```

2. **Lightweight daily fallback check:** `.github/workflows/deploy.yml` checks the upstream commit SHA once daily (`cron: "15 3 * * *"`) against `tools/.sync-state` **before** checking out the repo — exiting in ~2 seconds with zero file downloads or deploys when nothing changed. When upstream has a new commit, `tools/sync_portfolio.py` fetches assets in parallel and deploys only if public files changed.
3. **Manual sync:** Run `python tools/sync_portfolio.py` (or `--force`) locally, or click **Run workflow** in the GitHub Actions tab.

## Local Preview & Tests

Run the automated test suite:

```bash
python -m unittest discover -s tests -v
```

Preview locally:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/` and `http://localhost:8000/projects.html`.

## Showing, Not Just Telling

This homepage is more than just a list of links; it represents a personal philosophy.

GitHub Pages are an amazing way to present work. They allow developers to go beyond just static code and create a live, interactive demo. It's refreshing to see this philosophy in the technology frontier: **build something, show it, and see if it sticks.** In many situations, this is a much better approach than the more traditional, paper-based methods of "older" sciences.

My own field is in Materials Science and Physics, which can often feel conservative and, at times, like it's "filled with just a stack of papers."

I strongly believe that my field can learn a lot from the dynamism and "show, don't tell" attitude of the tech world. This homepage is my personal effort to create that intersection. I want to try new, cool, and flexible ways of presenting my scientific research, making it more accessible, interactive, and engaging.

## Science Communication

I believe it is crucial for scientists and researchers to demonstrate their work and actively show it to the public. Communicating with the people on whose money the entire system is built is very important. It also reduces the possibility of governments or other bodies misrepresenting the science.

Scientists should show visualizations of their papers and their work. We need better ways to communicate science **beyond the papers** and not remain in the bubble of our peers. Otherwise, the work itself risks losing value.

Now, more than ever, effective and direct science communication is needed at the frontier of research.

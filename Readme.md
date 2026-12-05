# prathameshnium.github.io

Source code for my GitHub Pages root site and interactive project portfolio:

- **Academic Portfolio (root redirect):** **[https://prathameshnium.github.io/](https://prathameshnium.github.io/)**
- **Interactive Project Portfolio:** **[https://prathameshnium.github.io/projects.html](https://prathameshnium.github.io/projects.html)**

It links to my open-source research software, hardware, formal verification work, repositories, and live demos.

## Repository Layout

Plain HTML, CSS, and JavaScript with no framework and no build step:

- `index.html` — Root redirect to the [Academic Portfolio](https://prathameshnium.github.io/Prathamesh_Deshmukh_Academic_Portfolio/) (via `assets/redirect.js` and `<meta http-equiv="refresh">`).
- `projects.html` — Interactive project portfolio page with strict CSP (`script-src 'self'`), structured JSON-LD metadata, and `llms.txt` discovery links.
- `assets/theme-init.js` — External pre-paint theme initializer (prevents light/dark flash without inline scripts).
- `assets/redirect.js` — External redirect helper for `index.html`.
- `assets/style.css` — Dark/light themes, layout, and GPU-friendly transitions.
- `assets/main.js` — Spin-field hero canvas, project filters, citation copy tabs, Tupper's formula mini-demo, `Copy for AI` (`llms.txt`) button, and lazy-loaded GitHub stats.
- `robots.txt`, `sitemap.xml`, `llms.txt` — Crawler policy, sitemap, and LLM-readable root index.
- `tests/test_site.py` — Zero-dependency Python `unittest` verification suite.
- `.github/workflows/deploy.yml` — Automated test and GitHub Pages deployment workflow.

## Local Preview & Tests

Run the automated test suite:

```bash
python -m unittest discover -s tests -v
```

Preview locally:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/projects.html`.

## Showing, Not Just Telling

This homepage is more than just a list of links; it represents a personal philosophy.

GitHub Pages are an amazing way to present work. They allow developers to go beyond just static code and create a live, interactive demo. It's refreshing to see this philosophy in the technology frontier: **build something, show it, and see if it sticks.** In many situations, this is a much better approach than the more traditional, paper-based methods of "older" sciences.

My own field is in Materials Science and Physics, which can often feel conservative and, at times, like it's "filled with just a stack of papers."

I strongly believe that my field can learn a lot from the dynamism and "show, don't tell" attitude of the tech world. This homepage is my personal effort to create that intersection. I want to try new, cool, and flexible ways of presenting my scientific research, making it more accessible, interactive, and engaging.

## Science Communication

I believe it is crucial for scientists and researchers to demonstrate their work and actively show it to the public. Communicating with the people on whose money the entire system is built is very important. It also reduces the possibility of governments or other bodies misrepresenting the science.

Scientists should show visualizations of their papers and their work. We need better ways to communicate science **beyond the papers** and not remain in the bubble of our peers. Otherwise, the work itself risks losing value.

Now, more than ever, effective and direct science communication is needed at the frontier of research.

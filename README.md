# Studio Unit Zero — website

Plain HTML, CSS and JavaScript. No build step, no dependencies, no framework.
Open `index.html` in a browser and it works; drop the folder on any static host
and it works there too.

---

## Pages

| File | Purpose |
|---|---|
| `index.html` | Home — full-bleed, text-free 6-photo slideshow, nothing else |
| `work.html` | Project index — all 11 projects, no filter |
| `work/<slug>.html` | Case study (×11 — see `scripts/build-projects.py` for the list) |
| `about.html` | Studio statement, portrait, contact channels |
| `contact.html` | Contact channels |
| `404.html` | Not-found page |

Nav is Work / About / Contact.

## Structure

```
css/reset.css     modern reset
css/tokens.css    ALL colour, type, spacing and layout values live here
css/main.css      components, in numbered sections
js/main.js        no dependencies:
                  nav toggle · header scroll state · homepage cover
                  · lightbox · scroll reveal · footer year
img/brand/        logo.png, icon-180.png, favicon.svg
img/work/<slug>/  optimised WebP, per-image widths (see manifest.json)
Projects/         raw, unoptimised source photos, one folder per project
                  (P1 - NAME, P2 - NAME, ...) — never served, keep as masters
scripts/          image pipeline + case-study page generator
```

To restyle the whole site, edit `css/tokens.css`. Brand navy `#1E4592` was
sampled from the supplied logo.

---

## Adding a project

1. Add a new folder under `Projects/`, named `P<n> - NAME` (the number sets
   its order everywhere; the name becomes the slug/title). Numbering within
   a shot doesn't need to be contiguous — files are sorted by the first
   number in their filename, and any file with "plan" in its name is pulled
   out as a floor-plan figure instead of a numbered photo.
2. Add the same `(dirname, slug)` pair to the `PROJECTS` list in
   `scripts/optimise-images.py`.
3. Add a matching entry (title, specs, narrative) to the `COPY` list in
   `scripts/build-projects.py`.
4. Run both scripts (below) and add the new work-card to `work.html` and the
   URL to `sitemap.xml`.

**Optimising the images.** Requires Python with Pillow (`pip install pillow numpy`):

```
python scripts/optimise-images.py
```

Reads every folder in `PROJECTS`, dedupes same-numbered exports (keeps the
highest-resolution file), writes WebP at 480–2800px into `img/work/<slug>/`,
regenerates the logo, and writes `scripts/manifest.json`.

**Generating the case-study pages.**

```
python scripts/build-projects.py
```

Reads `scripts/manifest.json` (images) and the `COPY` list in that same file
(the studio's own project write-ups — location, area, client, narrative) and
overwrites `work/*.html`. Safe to re-run any time either source changes.

---

## Deploying

Any static host. No configuration needed.

- **Netlify** — drag the folder onto app.netlify.com/drop
- **Cloudflare Pages / GitHub Pages / Vercel** — point at the repo root

Before going live, replace `https://studiounitzero.com/` in the `<link rel="canonical">`,
`og:image`, `sitemap.xml` and `robots.txt` with the real domain.

---

## Notes

- Images are WebP only (~96% browser support). The originals in `Projects/`
  are the masters — keep them, they are not served.
- Body text is 16px and `--ink-muted` is 5.1:1 on the page background, so the
  type passes WCAG AA.
- All motion is behind `prefers-reduced-motion`.
- `.reveal` animations only hide content once JS has run, so the page is
  readable if the script fails.

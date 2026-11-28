# Engineering Guides

Static site for technical engineering guides, built with plain HTML, centralized CSS, and minimal vanilla JS.

Currently live: **Unstructured and Specialized Files on Databricks** (`guides/bytes-to-insight/`), covering Unity Catalog volumes, the `FILE` type, Auto Loader, extraction patterns, and an end-to-end reference architecture.

## Layout

- `index.html` — redirects to the active guide (swap to a directory page when more guides are added)
- `assets/css/theme.css` — shared styling, light/dark themes, layout, and interactive components
- `assets/js/theme.js` — sidebar navigation, active section tracking, copy-to-clipboard, and theme toggle
- `guides/bytes-to-insight/` — guide pages and guide-specific diagrams

## Local Preview

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/`.

## Adding Another Guide

Create a folder under `guides/<name>/` and link `../../assets/css/theme.css` and `../../assets/js/theme.js` from each page.

## Deployment

Pushes to `main` deploy automatically to GitHub Pages via `.github/workflows/pages.yml`. In repository **Settings → Pages**, set the source to **GitHub Actions**.

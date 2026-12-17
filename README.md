# Engineering Guides

A collection of Databricks engineering guides with interactive diagrams, working SQL/Python/YAML examples, and production runbooks.

## Live Guides

- **Unstructured and Specialized Files on Databricks** (`guides/bytes-to-insight/`) — Unity Catalog volumes, the `FILE` type, Auto Loader, extraction patterns, and an end-to-end reference architecture.
- **Lakeflow: Ingest, Transform, Orchestrate** (`guides/lakeflow/`) — Lakeflow Connect, Spark Declarative Pipelines, Lakeflow Jobs, Auto CDC, expectations, event log observability, access control, safe migrations, and custom connectors.

## Layout

- `index.html` — directory page linking to all guides
- `assets/css/theme.css` — shared styling, light/dark themes, layout, and interactive components
- `assets/js/theme.js` — sidebar navigation, active section tracking, copy-to-clipboard, and theme toggle
- `guides/bytes-to-insight/` — Unstructured & Specialized Files guide (URL preserved at `/guides/bytes-to-insight/`)
- `guides/lakeflow/` — Lakeflow engineering guide

## Local Preview

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000/`.

## Adding Another Guide

Create a folder under `guides/<name>/`, link `../../assets/css/theme.css` and `../../assets/js/theme.js` (or guide-specific assets), and add a card to `index.html`.

## Deployment

Pushes to `main` deploy automatically to GitHub Pages via `.github/workflows/pages.yml`. In repository **Settings → Pages**, set the source to **GitHub Actions**.

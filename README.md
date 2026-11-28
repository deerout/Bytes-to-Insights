# Engineering Guides (GitHub Pages)

A modular static-site structure for technical and engineering guides with a centralized theme.

## Folder Structure

```text
.
├── index.html                          # Hub page listing all guides
├── assets/
│   ├── css/
│   │   └── theme.css                   # Centralized design tokens, layout, cards, comic strip, code blocks
│   └── js/
│       ├── theme.js                    # Shared sidebar nav, active section tracking, scroll bar, hover zoom
│       └── bytes-to-insight.js         # Guide-specific interactive widgets (architecture map, simulator, stepper)
├── guides/
│   └── bytes-to-insight/
│       ├── index.html                  # Scope, opening comic strip, and architecture overview
│       ├── storage.html                # Volumes, managed vs external, credential chain
│       ├── files-into-tables.html      # Arrival, FILE type, Auto Loader simulator, lifecycle, file registry
│       ├── extraction.html             # Five extraction approaches and running parsers at scale
│       ├── architecture.html           # End-to-end reference architecture, workflow, access, docs
│       └── notebooks.html              # Rendered companion .ipynb notebooks with saved outputs
└── .github/
    └── workflows/
        └── pages.yml                   # GitHub Actions workflow for GitHub Pages deployment
```

## Adding a New Tech Guide

1. Create a folder: `guides/<guide-slug>/`.
2. Add HTML pages linking the centralized assets:
   ```html
   <link rel="stylesheet" href="../../assets/css/theme.css">
   ...
   <script src="../../assets/js/theme.js"></script>
   ```
3. Add a card for your new guide in the root `index.html`.
4. All typography, callout cards, dark code blocks, hover zoom, and sidebar navigation behavior are inherited automatically.

## Hosting on GitHub Pages from a Private Repository

1. Push this repository to GitHub (keep the repository **Private**).
2. In your repository on GitHub, go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions** (uses `.github/workflows/pages.yml`).
4. Under **GitHub Pages visibility**, select **Public** so anyone with the Pages URL can read the guides while the source repository remains private.
   > **Note:** Publishing a *public* GitHub Pages site from a *private* repository requires GitHub Pro, Team, or Enterprise. On GitHub Free, a private repository can only publish Pages if you upgrade or deploy the static files to a separate public Pages repository.

# OpenLifeAtlas — AGY Starter Package

**Tagline:** An open workflow from genome portals to curated evidence.  
**Access:** No paywall. Free to use. CC-BY-4.0 (data) / MIT (code).  
**Support:** Consider supporting GetGenome — https://kamounlab.dreamhosters.com/nlr-patents/support.html

## Folder Structure

```
openlifeatlas/
├── README.md
├── registry.txt
├── tree.json
├── docs/
│   └── design-concept.md
├── manifests/
│   ├── open-oomycetes.manifest.json
│   └── open-plant-nlr.manifest.json
└── assets/
    ├── hero-phylogenetic-tree.png
    ├── icons/
    │   ├── open-plants.png
    │   ├── open-fungi.png
    │   ├── open-oomycetes.png
    │   ├── open-animals.png
    │   └── open-plant-nlr.png
    └── social/
        ├── openlifeatlas-social-square.png   (1:1 — "An open workflow from genome portals to curated evidence")
        ├── openlifeatlas-social-banner.png   (16:9 — og:image / Twitter card)
        └── copy.md
```

## Feeding to `agy` (Google Antigravity)

1. Unzip `openlifeatlas-agy-package.zip`.
2. Open the `openlifeatlas/` folder in `agy` (or point your workspace there).
3. Prompt `agy` to build or deploy the static site, wire up GitHub Actions to poll `registry.txt` nightly, and use the assets in `assets/` for the hero, portal cards, and `og:image` meta tag.

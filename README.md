# OpenLifeAtlas

**Every biology project starts with a genome.**  
**From genome portals to curated biology.**

This repository hosts the Tier 0 root gateway for **OpenLifeAtlas** (`https://openlifeatlas.github.io/`), an open-science initiative of **[GetGenome](https://getgenome.net/)** (Registered Charity in England & Wales No. 1201069), linking independent clade-level genome portals (Tier 1) and specialized living-evidence domain portals (Tier 2) across **all life — Eukaryota, Bacteria, Archaea, and Viruses** — through flat `manifest.json` feeds and a versioned `tree.json` backbone.

## Founding Tier 1 Portals

- **OpenPlants** — https://openlifeatlas.github.io/openplants/
- **OpenFungi** — https://openlifeatlas.github.io/openfungi/
- **OpenOomycetes** — https://openlifeatlas.github.io/openoomycetes/
- **OpenMammals** — https://openlifeatlas.github.io/openmammals/
- **OpenBacteria** — https://openlifeatlas.github.io/openbacteria/

## Structure

- `site/` — Zero-dependency static gateway deployed to GitHub Pages (`index.html`, `registry.txt`, `registry.json`, `data/tree.json`, `data/manifests/`, `assets/`, `assets/ola/`, `css/`, `js/`)
- `OpenLifeAtlas logos and brand/OpenLifeAtlas-brand-kit/` — Official **Living Globe** logo, favicon, app icon, social preview, and brand guide
- `tree.json` — Curated multi-domain display topology v1.1 (9 Eukaryota supergroups plus Bacteria, Archaea, and Viruses) aligned with Wikipedia/Wikidata consensus
- `schemas/openlifeatlas-manifest.schema.json` — Draft 2020-12 manifest JSON Schema
- `scripts/validate.py` — Validator for `tree.json`, schema, and manifests
- `openlifeatlas agy package/` — Starter assets, design concept, and social media materials

## Licensing & Support

- Data & manifests: **CC-BY-4.0**
- Code: **MIT**
- Support GetGenome (parent charity): [getgenome.net](https://getgenome.net/) · [Support page](https://kamounlab.dreamhosters.com/nlr-patents/support.html)

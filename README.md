# OpenLifeAtlas

**Every biology project starts with genome.**  
**From genome portals to curated biology.**

This repository hosts the Tier 0 root gateway for **OpenLifeAtlas** (`https://openlifeatlas.github.io/`), an open-science initiative of **[GetGenome](https://getgenome.net/)** (Registered Charity in England & Wales No. 1201069), linking independent clade-level genome portals (Tier 1) and specialized living-evidence domain portals (Tier 2) across **all life — Eukaryota, Bacteria, Archaea, and Viruses** — through flat `manifest.json` feeds and a versioned `tree.json` backbone.

## Founding Tier 1 Portals

- **OpenPlants** — https://openlifeatlas.github.io/openplants/
- **OpenFungi** — https://openlifeatlas.github.io/openfungi/
- **OpenOomycetes** — https://openlifeatlas.github.io/openoomycetes/
- **OpenMammals** — https://openlifeatlas.github.io/openmammals/

## Structure

- `site/` — Zero-dependency static gateway deployed to GitHub Pages (`index.html`, `registry.txt`, `registry.json`, `data/tree.json`, `data/manifests/`, `assets/`, `assets/brand/`, `css/`, `js/`)
- `OpenLifeAtlas logos and brand/` — Selected Concept A (*Atlas Ribbon Globe*) vector logos, reversed/monochrome variants, favicons, social banners, tokens, and 6-page Brand Book PDF
- `tree.json` — Curated 9-supergroup Eukaryota display topology v1.0 aligned with Wikipedia/Wikidata consensus (expanding to Bacteria, Archaea, and Viruses slots)
- `schemas/openlifeatlas-manifest.schema.json` — Draft 2020-12 manifest JSON Schema
- `scripts/validate.py` — Validator for `tree.json`, schema, and manifests
- `openlifeatlas agy package/` — Starter assets, design concept, and social media materials

## Licensing & Support

- Data & manifests: **CC-BY-4.0**
- Code: **MIT**
- Support GetGenome (parent charity): [getgenome.net](https://getgenome.net/) · [Support page](https://kamounlab.dreamhosters.com/nlr-patents/support.html)

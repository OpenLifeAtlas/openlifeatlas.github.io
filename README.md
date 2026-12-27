# OpenLifeAtlas

**From genome portals to curated biology.**

This repository hosts the Tier 0 root gateway for **OpenLifeAtlas** (`https://openlifeatlas.github.io/`), linking independent clade-level genome portals (Tier 1) and specialized living-evidence domain portals (Tier 2) through flat `manifest.json` feeds and a curated eukaryotic `tree.json` backbone.

## Founding Tier 1 Portals

- **OpenPlants** — https://openlifeatlas.github.io/openplants/
- **OpenFungi** — https://openlifeatlas.github.io/openfungi/
- **OpenOomycetes** — https://openlifeatlas.github.io/openoomycetes/
- **OpenMammals** — https://openlifeatlas.github.io/openmammals/

## Structure

- `site/` — Zero-dependency static gateway deployed to GitHub Pages (`index.html`, `registry.txt`, `registry.json`, `data/tree.json`, `data/manifests/`, `assets/`, `css/`, `js/`)
- `tree.json` — Curated 9-supergroup Eukaryota display topology aligned with Wikipedia/Wikidata consensus
- `schemas/openlifeatlas-manifest.schema.json` — Draft 2020-12 manifest JSON Schema
- `scripts/validate.py` — Validator for `tree.json`, schema, and manifests
- `openlifeatlas agy package/` — Starter assets, design concept, and social media materials

## Licensing & Support

- Data & manifests: **CC-BY-4.0**
- Code: **MIT**
- Support open genomics: [GetGenome](https://kamounlab.dreamhosters.com/nlr-patents/support.html)

# OpenLifeAtlas — Static Gateway Site

A zero-dependency, single-folder static site presenting **OpenLifeAtlas**: the three-tier federated gateway linking taxon-level genome portals (**OpenPlants**, **OpenFungi**, **OpenOomycetes**, **OpenMammals**) to specialized living-evidence domain portals (**OpenPlantNLR** and future community modules).

All other portals remain completely separate repositories and deployments. **OpenLifeAtlas** hosts no raw sequence databases; it reads each portal's public `manifest.json` and links straight out.

## Folder Structure

```
site/
├── index.html                  # Main Natural History Folio gateway
├── registry.txt                # One public manifest.json URL per line
├── registry.json               # Declarative portal & module registry (external hosts supported)
├── data/
│   ├── tree.json               # 9-supergroup Eukaryota display topology (Wikipedia/Wikidata consensus)
│   └── manifests/              # Verified snapshot fallbacks (2026-12-27) for offline / CORS-free use
├── assets/
│   ├── ola/                    # Official Living Globe logos, favicons, manifest & Open Graph preview
│   └── *.png                   # Scientific line-art plates
├── css/
│   ├── tokens.css              # Design tokens (Living Globe palette: #211F47, #4D2B83, #713477, #B04664, #DC7847)
│   ├── base.css                # Accessibility, resets, focus rings, reduced motion
│   └── folio.css               # Responsive editorial layout & interactive components
└── js/
    ├── fallback-data.js        # Embedded snapshot bundle so file:// works with zero server
    └── app.js                  # Live manifest polling, 3-tier explorer, 9-supergroup tree, search router, portal sandbox
```

## Run Locally

You can open `index.html` directly in a browser, or serve locally to test live `fetch()` calls:

```bash
cd site
python3 -m http.server 8080
```

## Adding a New Portal (Including Externally Hosted Portals)

Portals do **not** need to be hosted under the `OpenLifeAtlas` GitHub organization.

1. Publish a `manifest.json` anywhere over HTTPS (GitHub Pages, institutional host, GitLab Pages, Cloudflare, DreamHost, etc.) with CORS allowed (`Access-Control-Allow-Origin: *`) and required schema fields (`schema_version`, `atlas_id`, `title`, `taxonomy.supergroup`, `taxonomy.clade_name`, `identifiers_supported`).
2. Append its URL to `registry.txt` (one line).
3. Add an entry to `registry.json` with `id`, `name`, `tier` (`1`, `1.5`, or `2`), `supergroup`, `clade_name`, `manifest_url`, `external_url`, and optional `icon` and `snapshot_path`.
4. Reload — the portal card, clade counters, federated search router, and 9-supergroup tree slot update automatically with zero HTML/CSS/JS edits.

If you update `registry.json`, `data/tree.json`, or any snapshot in `data/manifests/`, you can refresh `js/fallback-data.js` if you want `file://` offline previews to stay in sync.

## Deploy to GitHub Pages

Upload or commit the contents of `site/` to a GitHub repository (or a `docs/` folder / Pages branch) and enable GitHub Pages. No build step, Node.js, or bundler is required.

## Licensing & Support

- Data & manifests: **CC-BY-4.0**
- Code: **MIT**
- Support GetGenome (parent charity): [getgenome.net](https://getgenome.net/) · [Support page](https://kamounlab.dreamhosters.com/nlr-patents/support.html)

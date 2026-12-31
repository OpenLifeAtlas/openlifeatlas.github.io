# OpenLifeAtlas · Living Globe

**Every biology project starts with a genome.**

OpenLifeAtlas is an initiative of GetGenome. The Living Globe combines the two figures from GetGenome with the curved equator of a globe. Keep the symbol free of lettering.

Open **OpenLifeAtlas-brand-guide.pdf** for a one-page visual guide.

## Choose a file

| Use | File |
| --- | --- |
| Logo with motto for slides and web pages | `logos/svg/OLA-with-motto.svg` |
| Main website header | `web/ola/logo.svg` |
| Header on a dark background | `web/ola/logo-white.svg` |
| Header with an existing HTML wordmark | `web/ola/mark.svg` |
| GetGenome credit, compact | `web/ola/logo-GetGenome.svg` |
| Full footer with tagline and charity number | `web/ola/footer.svg` |
| Symbol for artwork and large prints | `logos/svg/OLA-living-globe.svg` |
| Standalone lettering | `logos/svg/OLA-wordmark.svg` |
| Narrow format | `logos/svg/OLA-stacked.svg` |
| Presentations and documents | `logos/png/OLA-horizontal.png` |
| Profile picture with room for a circular crop | `social/OLA-avatar-1024.png` |
| Social link preview | `social/OLA-link-preview-1200x630.png` |

## Update the website

Use `web/ola/logo-with-motto.svg` where the motto will be legible. The main header, compact credit, favicons and avatars are available without the motto for smaller screens.

1. To keep the current typography, replace just the old standalone symbol with `web/ola/mark.svg`. If the symbol and lettering form a single image, use `web/ola/logo.svg` instead. Preserve the existing image links and set the displayed height to auto.
2. Keep the existing paths by copying the matching assets under the current filenames. If you prefer new paths, copy the entire `web/ola` directory into the site's public assets folder. The examples in **web/README.md** use this second option.
3. Choose one GetGenome credit. Use the full footer when all its text is legible. On a phone, set “An initiative of GetGenome” as live text below the main logo if the compact artwork would be too small.
4. Update the favicon, touch icon, social preview and any cached copies of the old symbol. Check a mobile page, a desktop page and a browser tab before publishing.

## Artwork and typography

- **logos/svg** contains editable vector shapes with the lettering converted to outlines. These files render without installing fonts. The colour master is the selected Living Globe SVG.
- **logos/png** contains transparent exports. The white versions are for dark backgrounds. The black and white variants separate the equator with a fine gap to keep it visible in one colour.
- **logos/pdf** contains scalable colour and black artwork in RGB. Ask the printer which colour profile to use for a CMYK conversion.
- **source** contains SVGs with editable lettering. The wordmarks were typeset to match the supplied screenshot using Inter Bold and Regular. Install the two fonts in **source/Inter** before editing. Their SIL Open Font License is included. The full footer pairs the OpenLifeAtlas motto with GetGenome’s “Genomics for all”.
- **web/ola/colours.css** defines the palette. Use navy or plum for text on white. Keep the gradients in the colour master.

For a light background, use the colour logo at its original proportions. For a dark background, use the white version. The square avatar exports include a white background and padding for circular crops.

# Website assets

The examples assume this folder's `ola` directory is published at `/assets/ola/`. Adapt the path if the site is served under a project subdirectory. All files in `ola` are self-contained apart from the manifest, which uses relative paths to its two icons.

## Logo with motto

Use the full version on wide layouts. Where space is tight, use the regular header with the motto as live text below it.

```html
<img src="/assets/ola/logo-with-motto.svg" width="924" height="224"
     style="max-width:100%;height:auto"
     alt="OpenLifeAtlas. Every biology project starts with a genome.">
```

## Header

Use the complete logo when the site name is part of the image.

```html
<img src="/assets/ola/logo.svg" width="255" height="48"
     style="max-width:100%;height:auto" alt="OpenLifeAtlas">
```

If the site already displays the name as text alongside the symbol, keep the name and replace only the symbol.

```html
<img src="/assets/ola/mark.svg" width="48" height="48" alt="">
```

For a dark header use `logo-white.svg` or `mark-white.svg` respectively.

## Footer

```html
<picture>
  <source media="(min-width: 1150px)" srcset="/assets/ola/footer.svg">
  <img src="/assets/ola/logo-GetGenome.svg"
       style="display:block;max-width:100%;height:auto"
       alt="OpenLifeAtlas, an initiative of GetGenome">
</picture>
```

Keep any existing charity registration details and links available as text on the page. The compact logo omits the registration number and both taglines.

## Browser and social preview

Replace existing icon links in the document head. If a manifest is already in use, copy the new icon entries into it and preserve the site's app settings. Otherwise the supplied manifest is optional. The Open Graph image URL below assumes the public OpenLifeAtlas homepage.

```html
<link rel="icon" href="/assets/ola/favicon.ico" sizes="16x16 32x32 48x48">
<link rel="icon" href="/assets/ola/favicon.svg" type="image/svg+xml" sizes="any">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/ola/apple-touch-icon.png">
<link rel="manifest" href="/assets/ola/site.webmanifest">
<meta property="og:image" content="https://openlifeatlas.github.io/assets/ola/open-graph.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="OpenLifeAtlas. Every biology project starts with a genome. An initiative of GetGenome.">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://openlifeatlas.github.io/assets/ola/open-graph.png">
```

The 16, 32 and 48 px PNG icons are also available individually. A white circular background keeps the coloured symbol visible in dark browser tabs. The 180, 192 and 512 px app icons have opaque square backgrounds.

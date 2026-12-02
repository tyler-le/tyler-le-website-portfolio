# Project imagery

`clarity-networth-demo.png` is a sanitized product capture copied from the Clarity project's `docs/product-assets/app-store/01-net-worth.png`. That project's asset README identifies these as actual app captures using demonstration data. Display it with a demo-data label; its values are not Tyler's personal finances.

`clarity-icon.svg` is the Clarity project's existing `public/icon.svg`.

Source project: `/Users/tylerle/Desktop/clarity-networth-plaid-v2`, repository `https://github.com/tyler-le/clarity-networth`.

Company identification assets:

- `google-logo.png`: Google-hosted wordmark, https://www.google.com/images/branding/googlelogo/2x/googlelogo_color_272x92dp.png
- `coursera-logo-white.svg`: original white artwork from Coursera's official brand-guide logo ZIP, https://www.coursera.org/about/brand-guide
- `ucsd-logo-white.svg`: original white artwork from UC San Diego's official logo kit, https://brand.ucsd.edu/using-the-brand/downloads/index.html
- `amazon-logo.png`: original company artwork from its press-center logo library, https://press.aboutamazon.com/logos?p=4
- `general-atomics-logo.svg`: official website asset, https://www.ga.com/images/general-atomics-logo.svg

The Amazon stop includes Tyler’s earlier Alexa internship. General Atomics and Cardea Bio have individual stops.

`clarity-cash-flow-demo.png` and `clarity-investments-demo.png` are corresponding sanitized app-store captures from the same Clarity source project. They also display demonstration data.

The Amazon transparent source is rendered with a light CSS silhouette for contrast on the dark page.

## Earlier city building studies

The six WebP building sprites in `images/city/` were generated as a transparent atlas with the built-in ImageGen tool, then cropped and optimized for the map. The buildings are fictional architectural models. Road geometry, rooftop signs, and the moving car are rendered separately.

### ImageGen prompt

```text
Use case: stylized-concept. Asset type: ONE transparent game sprite atlas for a playable sunny Californian tech district. Six isolated architecture models in a precisely spaced 3-column by 2-row grid, square overall layout, each object centered in its cell with fully transparent margins on every side and no contact between cells. Same orthographic axonometric camera on all six: view from front-right, roof top visible, projected horizontal ground axes slope gently at about 30 degrees, left end of visible long front facade sits HIGHER on screen than its right end. Top row left: white and beige six-story glass tech office with multicolored narrow roof ventilation details; top center: tall denim-blue glass classroom high-rise with stepped penthouse; top right: broad orange and sandstone warehouse office with rooftop solar strips. Bottom row left: low university modern concrete library with a glazed atrium, glazed sidewalls and cantilevered upper stack; bottom center: a tight little trio of tan, burnt sienna, and blue small three-story startup workrooms in one consolidated vignette; bottom right: moss-green five-story glass financial studio with small cream annex. Photoreal CGI architectural model photography, macro detail and plausible scale, sunlight from upper left, material realism: tinted windows that reflect soft sky, roof hatches, ventilation, pane mullions, slightly warm limestone and cast concrete, soft ambient shading. Professional architectural miniature, subtle and tactile. Each sits directly on a thin low cream sidewalk footprint. Clear building shapes, minimal details beyond materials. No ground plate, no roads, no text, no signs, no letters, no logos, no people, no trees, no cast shadows extending away from objects. The background must be genuinely transparent. Leave completely empty gutters between all six sprites.
```

## Low-poly campus island

The coastal island, cab-over van and surfboard, freestanding TYLER LE lettering, harbor lights, furniture, and seven open-air work installations are original procedurally modeled geometry. Materials, enamel signs, road pavers, shore, wind and vehicle responses are created locally. The fallback map in `images/city/campus-island.webp` is an orthographic capture of that world. The rendering engine is distributed with its [Three.js license](../vendor/three.LICENSE).

The oblique driving camera and compact place labels took inspiration from Bruno Simon’s portfolio. The public camera and map interface show the reference behavior. [Portfolio](https://bruno-simon.com/) · [Camera](https://github.com/brunosimon/folio-2025/blob/main/sources/Game/View.js) · [Map labels](https://github.com/brunosimon/folio-2025/blob/main/sources/style/map.styl).

The robot, course-player illustration, television, and surfboard spot are original game props. The driving controls follow the vehicle-relative keyboard steering and ground-targeted touch input in Bruno Simon’s [player implementation](https://github.com/brunosimon/folio-2025/blob/main/sources/Game/Player.js).

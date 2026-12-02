# Tyler Le — Portfolio

[Visit tylerle.dev](https://www.tylerle.dev/)

Drive a seafoam surf van around a full-screen California coastal island. Heavy freestanding **TYLER LE** letters mark the starting plaza and slide when the van pushes them. Amber signs suggest the newest-first route. Drive through the exhibits, take a sandy shortcut, or head out over the water. Crossing the open-water edge brings the van around to the opposite side.

Each stop illustrates a part of Tyler’s work. Google has a waving robot with a live status display, Coursera a laptop playing a geometry lesson, Amazon a retro television playing an original surfboard ad, UC San Diego outdoor study steps, General Atomics a glider, Cardea Bio a sample-handling arm, and Clarity Networth a moving abacus. The Amazon note includes the earlier internship.

**Up/W** drives forward and **Down/S** reverses. **Left/A** and **Right/D** turn the van’s own wheels at every camera angle. **B** or **left Ctrl** brakes and **Space** hops. Drag with a mouse to orbit. On the driving view, hold one finger where you want to go, tap the van to hop, or use two fingers to orbit and pinch to zoom. The directional pad is also available. At a stop, press **E** or tap **Inspect** to read. **Route** offers optional guided travel and holds the project, contact, and resume links.

The game runs from static files with a local Three.js renderer. **Full map** opens an atlas of the same island. Reduced-motion mode opens the overview, pauses decorative animation, and travels directly to selected stops. Without WebGL the baked map still supports driving. Without JavaScript the itinerary links open the role notes.

## Run locally

No build step is required.

```sh
python3 -m http.server 4317 --bind 127.0.0.1
```

Open [localhost:4317](http://127.0.0.1:4317/).

## Verify

With the local server running, use Node 20+ and Playwright with Chromium and WebKit installed.

```sh
node tests/verify-driving.mjs
node tests/verify-gallery.cjs
```

The checks cover phone and desktop layouts, keyboard and touch steering, motion preferences, landmark summaries, and keyboard operation of the Clarity previews. Set `PLAYWRIGHT_MODULE` to use an existing Playwright installation and `PORTFOLIO_SCREENSHOTS` to capture the checked layouts.

## Deployment

GitHub Pages publishes the root of `main` to [www.tylerle.dev](https://www.tylerle.dev/). Pushing to `main` triggers deployment. `CNAME` preserves the custom domain.

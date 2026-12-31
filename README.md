# Tyler Le — Portfolio

[tylerle.dev](https://www.tylerle.dev/) is a static software engineering portfolio. Tyler’s Golden Gate Bridge photo inspired the illustrated sunset and night scenes. The opening scene features a sculpted portrait.

The experience list uses native disclosures. Clarity Networth includes three app captures with demo data. Without JavaScript each preview link opens the full screenshot. Reduced motion disables parallax, transitions and star animation.

## Run locally

No build step is required.

```sh
python3 -m http.server 4387 --bind 127.0.0.1
```

Open [the local preview](http://127.0.0.1:4387/).

## Verify

With the preview running, use Node 20+ and Playwright with Chromium and WebKit installed.

```sh
node tests/verify-portfolio.cjs
```

Set `PLAYWRIGHT_MODULE` to the path of an existing Playwright installation or `PORTFOLIO_URL` to another preview URL. The tests cover desktop and touch layouts, résumé access, disclosures, project previews, navigation, reduced motion and the script-free fallback.

## Update content

Edit the career entries in `index.html`. Both résumé links use `files/Tyler_Le_Resume.pdf`. The [image notes](images/SOURCES.md) record artwork prompts and screenshot origins.

## Deployment

GitHub Pages publishes the root of `main`. Pushing to `main` triggers deployment. `CNAME` preserves the custom domain.

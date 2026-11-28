# Untracked

**Find the deepest snow. Know where to sleep.**

A phone app for chasing powder on a road trip, whether you sleep in a van, an RV, a truck camper or a car. It ranks every stop by incoming snow and keeps the legal places to sleep, water, showers and dumps for each resort in one place. Install it to your home screen and it works offline.

**Live app:** https://kieferhowland-design.github.io/powder-van/

(The address and repo keep their original `powder-van` name, so existing home-screen installs keep working.)

## What it does

| Tab | |
|---|---|
| **Powder** | 7-day snowfall forecasts at mid-mountain for every place in the trip, ranked by the next 3 days. Shows a "best bet" with where to sleep and the daily powder report. |
| **Route** | One swipeable card per stop: the sleep spot and its legal status, amenities, other free and cheap spots, warnings, and that stop's forecast. |
| **Plan** | Add, reorder and remove stops. Search about 120 North American ski areas or any town. Watch places as forecast-only. Edit a stop by hand, or **Research with Claude** to fill it in from the web. Share the trip. |
| **Prep** | An editable booking checklist, plus border, park and water tips that show up when your route needs them. |

- **Several trips**, switched from the trip name in the header.
- **Share links:** the whole trip is compressed into the link itself, so nothing is uploaded and no account is needed. The person who opens it gets their own copy, without your checklist ticks.
- **Offline:** the app, your trips and the last forecast are stored on the phone.
- **Units:** inches and °F, or cm and °C.

## Project layout

```
src/
  App.tsx              tabs, routing (#powder, #route, #stop-<id>, #plan, #prep, #import=...), sheets
  components/          one file per screen or sheet
  lib/
    forecast.ts        Open-Meteo fetch, parsing, ranking, unit formatting
    store.ts           trips, persisted to localStorage, plus v1 migration
    share.ts           share-link encode/decode (deflate + base64url)
    validate.ts        cleans anything from a link, file or the research service
    research.ts        client for the research worker
    geocode.ts         place search for spots not in the resort list
  data/
    seedTrip.ts        the original 9-resort route
    resorts.ts         ski area catalog (coordinates, mid-mountain elevation)
  __tests__/           unit tests (Vitest)
public/
  intel.json           daily powder report, rewritten each morning by a scheduled Claude task
  icons/
research-worker/       Cloudflare Worker that runs "Research with Claude"
.github/workflows/     test, build and deploy on every push to main
```

Built with Preact, TypeScript and Vite. `vite-plugin-pwa` generates the service worker. Forecasts come from [Open-Meteo](https://open-meteo.com) (free, no key).

## Develop

```bash
npm install
npm run dev        # http://localhost:5173/powder-van/
npm test           # unit tests
npm run build      # type-check and production build into dist/
```

Pushing to `main` runs the tests, builds, and deploys to GitHub Pages. Settings → Pages → Source must be **GitHub Actions**.

## Research with Claude (optional)

The Research button calls a small Cloudflare Worker that holds the Claude API key, so the key never ships in the app. The worker uses Claude Opus 5.5 with web search and structured output, and Anthropic's automatic fallback model if a request is declined. It caches each resort's answer for 14 days and limits each phone to 5 lookups a minute. Each lookup costs roughly $0.10–0.40 in API usage.

One-time setup:

1. Create an API key at https://console.anthropic.com and **set a monthly spend limit** under Billing.
2. Create a free Cloudflare account, then:
   ```bash
   cd research-worker
   npm install
   npx wrangler login
   npx wrangler secret put ANTHROPIC_API_KEY
   npx wrangler deploy      # prints https://powder-van-research.<you>.workers.dev
   ```
3. In the GitHub repo: Settings → Secrets and variables → Actions → **Variables** → add `RESEARCH_URL` with the worker address. Re-run the "Test and deploy" workflow. The Research button then appears in the app.

To have GitHub deploy the worker as well, add a `CLOUDFLARE_API_TOKEN` secret and a `CLOUDFLARE_ACCOUNT_ID` variable. If you host the app somewhere else, add that origin to `ALLOWED_ORIGINS` in `research-worker/wrangler.toml`.

## Daily powder report

A scheduled Claude Code task searches Reddit, OpenSnow, Powderchasers, OnTheSnow and others each morning. It overwrites `public/intel.json` and pushes it, which redeploys the app. Format:

```json
{
  "updated": "ISO time",
  "headline": "One sentence",
  "picks": [{ "place": "", "region": "", "why": "", "source": "", "url": "https://..." }],
  "note": "Optional line about the route"
}
```

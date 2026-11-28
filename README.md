# Powder Van

An installable phone app (PWA) for the 9-resort winter van route: Jackson Hole → Big Sky → BC → Banff → Panorama.

- **Powder**: live 7-day snowfall forecasts (Open-Meteo, free, no API key) at mid-mountain for every stop, ranked by snow in the next 3 days. The top pick is your "best bet", alongside where to sleep. Bars share one scale, so you can compare resorts at a glance.
- **Route**: one swipeable card per stop with the cheapest legal place to sleep, power, water, showers, dump and gym, free and cheap spots, and that stop's forecast.
- **Prep**: border, park pass and tire rules, free water tips, and a booking checklist that saves on your phone.
- **Offline**: after the first load, the app and the last forecast are cached, so it still opens with no signal in the backcountry.
- **Units**: tap IN · °F / CM · °C in the header.

## Files

| File | What it is |
|---|---|
| `index.html` | App page with the manifest and icons |
| `data.js` | Route data: stops, coordinates, sleep spots, checklist. Edit this to change the trip |
| `app.js` | All app logic: forecast fetch, ranking, tabs, swipe cards |
| `styles.css` | Look and feel (light and dark) |
| `sw.js` | Service worker for offline use. Bump `VERSION` when you change files |
| `manifest.webmanifest`, `icons/` | Home-screen install |
| `build-preview.sh` | Builds `dist/preview.html`, a single-file copy for a claude.ai artifact (no live forecast there) |

## Run it locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Put it on your phone

A PWA needs an `https://` address. The easiest free option is GitHub Pages: push this folder to a repo, open Settings → Pages, and serve from the `main` branch root. Then open the address on your phone:

- **iPhone (Safari)**: Share → Add to Home Screen
- **Android (Chrome)**: menu → Install app

## Adding a stop

Add an entry to `STOPS` in `data.js` with `lat`, `lon` and a mid-mountain `elev` in meters. The forecast and ranking pick it up automatically.

## Forecast-only spots

`WATCH` in `data.js` lists places that get ranked on the Powder tab without being trip stops (Steamboat for now). Add one with `id`, `name`, `region`, `lat`, `lon` and `elev`.

## Daily powder report (`intel.json`)

A scheduled Claude task searches Reddit, OpenSnow, Powderchasers, OnTheSnow and similar sites each morning. It rewrites `intel.json` and pushes it, and the app shows it as the **Daily powder report** card. Format:

```json
{
  "updated": "ISO time",
  "headline": "One sentence",
  "picks": [{ "place": "", "region": "", "why": "", "source": "", "url": "https://..." }],
  "note": "Optional line about your route stops"
}
```

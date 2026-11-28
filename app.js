(() => {
"use strict";
const S = window.STOPS, CHECK = window.CHECKLIST, W = window.WATCH || [], ALL = S.concat(W);
const isWatch = s => W.includes(s);
const API = "https://api.open-meteo.com/v1/forecast";
const KEY = { fc: "pv.forecast", unit: "pv.unit", slide: "pv.slide", checks: "pv.checks" };
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const ic = n => `<svg aria-hidden="true"><use href="#${n}"/></svg>`;
const mapUrl = q => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q);
const TG = { ok: "Allowed", rep: "Reported", no: "Don't", pay: "Paid", mem: "Membership" };
const ST = { yes: ["yes", "i-yes", "Sleep at resort: yes"], no: ["no", "i-no", "Sleep at resort: no"], call: ["call", "i-call", "Sleep at resort: call"] };

let unit = store.get(KEY.unit, "in");
let fc = store.get(KEY.fc, null);          // {fetchedAt, days:[...], byId:{id:{snow:[cm], tmax:[], tmin:[], wind:[]}}}
let fcState = fc ? "cached" : "none";      // none | loading | live | cached | failed

/* ---------- units ---------- */
const snowTxt = cm => unit === "in" ? fmt(cm / 2.54) : fmt(cm);
const fmt = v => v >= 10 ? Math.round(v) : (Math.round(v * 10) / 10).toString().replace(/\.0$/, "");
const U = () => unit === "in" ? "in" : "cm";
const tempTxt = c => Math.round(unit === "in" ? c * 9 / 5 + 32 : c) + "°";
const windTxt = k => Math.round(unit === "in" ? k / 1.609 : k) + (unit === "in" ? " mph" : " km/h");

/* ---------- forecast ---------- */
async function loadForecast() {
  fcState = "loading"; renderPowder();
  const q = new URLSearchParams({
    latitude: ALL.map(s => s.lat).join(","), longitude: ALL.map(s => s.lon).join(","), elevation: ALL.map(s => s.elev).join(","),
    daily: "snowfall_sum,temperature_2m_max,temperature_2m_min,wind_speed_10m_max",
    past_days: "2", forecast_days: "7", timezone: "auto"
  });
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
    const r = await fetch(API + "?" + q, { signal: ctl.signal }); clearTimeout(t);
    if (!r.ok) throw new Error("HTTP " + r.status);
    let j = await r.json(); if (!Array.isArray(j)) j = [j];
    const byId = {};
    ALL.forEach((s, i) => { const d = j[i].daily; byId[s.id] = { snow: d.snowfall_sum.map(v => v || 0), tmax: d.temperature_2m_max, tmin: d.temperature_2m_min, wind: d.wind_speed_10m_max }; });
    fc = { fetchedAt: Date.now(), days: j[0].daily.time, byId };
    store.set(KEY.fc, fc); fcState = "live";
  } catch (e) { fcState = fc ? "cached" : "failed"; }
  renderPowder(); renderStopSnow();
}
const TODAY = 2; // past_days=2, so index 2 is today
function stats(id) {
  const f = fc && fc.byId[id]; if (!f) return null;
  const sum = (a, b) => f.snow.slice(a, b).reduce((x, y) => x + y, 0);
  return { past: sum(0, TODAY), next3: sum(TODAY, TODAY + 3), week: sum(TODAY, TODAY + 7),
    lo: Math.min(...f.tmin.slice(TODAY, TODAY + 3)), hi: Math.max(...f.tmax.slice(TODAY, TODAY + 3)), wind: Math.max(...f.wind.slice(TODAY, TODAY + 3)) };
}
const flag = cm => cm >= 15 ? ["storm", "Storm coming"] : cm >= 5 ? ["refresh", "Refresh"] : ["dry", "Dry spell"];
const maxBar = () => fc ? Math.max(5, ...ALL.filter(s => fc.byId[s.id]).map(s => Math.max(...fc.byId[s.id].snow))) : 5;
function dayLabel(iso, i) {
  if (i === TODAY) return "Today";
  return new Date(iso + "T12:00:00").toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2);
}
function bars(id, max) {
  const f = fc.byId[id];
  return `<div class="bars" style="--n:${f.snow.length}" role="img" aria-label="Daily snowfall, last 2 days and next 7">${f.snow.map((cm, i) => {
    const h = Math.max(2, Math.round(cm / max * 100));
    const cls = i < TODAY ? "past" : i === TODAY ? "today" : "";
    return `<div class="bar ${cls}"><span class="v">${cm >= (unit === "in" ? 1.27 : 1) ? snowTxt(cm) : ""}</span><span class="c"><i style="height:${h}%"></i></span><span class="d">${dayLabel(fc.days[i], i)}</span></div>`;
  }).join("")}</div>`;
}
function ago(t) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 1) return "just now"; if (m < 60) return m + " min ago";
  const h = Math.round(m / 60); if (h < 48) return h + " hr ago"; return Math.round(h / 24) + " days ago";
}

/* ---------- powder view ---------- */
function renderPowder() {
  const el = document.getElementById("powder-body");
  const refresh = `<button id="reload">${ic("i-reload")}Refresh</button>`;
  let status;
  if (fcState === "loading") status = `<p class="status"><span>Loading forecast…</span></p>`;
  else if (fcState === "live") status = `<p class="status"><span>Open-Meteo forecast at mid-mountain · updated ${ago(fc.fetchedAt)}</span>${refresh}</p>`;
  else if (fcState === "cached") status = `<p class="status warn"><span>Offline. Showing the forecast saved ${ago(fc.fetchedAt)}.</span>${refresh}</p>`;
  else if (window.PV_PREVIEW) status = `<p class="status warn"><span>Live snow forecasts don't load inside this claude.ai preview. Open the installed app for live numbers, or check each resort's snow report.</span></p>`;
  else status = `<p class="status warn"><span>Couldn't reach the forecast service. Get a signal and tap Refresh, or check each resort's snow report.</span>${refresh}</p>`;

  if (!fc) {
    el.innerHTML = `<div class="wrap"><h2>Where's the powder?</h2>${status}
      <ul class="board">${ALL.map((s, i) => `<li><div class="top"${isWatch(s) ? "" : ` data-go="${s.id}"`}><span class="rk">${i + 1}</span><span><span class="nm">${esc(s.name)}</span><br><span class="rg">${esc(s.region)}</span></span><span></span></div>
      <a class="link" href="https://www.google.com/search?q=${encodeURIComponent(s.name + " snow report")}" target="_blank" rel="noopener">${ic("i-link")}Snow report</a></li>`).join("")}</ul><div id="intel"></div></div>`;
    renderIntel(); return;
  }
  const ranked = ALL.map(s => ({ s, x: stats(s.id) })).filter(r => r.x).sort((a, b) => b.x.next3 - a.x.next3 || b.x.week - a.x.week);
  const top = ranked.find(r => !isWatch(r.s)), max = maxBar();
  const beat = ranked[0] !== top ? ranked[0] : null;
  el.innerHTML = `<div class="wrap">
    <div class="best"><span class="lab">Best bet · next 3 days</span>
      <div class="row"><span class="name">${esc(top.s.name)}</span><span class="amt">${snowTxt(top.x.next3)}<small>${U()}</small></span></div>
      <p>Sleep at ${esc(top.s.sleep)} (${TG[top.s.tag].toLowerCase()}). ${snowTxt(top.x.week)} ${U()} over the week.${beat ? ` Off-route, ${esc(beat.s.name)} is getting more: ${snowTxt(beat.x.next3)} ${U()}.` : ""}</p>
      <button class="btn" data-go="${top.s.id}">${ic("i-r")}Open stop ${S.indexOf(top.s) + 1}</button></div>
    ${status}
    <div id="intel"></div>
    <ol class="board">${ranked.map(({ s, x }, i) => { const [fk, ft] = flag(x.next3); return `<li>
      <div class="top"${isWatch(s) ? "" : ` data-go="${s.id}" role="button" tabindex="0" aria-label="Open ${esc(s.name)}"`}><span class="rk">${i + 1}</span>
        <span><span class="nm">${esc(s.name)}</span><br><span class="rg">${esc(s.region)} · ${isWatch(s) ? "forecast only" : "stop " + (S.indexOf(s) + 1)}</span></span>
        <span class="tot">${snowTxt(x.next3)}<small>${U()}</small><span>next 3 days</span></span></div>
      ${bars(s.id, max)}
      <div class="meta"><span class="flag ${fk}">${ft}</span><span>Last 2 days <b>${snowTxt(x.past)} ${U()}</b></span><span>Week <b>${snowTxt(x.week)} ${U()}</b></span><span><b>${tempTxt(x.lo)} to ${tempTxt(x.hi)}</b></span><span>Wind <b>${windTxt(x.wind)}</b></span></div>
    </li>`; }).join("")}</ol>
    <p class="scale">Bars share one scale, so a taller bar means more snow anywhere on the list. Pale bars are the last 2 days. Model snowfall at mid-mountain (${unit === "in" ? "about 5,700–8,900 ft" : "about 1,750–2,700 m"}), not the resort's own report.</p>
  </div>`;
  renderIntel();
}

/* ---------- daily powder report (intel.json, written each morning by a scheduled search) ---------- */
let intel = store.get("pv.intel", null);
async function loadIntel() {
  try { const r = await fetch("intel.json?t=" + Date.now(), { cache: "no-store" }); if (r.ok) { intel = await r.json(); store.set("pv.intel", intel); } } catch (e) { }
  renderIntel();
}
const safeUrl = u => /^https:\/\//.test(u || "") ? u : "";
function renderIntel() {
  const el = document.getElementById("intel"); if (!el) return;
  if (!intel || !intel.picks || !intel.picks.length) { el.innerHTML = ""; return; }
  const when = new Date(intel.updated);
  el.innerHTML = `<section class="intel"><div class="ih"><h3>Daily powder report</h3><span>${esc(isNaN(when) ? "" : when.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" }))}</span></div>
    ${intel.headline ? `<p class="hl">${esc(intel.headline)}</p>` : ""}
    <ol>${intel.picks.map(p => `<li><b>${esc(p.place)}</b>${p.region ? ` <span class="rg">${esc(p.region)}</span>` : ""}<p>${esc(p.why)}</p>${safeUrl(p.url) ? `<a class="link" href="${esc(p.url)}" target="_blank" rel="noopener">${ic("i-link")}${esc(p.source || "Source")}</a>` : ""}</li>`).join("")}</ol>
    ${intel.note ? `<p class="small">${esc(intel.note)}</p>` : ""}</section>`;
}

/* ---------- route view ---------- */
function band(num, region, seed) {
  const p = (a, b) => { let d = "M0 150 "; for (let x = 0; x <= 400; x += 40) { const y = a + Math.sin((x + seed * 37) / b) * 22 + Math.cos((x * 1.7 + seed * 53) / b) * 14; d += `L${x} ${y.toFixed(1)} `; } return d + "L400 150Z"; };
  return `<div class="band"><svg viewBox="0 0 400 150" preserveAspectRatio="none" aria-hidden="true">
  <defs><linearGradient id="sky${seed}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f6fc4"/><stop offset="1" stop-color="#7fb4e6"/></linearGradient></defs>
  <rect width="400" height="150" fill="url(#sky${seed})"/>
  <path d="${p(60, 30)}" fill="#c8ddf2"/><path d="${p(88, 24)}" fill="#e9f2fb"/><path d="${p(118, 40)}" fill="#ffffff"/>
  <path d="M300 40 l28 40 h-56z" fill="#0f3e6e" opacity=".55"/><path d="M300 40 l9 13 h-18z" fill="#fff"/>
  </svg>${num ? `<span class="num">${num}</span>` : ""}<span class="region">${esc(region)}</span></div>`;
}
const cell = (icon, k, v, wide) => `<div class="cell${wide ? " wide" : ""}"><div class="k">${ic(icon)}${k}</div><div class="v">${esc(v)}</div></div>`;
function stopSlide(s, i) {
  const [c, icn, lab] = ST[s.st];
  return `<section class="slide" id="slide-${s.id}" aria-label="Stop ${i + 1}: ${esc(s.name)}"><div class="wrap">
  ${band(i + 1, s.region, i + 1)}
  <h2>${esc(s.name)}</h2>
  <div class="pill ${c}">${ic(icn)}<span>${lab}. ${esc(s.stx)}</span></div>
  <div class="sleep"><div class="lab">${ic("i-bed")}Cheapest legal pick<span class="tg ${s.tag}">${TG[s.tag]}</span></div><b>${esc(s.sleep)}</b><p>${esc(s.sub)}</p>
   <div class="acts"><a href="${mapUrl(s.q)}" target="_blank" rel="noopener">${ic("i-map")}Map</a>${s.phone ? `<a href="tel:${s.phone.replace(/\D/g, "")}">${ic("i-phone")}${esc(s.phone)}</a>` : ""}</div></div>
  <div class="snow-slot" data-snow="${s.id}"></div>
  <div class="grid">${cell("i-bolt", "Power", s.power)}${cell("i-drop", "Water", s.water)}${cell("i-shower", "Showers", s.shower)}${cell("i-gen", "Generator", s.gen)}${cell("i-dump", "Dump", s.dump)}${cell("i-gym", "Gym", s.gym)}</div>
  <h3>Free and cheap spots</h3><ul class="free">${s.free.map(f => `<li><div class="top"><b>${esc(f[1])}</b><span class="tag ${f[0]}">${TG[f[0]]}</span></div><p>${esc(f[2])}</p>${f[3] ? `<a href="${mapUrl(f[3])}" target="_blank" rel="noopener">${ic("i-map")}Map</a>` : ""}</li>`).join("")}</ul>
  <h3>Heads up</h3><ul class="notes">${s.notes.map(n => `<li>${ic("i-alert")}<span>${esc(n)}</span></li>`).join("")}</ul>
  </div></section>`;
}
function overviewSlide() {
  return `<section class="slide" id="slide-route" aria-label="Route overview"><div class="wrap">
  ${band(0, "Jackson → BC → Banff → Jackson", 0)}
  <h2>9 resorts, one van</h2>
  <p class="lede">Free nights: RED, Stoney Nakoda (Sunshine) and the Revelstoke rest area. Colter Bay is $5. Plan to pay at Sun Peaks, Lake Louise and Panorama. Swipe for each stop.</p>
  <div class="stops">${S.map((s, i) => `<button data-go="${s.id}"><span class="n">${i + 1}</span><span><span class="t">${esc(s.name)}</span><br><span class="s">${esc(s.sleep)}</span></span><span class="tag ${s.tag}">${TG[s.tag]}</span></button>`).join("")}</div>
  </div></section>`;
}
function renderStopSnow() {
  document.querySelectorAll("[data-snow]").forEach(slot => {
    const id = slot.dataset.snow, x = stats(id);
    if (!x) { slot.innerHTML = ""; return; }
    const [fk, ft] = flag(x.next3);
    slot.innerHTML = `<div class="snowcard"><div class="hd"><b>${snowTxt(x.next3)} ${U()} next 3 days</b><span class="flag ${fk}">${ft}</span></div>${bars(id, maxBar())}
      <div class="meta"><span>Last 2 days <b>${snowTxt(x.past)} ${U()}</b></span><span>Week <b>${snowTxt(x.week)} ${U()}</b></span><span><b>${tempTxt(x.lo)} to ${tempTxt(x.hi)}</b></span></div></div>`;
  });
}

/* ---------- prep view ---------- */
function renderPrep() {
  const saved = store.get(KEY.checks, {});
  const done = CHECK.filter((_, i) => saved[i]).length;
  document.getElementById("prep-body").innerHTML = `<div class="wrap">
  ${band(0, "Border, passes, tires", 11)}
  <h2>Before you go</h2>
  <div class="grid">
  ${cell("i-alert", "Border", "No firewood into Canada. Declare all food. Run the fridge low and restock in Rossland.", 1)}
  ${cell("i-link", "Banff park pass", "Discovery Pass $83.50 CAD adult · $167.50 family. Needed at Lake Louise and Sunshine.", 1)}
  ${cell("i-alert", "BC tires", "Winter tires or chains Oct 1–Apr 30, 3.5 mm tread minimum.", 1)}
  ${cell("i-map", "Road checks", "DriveBC · 511 Alberta · WYDOT for Teton Pass", 1)}
  </div>
  <h3>Booking checklist <span class="progress" id="prog">${done} of ${CHECK.length}</span></h3>
  <div class="check">${CHECK.map((t, i) => `<label for="ck${i}"><input type="checkbox" id="ck${i}" data-ck="${i}"${saved[i] ? " checked" : ""}><span>${esc(t)}</span></label>`).join("")}</div>
  <h3>Free water</h3>
  <div class="grid">
  ${cell("i-drop", "US truck stops", "Most Pilot / Flying J RV lanes have potable water and a dump (about $10). Some shut the water off in winter. Use the potable tap, not the dump rinse.", 1)}
  ${cell("i-drop", "Canadian gas stations", "Some Husky and Petro-Canada stations have a free tap by the air hose. Most are off or frozen in winter. Ask inside.", 1)}
  ${cell("i-alert", "Winter trick", "Ask the tourist info office. One vanlifer had staff call around until they found a Husky with a year-round tap.", 1)}
  ${cell("i-link", "Apps that map taps", "iOverlander, AllStays, Sanidumps.com and the Pilot app (RV amenities by station).", 1)}
  ${cell("i-drop", "Carry jugs", "Outdoor taps freeze. Two 5-gallon jugs let you fill indoors. Bring a short hose and an inline filter.", 1)}
  </div>
  <h3>About neighborhoods</h3>
  <p style="margin:0">Most stops on this route ban sleeping on residential streets: Jackson, Canmore, Revelstoke, and every road in Sun Peaks in winter. Plows tow anything left on the street. Rest areas, casinos, rec sites and the resort lots that allow it are the safer free bets.</p>
  <div class="install" id="install">To use it offline, add it to your home screen. On iPhone, tap Share, then Add to Home Screen. On Android, open the browser menu and tap Install app.</div>
  <p class="small">Prices and policies as posted on each site, Nov 2026. Resorts change winter rules, so confirm a week before each stop. Checkmarks save on this phone only. App version 3 · Nov 28.</p>
  </div>`;
  document.querySelectorAll("[data-ck]").forEach(c => c.addEventListener("change", () => {
    const s = store.get(KEY.checks, {}); s[c.dataset.ck] = c.checked; store.set(KEY.checks, s);
    document.getElementById("prog").textContent = `${CHECK.filter((_, i) => s[i]).length} of ${CHECK.length}`;
  }));
}

/* ---------- shell ---------- */
const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true">
<symbol id="i-bed" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 18V7M3 13h18v5M21 13a3 3 0 0 0-3-3h-7v3"/><circle cx="7" cy="10.5" r="1.8"/></symbol>
<symbol id="i-bolt" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M13 2 4 14h7l-1 8 9-12h-7z"/></symbol>
<symbol id="i-drop" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/></symbol>
<symbol id="i-shower" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 20V8a4 4 0 0 1 8 0M8 12h8a4 4 0 0 0-8 0M10 16v1M13 16v2M16 16v1M11.5 19.5v.5M14.5 19.5v.5"/></symbol>
<symbol id="i-gen" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="7" width="18" height="12" rx="2"/><path d="M7 7V5h10v2M12.5 10 10 14h4l-2.5 4"/></symbol>
<symbol id="i-dump" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 8h16M6 8l1 12h10l1-12M9 4h6M10 12v5M14 12v5"/></symbol>
<symbol id="i-gym" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M2 12h2M20 12h2M6 7v10M18 7v10M4 9v6M20 9v6M6 12h12"/></symbol>
<symbol id="i-alert" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5"/></symbol>
<symbol id="i-map" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></symbol>
<symbol id="i-phone" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A18 18 0 0 1 3 5a2 2 0 0 1 2-2z"/></symbol>
<symbol id="i-link" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></symbol>
<symbol id="i-yes" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m7.5 12 3 3 6-6"/></symbol>
<symbol id="i-no" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M5 19 19 5"/></symbol>
<symbol id="i-call" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.6M12 17v.5"/></symbol>
<symbol id="i-l" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></symbol>
<symbol id="i-r" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></symbol>
<symbol id="i-reload" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></symbol>
<symbol id="i-flake" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 2 3-2M9 20l3-2 3 2M4 10.5l2.6-.4.9-2.5M20 13.5l-2.6.4-.9 2.5M4 13.5l2.6.4.9 2.5M20 10.5l-2.6-.4-.9-2.5"/></symbol>
<symbol id="i-route" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M8.5 19H17a3.5 3.5 0 0 0 0-7H7a3.5 3.5 0 0 1 0-7h8.5"/></symbol>
<symbol id="i-list" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6 2 2 3-3M4 13l2 2 3-3M12 7h8M12 14h8M5 20h.01M12 20h8"/></symbol>
</svg>`;

function shell() {
  document.getElementById("root").innerHTML = SPRITE + `<div class="app">
  <header><h1>Powder<span>Van</span></h1><button class="unit" id="unit" aria-label="Switch units"><b data-u="in">IN · °F</b><b data-u="cm">CM · °C</b></button></header>
  <div class="views">
    <section class="view" id="v-powder" role="tabpanel" aria-label="Powder"><div class="scroll" id="powder-body"></div></section>
    <section class="view" id="v-route" role="tabpanel" aria-label="Route" hidden>
      <main class="track" id="track" tabindex="0" aria-label="Route stops, swipe sideways">${overviewSlide()}${S.map(stopSlide).join("")}</main>
      <nav class="pager"><button id="prev" aria-label="Previous stop">${ic("i-l")}</button><div class="dots" id="dots"></div><button id="next" aria-label="Next stop">${ic("i-r")}</button></nav>
    </section>
    <section class="view" id="v-prep" role="tabpanel" aria-label="Prep" hidden><div class="scroll" id="prep-body"></div></section>
  </div>
  <div class="tabs" role="tablist">
    <button role="tab" data-tab="powder" aria-selected="true">${ic("i-flake")}Powder</button>
    <button role="tab" data-tab="route" aria-selected="false">${ic("i-route")}Route</button>
    <button role="tab" data-tab="prep" aria-selected="false">${ic("i-list")}Prep</button>
  </div></div>`;
}

let tab = "powder", cur = 0, slides = [];
function setTab(t) {
  tab = t;
  ["powder", "route", "prep"].forEach(k => {
    document.getElementById("v-" + k).hidden = k !== t;
    document.querySelector(`[data-tab="${k}"]`).setAttribute("aria-selected", String(k === t));
  });
}
function goSlide(i, smooth) {
  const track = document.getElementById("track");
  i = Math.max(0, Math.min(slides.length - 1, i));
  track.scrollTo({ left: i * track.clientWidth, behavior: smooth && !matchMedia("(prefers-reduced-motion:reduce)").matches ? "smooth" : "auto" });
  mark(i);
}
function mark(i) {
  cur = i;
  [...document.getElementById("dots").children].forEach((d, k) => d.className = k === i ? "on" : "");
  document.getElementById("prev").disabled = i === 0;
  document.getElementById("next").disabled = i === slides.length - 1;
  const id = slides[i].id.replace("slide-", "");
  setHash(id); store.set(KEY.slide, id);
}
function setHash(h) { if (location.hash !== "#" + h) try { history.replaceState(null, "", "#" + h); } catch (e) { } }
function route(h, smooth) {
  if (h === "prep" || h === "powder") { setTab(h); setHash(h); return; }
  const i = slides.findIndex(s => s.id === "slide-" + h);
  setTab("route");
  requestAnimationFrame(() => goSlide(i >= 0 ? i : 0, smooth));
}

function boot() {
  shell();
  slides = [...document.getElementById("track").children];
  document.getElementById("dots").innerHTML = slides.map(() => "<i></i>").join("");
  renderPowder(); renderPrep();
  const paintUnit = () => document.querySelectorAll("#unit b").forEach(b => b.className = b.dataset.u === unit ? "on" : "");
  paintUnit();

  document.getElementById("unit").onclick = () => { unit = unit === "in" ? "cm" : "in"; store.set(KEY.unit, unit); paintUnit(); renderPowder(); renderStopSnow(); };
  document.querySelector(".tabs").onclick = e => { const b = e.target.closest("[data-tab]"); if (!b) return;
    if (b.dataset.tab === "route") route(slides[cur] ? slides[cur].id.replace("slide-", "") : "route", false); else route(b.dataset.tab); };
  document.addEventListener("click", e => {
    if (e.target.closest("#reload")) { loadForecast(); return; }
    const g = e.target.closest("[data-go]"); if (g) route(g.dataset.go, tab === "route");
  });
  document.addEventListener("keydown", e => {
    const g = e.target.closest && e.target.closest(".top[data-go]");
    if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); route(g.dataset.go); return; }
    if (tab !== "route" || e.target.tagName === "INPUT") return;
    if (e.key === "ArrowRight") goSlide(cur + 1, true); if (e.key === "ArrowLeft") goSlide(cur - 1, true);
  });
  const track = document.getElementById("track"); let t;
  track.addEventListener("scroll", () => { clearTimeout(t); t = setTimeout(() => { if (track.clientWidth) { const i = Math.round(track.scrollLeft / track.clientWidth); if (i !== cur) mark(i); } }, 80); }, { passive: true });
  document.getElementById("prev").onclick = () => goSlide(cur - 1, true);
  document.getElementById("next").onclick = () => goSlide(cur + 1, true);
  window.addEventListener("resize", () => { if (tab === "route") goSlide(cur, false); });
  window.addEventListener("hashchange", () => route(location.hash.slice(1), false));
  window.addEventListener("online", loadForecast);

  const last = store.get(KEY.slide, "route"); const li = slides.findIndex(s => s.id === "slide-" + last); if (li >= 0) cur = li;
  const h = location.hash.slice(1); if (h) route(h, false);
  renderStopSnow();
  // Refresh if the saved forecast is older than 30 minutes.
  if (!fc || Date.now() - fc.fetchedAt > 30 * 60000 || ALL.some(s => !fc.byId[s.id])) loadForecast();
  loadIntel();
  setInterval(() => { if (tab === "powder" && fcState !== "loading") renderPowder(); }, 60000);

  if (!window.PV_PREVIEW && "serviceWorker" in navigator && location.protocol.startsWith("http")) {
    // When a new version takes over, reload once so the screen shows it.
    const hadController = !!navigator.serviceWorker.controller; let reloaded = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController && !reloaded) { reloaded = true; location.reload(); } });
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(r => r.update()).catch(() => { });
  }
}
boot();
})();

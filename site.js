// U-Bahn v2: landing → sticky map you scroll through stop by stop → crumpled ticket → photo pile.
// Reads the same data.js as the scrapbook version.
(() => {
const C = CITIES.berlin, NOTES0 = window.NOTES || {}, FACTS0 = window.FACTS || {};
const DAYS0 = DAYS.filter(d => d.city === "berlin");
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const NS = "http://www.w3.org/2000/svg";
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const phone = () => matchMedia("(max-width: 760px)").matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const easeOut = t => 1 - Math.pow(1 - t, 3);
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
// no full stops: drop the one at the end, and put each later sentence on its own line
// (only after a word of 2+ letters or a number, so initials like "Rainer G. Rümmler" stay intact)
const unstop = t => String(t ?? "").replace(/([A-Za-zÀ-ÿ]{2}|[0-9)'’])\.\s+(?=[A-ZÀ-Þ0-9'‘"“])/g, "$1\n").replace(/\.\s*$/, "");
// titles are set in caps by CSS, which turns ß into "SS"; the capital ẞ keeps Samariterstraße looking like its sign
const capSS = t => String(t ?? "").replace(/ß/g, "ẞ");
const src = p => /^(\/|https?:)/.test(p) ? p : "/" + p;
const pad = (n, w = 2) => String(n).padStart(w, "0");
const svgEl = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

// one brand colour, no switcher: U-Bahn yellow (set in site.css)

// ---------- data ----------
const norm = s => typeof s === "string" ? { id: s } : s;
const linesOf = id => Object.entries(C.lines).filter(([, l]) => l.st.includes(id))
  .map(([n, l]) => ({ n: l.label || n, c: l.c, s: !!l.s })).sort((a, b) => a.s - b.s)
  .filter((l, i, a) => a.findIndex(m => m.n === l.n) === i);
function info(stop) {
  const n = NOTES0["berlin/" + stop.id] || {};
  return {
    name: stop.name || C.stations[stop.id]?.[0] || stop.id,
    note: stop.note || n.note || "",
    photos: (stop.photos || n.photos || []).map(src),
    fact: stop.fact || FACTS0["berlin/" + stop.id] || "",
    lines: stop.bonus ? [] : linesOf(stop.id),
  };
}

// projection: lat/lon → plane, with the crowded centre spread out (same as the scrapbook map)
const K = 10000, xy = {};
{
  const all = Object.keys(C.stations);
  const lat0 = all.reduce((a, id) => a + C.stations[id][1], 0) / all.length, cos = Math.cos(lat0 * Math.PI / 180);
  for (const id of all) { const s = C.stations[id]; xy[id] = [s[2] * cos * K, -s[1] * K]; }
  const mine = DAYS0.flatMap(d => d.stops.map(norm).filter(s => s.id).map(s => s.id)).filter(id => xy[id]);
  const cx = mine.reduce((a, id) => a + xy[id][0], 0) / mine.length, cy = mine.reduce((a, id) => a + xy[id][1], 0) / mine.length;
  const R0 = 900, P = .42;
  const warp = q => { const dx = q[0] - cx, dy = q[1] - cy, r = Math.hypot(dx, dy); if (!r) return q; const k = R0 * Math.pow(r / R0, P) / r; return [cx + dx * k * 1.6, cy + dy * k * 1.6]; };
  for (const id of all) xy[id] = warp(xy[id]);
}

// routing: fewest changes, then fewest stops
const adj = {};
for (const [n, l] of Object.entries(C.lines)) for (let i = 0; i < l.st.length - 1; i++) {
  const a = l.st[i], b = l.st[i + 1];
  (adj[a] ??= []).push({ to: b, line: n }); (adj[b] ??= []).push({ to: a, line: n });
}
function route(a, b) {
  if (a === b) return [];
  const best = {}, prev = {}, open = [];
  for (const e of adj[a] || []) { const k = e.to + "|" + e.line; if (best[k]) continue; best[k] = 1; prev[k] = a + "|"; open.push([1, e.to, e.line]); }
  let end = null;
  while (open.length) {
    open.sort((p, q) => p[0] - q[0]);
    const [c, s, ln] = open.shift(), k = s + "|" + ln;
    if (c > best[k]) continue;
    if (s === b) { end = k; break; }
    for (const e of adj[s] || []) {
      const nc = c + 1 + (e.line !== ln ? 8 : 0), nk = e.to + "|" + e.line;
      if (nc < (best[nk] ?? 1e9)) { best[nk] = nc; prev[nk] = k; open.push([nc, e.to, e.line]); }
    }
  }
  if (!end) return [{ line: null, chain: [a, b] }];
  const steps = []; let k = end;
  while (k && !k.endsWith("|")) { const [s, ln] = k.split("|"); steps.unshift({ s, ln }); k = prev[k]; }
  const legs = []; let from = a;
  for (const { s, ln } of steps) { const last = legs.at(-1); if (last && last.line === ln) last.chain.push(s); else legs.push({ line: ln, chain: [from, s] }); from = s; }
  return legs;
}
function buildRide(d) {
  const st = d.stops.map(norm).filter(s => s.id && xy[s.id]);
  const seq = [{ id: st[0].id, line: null, stop: st[0] }], legs = [];
  for (let i = 1; i < st.length; i++) {
    const L = st[i].id === st[i - 1].id ? [] : route(st[i - 1].id, st[i].id);
    legs.push(...L);
    const items = L.flatMap(l => l.chain.slice(1).map(id => ({ id, line: l.line })));
    items.forEach((it, j) => seq.push({ ...it, stop: j === items.length - 1 ? st[i] : null }));
    if (!items.length) seq.push({ id: seq.at(-1).id, line: seq.at(-1).line, stop: st[i] });
  }
  return { seq, legs };
}

// the timeline: a day intro, then one step per stop I got off at, then the end
const steps = [];
DAYS0.forEach((d, di) => {
  d._ride = buildRide(d);
  const first = steps.length;
  steps.push({ t: "day", d, di });
  d._ride.seq.forEach((s, si) => { if (s.stop && !s.stop.pass) steps.push({ t: "stop", d, di, si, id: s.id, info: info(s.stop) }); });
  d._stops = steps.slice(first + 1);
  d._stops.forEach((s, k) => s.k = k);
});
steps.push({ t: "end", di: -1 });

// every photo, in the order I saw them
const photos = [], seenSrc = new Set();
steps.forEach(s => s.t === "stop" && s.info.photos.forEach(p => { if (seenSrc.has(p)) return; seenSrc.add(p); photos.push({ src: p, cap: s.info.name, day: s.d.title }); }));
(window.UNSORTED || []).filter(u => u.city === "berlin").forEach(u => photos.push({ src: src(u.src), cap: "Where was this?", day: u.guess || "" }));

const visitedIds = new Set(steps.filter(s => s.t === "stop").map(s => s.id));
const linesRidden = new Set(DAYS0.flatMap(d => d._ride.legs.map(l => l.line)).filter(Boolean).map(n => C.lines[n].label || n));
$("#stats").textContent = `${DAYS0.length} days · ${visitedIds.size} stations · ${photos.length} photos`;

// ---------- 1. landing: a loopy U of metal stars that scatters as you scroll ----------
const ribbon = $("#ribbon"), stars = [];
// The landing backdrop is my trip drawn as a constellation: a metal star on every station I got off at
// (bigger where I took more photos), little stars along the lines I rode, joined by hairlines.
// A bevelled metal star: ten raised facets, each shaded from one light at the top left, so it reads as an object.
const STAR_PTS = Array.from({ length: 10 }, (_, k) => { const a = (-90 + k * 36) * Math.PI / 180, r = k % 2 ? 4.5 : 11; return [Math.cos(a) * r, Math.sin(a) * r]; });
const STAR_D = "M" + STAR_PTS.map(p => p.map(v => v.toFixed(2)).join(" ")).join("L") + "Z";
const LIGHT = (() => { const v = [-.55, -.75, .85], n = Math.hypot(...v); return v.map(x => x / n); })();
// one blurred star shadow, drawn once (same look as feGaussianBlur stdDeviation 1.6 in star units)
const STAR_SHADOW = (() => {
  const k = 4, c = document.createElement("canvas"); c.width = c.height = 32 * k;
  const g = c.getContext("2d");
  // draw the star far off-canvas and keep only its blurred shadow, which works in every browser
  g.shadowColor = "rgb(30,25,20)"; g.shadowBlur = 1.6 * 2 * k; g.shadowOffsetX = 1000;
  g.setTransform(k, 0, 0, k, 16 * k - 1000, 16 * k); g.fill(new Path2D(STAR_D));
  return c.toDataURL();
})();
function starSVG(st) {
  const rr = st.rot * Math.PI / 180, cr = Math.cos(rr), sr = Math.sin(rr), H = 4.2;
  const lvl = st.depth > 1.05 ? "near" : st.depth < .7 ? "far" : "mid";
  let facets = "";
  for (let k = 0; k < 10; k++) {
    const a = STAR_PTS[k], b = STAR_PTS[(k + 1) % 10];
    // facet normal = (a - apex) x (b - apex), apex raised to height H; then turned by the star's rotation
    const u = [a[0], a[1], -H], v = [b[0], b[1], -H];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[2] < 0) n = n.map(x => -x);
    const m = Math.hypot(...n); n = n.map(x => x / m);
    const w = [n[0] * cr - n[1] * sr, n[0] * sr + n[1] * cr, n[2]];
    const lam = Math.max(0, w[0] * LIGHT[0] + w[1] * LIGHT[1] + w[2] * LIGHT[2]);
    const spec = Math.pow(lam, 18);
    const t = clamp((lam - .45) * 1.9 + spec * .6, 0, 1);
    let fill;
    if (st.m === "candy") fill = t < .5 ? `color-mix(in srgb, var(--accent), #1a0003 ${((.5 - t) * 110).toFixed(0)}%)` : `color-mix(in srgb, var(--accent), #fff ${((t - .5) * 150).toFixed(0)}%)`;
    else { const g = Math.round(lerp(78, 250, t)); fill = `rgb(${g},${g + 2},${g + 6})`; }
    facets += `<path d="M0 0L${a[0].toFixed(2)} ${a[1].toFixed(2)}L${b[0].toFixed(2)} ${b[1].toFixed(2)}Z" style="fill:${fill}"/>`;
  }
  // the soft shadow is a pre-blurred bitmap: a live SVG blur on every star made cursor moves lag
  const sh = lvl === "far" ? "" : `<image href="${STAR_SHADOW}" x="-16" y="-16" width="32" height="32" transform="translate(${(-sr * 3 + cr * 1.5).toFixed(2)} ${(cr * 3 + sr * 1.5).toFixed(2)})" opacity="${lvl === "near" ? .28 : .14}"/>`;
  return `<g class="star ${lvl}">${sh}<g stroke-linejoin="round">${facets}</g>` +
    `<path d="${STAR_D}" fill="url(#brush)" style="mix-blend-mode:overlay" opacity=".55"/>` +
    `<path d="${STAR_D}" fill="url(#gritp)" opacity=".35"/>` +
    `<path d="M0 0L0 -11M0 0L10.46 -3.4M0 0L6.47 8.9M0 0L-6.47 8.9M0 0L-10.46 -3.4" stroke="rgba(255,255,255,.45)" stroke-width=".3"/>` +
    `<path d="${STAR_D}" fill="none" stroke="rgba(20,20,24,.45)" stroke-width=".45" stroke-linejoin="round"/>` +
    (lvl === "near" ? `<circle cx="${(-3 * cr + 3 * sr).toFixed(1)}" cy="${(-3 * sr - 3 * cr).toFixed(1)}" r="1.1" fill="#fff" opacity=".9"/>` : "") + `</g>`;
}
function buildRibbon() {
  const ph = phone();
  ribbon.setAttribute("viewBox", ph ? "0 0 700 1000" : "0 130 1600 900");
  ribbon.setAttribute("preserveAspectRatio", "xMidYMid slice");
  ribbon.innerHTML = `<defs>
    <linearGradient id="silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="#a9acaf"/><stop offset=".55" stop-color="#eeeff0"/><stop offset="1" stop-color="#7d8186"/></linearGradient>
    <linearGradient id="candy" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".4" style="stop-color:var(--accent)"/><stop offset="1" style="stop-color:var(--accent)" stop-opacity=".75"/></linearGradient>
    <filter id="brushf" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9 .04" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1.4 -.55"/></filter>
    <pattern id="brush" patternUnits="userSpaceOnUse" x="-12" y="-12" width="24" height="24"><rect width="24" height="24" filter="url(#brushf)"/></pattern>
    <filter id="grit" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="8"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1.2 -.62"/></filter>
    <pattern id="gritp" patternUnits="userSpaceOnUse" x="-12" y="-12" width="24" height="24"><rect width="24" height="24" filter="url(#grit)"/></pattern>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6"/></filter></defs>`;
  // fit the whole trip into the free part of the landing (above and around the title)
  const legs = DAYS0.flatMap(d => d._ride.legs.map(l => l.chain.map(id => xy[id])));
  const [x0, y0, x1, y1] = bbox(legs.flat());
  const box = ph ? [50, 110, 650, 640] : [120, 150, 1480, 1010];
  const k = Math.min((box[2] - box[0]) / (x1 - x0), (box[3] - box[1]) * (ph ? 1 : 1.35) / (y1 - y0));
  const ox = box[0] + ((box[2] - box[0]) - (x1 - x0) * k) / 2, oy = box[1] + ((box[3] - box[1]) - (y1 - y0) * k) / 2;
  const P = q => [ox + (q[0] - x0) * k, oy + (q[1] - y0) * k];
  ribbon.insertAdjacentHTML("beforeend", `<g class="clines">${legs.map(l => `<path d="M${l.map(q => P(q).map(v => v.toFixed(1)).join(",")).join("L")}"/>`).join("")}</g>`);
  stars.length = 0;
  const add = (x, y, sz, m) => {
    const i = stars.length, depth = .4 + ((i * 37) % 10) / 10;
    stars.push({ x, y, rot: ((i * 47) % 72) - 36, s: sz / 22, depth, lv: depth > 1.05 ? 1.22 : depth < .7 ? .78 : 1, spin: (i % 2 ? 1 : -1) * (.5 + depth), m });
  };
  // small stars along the track
  const step = ph ? 24 : 34;
  for (const l of legs) {
    const pts = l.map(P);
    for (let j = 1; j < pts.length; j++) {
      const [ax, ay] = pts[j - 1], [bx, by] = pts[j], n = Math.floor(Math.hypot(bx - ax, by - ay) / step);
      for (let t = 1; t < n; t++) add(lerp(ax, bx, t / n), lerp(ay, by, t / n), (ph ? 7 : 8) + (t % 3) * 1.8, "silver");
    }
  }
  // a bigger star on every station, sized by how many photos I took there
  const shots = {};
  steps.forEach(st => { if (st.t === "stop") shots[st.id] = Math.max(shots[st.id] || 0, st.info.photos.length); });
  for (const id of visitedIds) {
    const [x, y] = P(xy[id]), n = shots[id] || 0;
    add(x, y, (ph ? 16 : 20) + Math.min(n, 10) * (ph ? 2.4 : 3.2), n >= 6 ? "candy" : "silver");
  }
  ribbon.insertAdjacentHTML("beforeend", stars.map(starSVG).join(""));
  const gs = ribbon.querySelectorAll(":scope > g:not(.clines)"); stars.forEach((st, j) => st.g = gs[j]);
}
buildRibbon();
let spinAcc = 0, pointer = [0, 0];
addEventListener("pointermove", e => { if (e.pointerType === "mouse") pointer = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5]; }, { passive: true });
function drawLanding(y, vel) {
  const vh = innerHeight, q = clamp(y / vh, 0, 1.2);
  if (q > 1.1) return;
  spinAcc += vel * 18;
  const cx = phone() ? 350 : 800, cy = phone() ? 420 : 470;
  for (const s of stars) {
    // stars drift outwards (deeper ones faster) and spin with the speed of the scroll
    const dx = (s.x - cx) * q * .9 * s.depth, dy = (s.y - cy) * q * .9 * s.depth - q * 260 * s.depth;
    const px = calm ? 0 : pointer[0] * 30 * s.depth, py = calm ? 0 : pointer[1] * 20 * s.depth;
    s.g.setAttribute("transform", `translate(${(s.x + dx + px).toFixed(1)} ${(s.y + dy + py).toFixed(1)}) rotate(${(s.rot + (calm ? 0 : spinAcc * s.spin)).toFixed(1)}) scale(${(s.s * s.lv * (1 - q * .3)).toFixed(3)})`);
  }
  $$(".fl").forEach(f => {
    const dpt = +f.dataset.depth;
    f.style.setProperty("--px", (calm ? 0 : pointer[0] * -40 * dpt).toFixed(1) + "px");
    f.style.setProperty("--py", (-y * .45 * dpt + (calm ? 0 : pointer[1] * -30 * dpt)).toFixed(1) + "px");
  });
  titleScrunch(q);
  ribbon.querySelector(".clines")?.style.setProperty("opacity", String(clamp(1 - q * 2.5, 0, 1)));
  $(".title").style.transform = `translateY(${(y * .25).toFixed(1)}px)`;
  $(".title").style.opacity = String(clamp(1 - q * 1.4, 0, 1));
}

const t0 = performance.now(); let tF = null, lastTC = -1;
function titleScrunch(q) {
  tF ||= paperOf("crT");
  const open = calm ? 1 : smooth(clamp((performance.now() - t0 - 250) / 1100, 0, 1));
  const c = Math.max(1 - open, smooth(clamp(q * 1.4, 0, 1)) * .9);
  if (Math.abs(c - lastTC) < .002) return; lastTC = c;
  scrunch(tF, c);
  const h = $("h1"); h.style.filter = c < .01 ? "" : "url(#crT)";
  h.style.transform = c < .01 ? "" : `scale(${(1 - .12 * c).toFixed(3)}) rotate(${(-4 * c).toFixed(2)}deg)`;
}

// ---------- 2. the ride ----------
const map = $("#map");
map.innerHTML = `<g class="net"></g><g class="ghost"></g><g class="today"></g><g class="done"></g><g class="dots"></g><g class="lbls"></g>
  <g class="rider"><circle class="pulse" r="1"/><g class="train"><rect x="-16" y="-7" width="32" height="14" fill="var(--accent)"/><rect x="-16" y="-7" width="32" height="14" fill="none" stroke="#fff" stroke-width="1.5"/><rect x="5" y="-4" width="7" height="8" fill="#fff"/><text x="-9" y="4.5" font-size="11" font-weight="700" fill="#fff" font-family="Inter Tight, sans-serif">U</text></g><g class="crow"><ellipse cx="0" cy="0" rx="13" ry="2.6" fill="rgba(0,0,0,.18)"/><image href="/cutouts/crow.png" x="-18" y="-31" width="52" height="32"/></g></g>`;
const G = n => map.querySelector("." + n);
const pathD = pts => "M" + pts.map(p => p[0].toFixed(1) + "," + p[1].toFixed(1)).join("L");
// Rounded track: every bend becomes a curve, like rails. The radius is wide on gentle bends and tight on
// sharp ones, so the line never strays more than ~DEV map units (a few px) from the station dot at the corner.
const DEV = 50, RMAX = 400;
function corners(pts) {
  const out = [];
  for (let i = 1; i < pts.length - 1; i++) {
    const [p, v, n] = [pts[i - 1], pts[i], pts[i + 1]];
    const l1 = Math.hypot(v[0] - p[0], v[1] - p[1]), l2 = Math.hypot(n[0] - v[0], n[1] - v[1]);
    if (!l1 || !l2) continue;
    const u1 = [(v[0] - p[0]) / l1, (v[1] - p[1]) / l1], u2 = [(n[0] - v[0]) / l2, (n[1] - v[1]) / l2];
    const half = Math.hypot(u2[0] - u1[0], u2[1] - u1[1]) / 2; // sin of half the turn
    if (half < .01) continue;
    const r = Math.min(RMAX, 2 * DEV / half, l1 * .5, l2 * .5);
    out.push({ i, v, a: [v[0] - u1[0] * r, v[1] - u1[1] * r], c: [v[0] + u2[0] * r, v[1] + u2[1] * r] });
  }
  return out;
}
const f1 = p => p[0].toFixed(1) + "," + p[1].toFixed(1);
function roundD(pts) {
  if (pts.length < 3) return pathD(pts);
  let d = "M" + f1(pts[0]);
  for (const k of corners(pts)) d += "L" + f1(k.a) + "Q" + f1(k.v) + " " + f1(k.c);
  return d + "L" + f1(pts.at(-1));
}
// the same rounded track as a dense list of points, for moving the rider along it
function roundPts(pts) {
  if (pts.length < 3) return pts.map(p => [...p]);
  const out = [[...pts[0]]];
  for (const k of corners(pts)) {
    for (let j = 0; j <= 8; j++) { const t = j / 8, m = 1 - t; out.push([m * m * k.a[0] + 2 * m * t * k.v[0] + t * t * k.c[0], m * m * k.a[1] + 2 * m * t * k.v[1] + t * t * k.c[1]]); }
  }
  out.push([...pts.at(-1)]);
  return out;
}
for (const [n, l] of Object.entries(C.lines)) {
  const pts = l.st.filter(id => xy[id]).map(id => xy[id]);
  G("net").append(svgEl("path", { d: roundD(pts), class: l.s ? "s" : "" }));
}
const dayGroups = DAYS0.map((d, di) => {
  const g = svgEl("g", { "data-day": di }), lg = svgEl("g", { "data-day": di });
  for (const leg of d._ride.legs) {
    const d2 = roundD(leg.chain.map(id => xy[id]));
    G("ghost").append(svgEl("path", { d: d2 }));
    const L = leg.line && C.lines[leg.line];
    g.append(svgEl("path", { d: d2, stroke: L ? L.c : "#141414", "stroke-dasharray": L ? "" : "3 5" }));
  }
  G("today").append(g);
  const labels = {};
  d._stops.forEach(s => {
    if (labels[s.id]) return;
    const t = svgEl("text", { class: "lbl" }); t.textContent = s.info.name.replace(/ \/.*/, ""); lg.append(t); labels[s.id] = t;
  });
  G("lbls").append(lg);
  return { g, lg, labels };
});
const dots = {};
for (const id of visitedIds) {
  const c = svgEl("circle", { class: "dot", cx: xy[id][0], cy: xy[id][1], r: 1 });
  const hit = svgEl("circle", { class: "hit", cx: xy[id][0], cy: xy[id][1], r: 1, "data-id": id, tabindex: 0, role: "button", "aria-label": "Go to " + C.stations[id][0] });
  G("dots").append(c, hit); dots[id] = c; c._hit = hit;
}
map.addEventListener("keydown", e => { if ((e.key === "Enter" || e.key === " ") && e.target.classList.contains("hit")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
map.addEventListener("click", e => {
  const id = e.target.closest(".hit")?.dataset.id; if (!id) return;
  const di = cur.di >= 0 ? cur.di : 0;
  let k = steps.findIndex(s => s.t === "stop" && s.id === id && s.di === di);
  if (k < 0) k = steps.findIndex(s => s.t === "stop" && s.id === id);
  if (k >= 0) goStep(k);
});

// cards
function chipHTML(ls) { return ls.map(l => `<span class="chip" style="background:${esc(l.c)}">${esc(l.n)}</span>`).join(""); }
$("#steps").innerHTML = steps.map((s, i) => {
  if (s.t === "day") {
    const n = s.d._stops.length;
    return `<li class="step" data-i="${i}"><article class="card daycard">
      <p class="eyebrow"><span>Day ${pad(s.di + 1)}</span><span>${n} stops</span></p>
      <h3>${esc(s.d.title || "Day " + (s.di + 1))}</h3>
      <ol class="daylist">${s.d._stops.map((t, k) => `<li><button data-go="${steps.indexOf(t)}"><span>${k + 1}</span>${esc(t.info.name)}</button></li>`).join("")}</ol>
    </article></li>`;
  }
  if (s.t === "end") return `<li class="step" data-i="${i}"><article class="card endcard">
      <p class="eyebrow"><span>End of the line</span><span>${linesRidden.size} lines</span></p>
      <h3>That's the ride</h3>
      <p class="note">${visitedIds.size} stations over ${DAYS0.length} days\nkeep scrolling for the ticket, then every photo</p>
      <p class="endlinks"><a href="#photos">Skip to the photos ↓</a><a href="#ride">Back to day one ↑</a></p>
    </article></li>`;
  const f = s.info, ph = f.photos, n = s.d._stops.length, show = ph.slice(0, phone() ? 4 : 5);
  return `<li class="step" data-i="${i}"><article class="card">
    <p class="eyebrow"><span>${esc(s.d.title)}</span><span>${pad(s.k + 1)} / ${pad(n)}</span></p>
    <h3 lang="de">${esc(capSS(f.name))}</h3>
    ${f.lines.length ? `<div class="chips">${chipHTML(f.lines)}</div>` : ""}
    ${f.note ? `<p class="note">${esc(unstop(f.note))}</p>` : ""}
    ${f.fact ? `<details class="fact"><summary>Fun fact</summary><p>${esc(unstop(f.fact))}</p></details>` : ""}
    ${ph.length ? `<div class="thumbs">${show.map((p, j) => `<button data-st="${i}" data-j="${j}" aria-label="Open photo ${j + 1} of ${ph.length}"><img src="${esc(p)}" alt="" loading="lazy">${j === show.length - 1 && ph.length > show.length ? `<span class="more">+${ph.length - show.length}</span>` : ""}</button>`).join("")}</div>` : ""}
  </article></li>`;
}).join("");
$("#steps").addEventListener("toggle", () => measure(), true);
$("#steps").addEventListener("click", e => { const b = e.target.closest("[data-go]"); if (b) goStep(+b.dataset.go); });
$("#steps").addEventListener("click", e => {
  const b = e.target.closest(".thumbs button"); if (!b) return;
  const s = steps[+b.dataset.st];
  openLb(s.info.photos.map((p, j) => ({ src: p, cap: s.info.name, num: `${j + 1} / ${s.info.photos.length}` })), +b.dataset.j);
});

$("#days").innerHTML = DAYS0.map((d, di) => `<button role="tab" data-di="${di}" aria-selected="false">${esc(d.title || "Day " + (di + 1))}</button>`).join("");
$("#days").addEventListener("click", e => { const b = e.target.closest("button"); if (b) goStep(steps.findIndex(s => s.t === "day" && s.di === +b.dataset.di)); });
$("#rail").innerHTML = DAYS0.map(d => `<i style="--n:${d._stops.length}"></i>`).join("");

let rider = "crow"; try { rider = localStorage.getItem("ubahn-v2-rider") || "crow"; } catch { }
function setRider(r) {
  rider = r; map.dataset.rider = r;
  const b = $("#ridertog"); b.textContent = r === "crow" ? "Crow" : "Train"; b.setAttribute("aria-pressed", String(r === "train"));
  b.setAttribute("aria-label", `Rider: ${r}. Switch to ${r === "crow" ? "train" : "crow"}`);
  try { localStorage.setItem("ubahn-v2-rider", r); } catch { }
}
$("#ridertog").addEventListener("click", () => setRider(rider === "crow" ? "train" : "crow"));
setRider(rider);
let bigShown = null;
function bigName(text) {
  if (text === bigShown) return; bigShown = text;
  const el = $("#bigname"); el.classList.add("swap");
  clearTimeout(bigName.t); bigName.t = setTimeout(() => { el.textContent = capSS(text); el.style.fontSize = Math.min(innerWidth * (phone() ? .19 : .13), innerWidth * .95 / (text.length * .6)).toFixed(0) + "px"; el.classList.remove("swap"); }, calm ? 0 : 180);
}

// scroll positions where each step's card sits in the middle
let anchors = [];
function measure() {
  const vh = innerHeight;
  anchors = $$("#steps .step").map(el => { const r = el.getBoundingClientRect(), top = r.top + scrollY; return phone() ? top + r.height - vh : top + (r.height - vh) / 2; });
}
function progressAt(y) {
  if (!anchors.length || y <= anchors[0]) return 0;
  for (let i = 0; i < anchors.length - 1; i++) if (y < anchors[i + 1]) return i + (y - anchors[i]) / (anchors[i + 1] - anchors[i]);
  return anchors.length - 1;
}
function goStep(i) { i = clamp(i, 0, steps.length - 1); scrollTo({ top: anchors[i], behavior: calm ? "auto" : "smooth" }); }
$("#prev").addEventListener("click", () => goStep(Math.round(cur.p) - 1));
$("#next").addEventListener("click", () => goStep(Math.round(cur.p) + 1));
addEventListener("keydown", e => {
  if ($("dialog[open]") || e.metaKey || e.ctrlKey || e.altKey) return;
  const r = $("#ride").getBoundingClientRect(); if (r.top > innerHeight / 2 || r.bottom < innerHeight / 2) return;
  if (e.key === "ArrowRight") { e.preventDefault(); goStep(Math.round(cur.p) + 1); }
  if (e.key === "ArrowLeft") { e.preventDefault(); goStep(Math.round(cur.p) - 1); }
});

// geometry helpers
function bbox(pts) { const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; }
// the points of pts up to fraction f of its length, ending exactly at along(pts, f)
function alongTrail(pts, f) {
  let L = 0; const seg = [];
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; }
  let d = f * L; const out = [pts[0]];
  for (let i = 0; i < seg.length && d > seg[i]; i++) { out.push(pts[i + 1]); d -= seg[i]; }
  out.push(along(pts, f)); return out;
}
function along(pts, f) {
  if (pts.length < 2) return [...pts[0]];
  const seg = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); seg.push(l); L += l; }
  let d = f * L;
  for (let i = 0; i < seg.length; i++) { if (d <= seg[i] || i === seg.length - 1) { const t = seg[i] ? clamp(d / seg[i], 0, 1) : 0; return [lerp(pts[i][0], pts[i + 1][0], t), lerp(pts[i][1], pts[i + 1][1], t)]; } d -= seg[i]; }
}
// the free area for the map: left of the card on wide screens, above it on phones
function focus() {
  const r = map.getBoundingClientRect(), W = r.width, H = r.height, nav = phone() ? 46 : 52;
  if (phone()) { const top = nav + 120, bot = H * .55; return { W, H, fx: W / 2, fy: (top + bot) / 2, aw: W - 60, ah: bot - top }; }
  const right = Math.min(448, W * .45), top = nav + 80;
  return { W, H, fx: (W - right) / 2, fy: top + (H - top - 70) / 2, aw: W - right - 100, ah: H - top - 110 };
}
const dayPts = d => d._ride.seq.map(s => xy[s.id]);
function fitUpp(pts, F) { const [x0, y0, x1, y1] = bbox(pts); return Math.max((x1 - x0) / F.aw, (y1 - y0) / F.ah, 1.2); }
// where the camera wants to be for whole step i: {x, y, upp}
function camFor(i, F) {
  const s = steps[i];
  if (s.t === "end") { const all = DAYS0.flatMap(dayPts), [x0, y0, x1, y1] = bbox(all); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, upp: fitUpp(all, F) * 1.05 }; }
  const pts = dayPts(s.d), [x0, y0, x1, y1] = bbox(pts), dayUpp = fitUpp(pts, F) * 1.08;
  if (s.t === "day") return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, upp: dayUpp };
  const p = xy[s.id]; return { x: p[0], y: p[1], upp: Math.min(dayUpp, Math.max(dayUpp / 2.1, 2.2)) };
}
// rider position at timeline progress p
function riderAt(p) {
  const i = Math.floor(p), f = p - i, a = steps[i], b = steps[i + 1];
  if (!a || a.t === "end") return null;
  if (a.t === "day") return { pos: xy[a.d._stops[0]?.id] || dayPts(a.d)[0], di: a.di, moving: false };
  if (b && b.t === "stop" && b.di === a.di) {
    const pts = roundPts(a.d._ride.seq.slice(a.si, b.si + 1).map(s => xy[s.id]));
    const g = smooth(clamp((f - .18) / .64, 0, 1)); // linger at each station, glide in between
    return { pos: along(pts, g), trail: alongTrail(pts, g), from: a.si, di: a.di, moving: g > 0 && g < 1, dir: pts.at(-1)[0] - pts[0][0] };
  }
  return { pos: xy[a.id], from: a.si, di: a.di, moving: false };
}

const cur = { p: 0, di: 0, cam: null, flip: 1 };
let lastStepShown = -1;
function drawRide(now) {
  const y = scrollY, F = focus();
  const p = progressAt(y); cur.p = p;
  const i = clamp(Math.floor(p), 0, steps.length - 1), f = p - i, near = clamp(Math.round(p), 0, steps.length - 1);
  const ri = riderAt(p);
  // camera target: follow the rider between stops of a day, otherwise ease between the two steps' views
  const A = camFor(i, F), B = camFor(Math.min(i + 1, steps.length - 1), F), e = smooth(f);
  let tgt;
  if (ri && steps[i].t === "stop" && steps[i + 1]?.t === "stop" && steps[i + 1].di === steps[i].di) {
    tgt = { x: ri.pos[0], y: ri.pos[1], upp: lerp(A.upp, B.upp, e) * (1 + .35 * Math.sin(Math.PI * e)) };
  } else tgt = { x: lerp(A.x, B.x, e), y: lerp(A.y, B.y, e), upp: lerp(A.upp, B.upp, e) };
  const k = cur.cam && !calm ? 1 - Math.exp(-(now - (cur.t || now)) / 110) : 1;
  cur.t = now;
  cur.cam = cur.cam ? { x: lerp(cur.cam.x, tgt.x, k), y: lerp(cur.cam.y, tgt.y, k), upp: lerp(cur.cam.upp, tgt.upp, k) } : tgt;
  const { x, y: cy, upp } = cur.cam;
  // camera centre so that (x, cy) lands on the focus point
  const vx = x - F.fx * upp, vy = cy - F.fy * upp;
  map.setAttribute("viewBox", `${vx.toFixed(1)} ${vy.toFixed(1)} ${(F.W * upp).toFixed(1)} ${(F.H * upp).toFixed(1)}`);

  // which day is lit
  const di = steps[near].di;
  if (di !== cur.di || lastStepShown < 0) {
    cur.di = di;
    dayGroups.forEach((g, k) => { const on = di < 0 || k === di; g.g.style.opacity = on ? 1 : 0; g.lg.style.display = (k === di) ? "" : "none"; });
    $$("#days button").forEach(b => b.setAttribute("aria-selected", String(+b.dataset.di === di)));
  }
  // stations: done, now, later
  const ns = steps[near], fs = 12 * upp;
  const seenIds = new Set(ns.t === "stop" ? ns.d._stops.filter(s => s.k < ns.k).map(s => s.id) : ns.t === "end" ? [...visitedIds] : []);
  const todayIds = di >= 0 ? dayGroups[di].labels : null;
  for (const id in dots) {
    const isNow = ns.t === "stop" && ns.id === id, other = todayIds && !todayIds[id];
    const c = dots[id]; c.setAttribute("r", ((isNow ? 6 : other ? 2.5 : 4) * upp).toFixed(2)); c._hit.setAttribute("r", (16 * upp).toFixed(2));
    c.setAttribute("class", "dot" + (isNow ? " now" : other ? " other" : seenIds.has(id) ? " seen" : ""));
  }
  if (di >= 0) {
    // most important first: the current stop, then by how close in the day's order
    const order = DAYS0[di]._stops, kNow = ns.t === "stop" ? ns.k : -1;
    const ranked = Object.keys(dayGroups[di].labels).map(id => {
      const ks = order.filter(s => s.id === id).map(s => Math.abs(s.k - kNow));
      return { id, rank: ns.t === "stop" && ns.id === id ? -1 : kNow < 0 ? order.findIndex(s => s.id === id) : Math.min(...ks) };
    }).sort((a, b) => a.rank - b.rank);
    const placed = [], hudB = (phone() ? 46 : 52) + 60;
    for (const { id } of ranked) {
      const t = dayGroups[di].labels[id], isNow = ns.t === "stop" && ns.id === id;
      const px = isNow ? 15 : 11.5, sx = (xy[id][0] - vx) / upp, sy = (xy[id][1] - vy) / upp;
      const w = t.textContent.length * px * .66, left = sx + 9 + w > F.W - 8;
      const box = { x0: left ? sx - 9 - w : sx + 9, x1: left ? sx - 9 : sx + 9 + w, y0: sy - px * .8, y1: sy + px * .4 };
      const hit = placed.some(b => box.x0 < b.x1 + 4 && box.x1 > b.x0 - 4 && box.y0 < b.y1 + 2 && box.y1 > b.y0 - 2) || (!isNow && box.y0 < hudB && box.x0 < 520);
      t.style.display = hit && !isNow ? "none" : "";
      if (!hit || isNow) placed.push(box);
      t.setAttribute("text-anchor", left ? "end" : "start");
      t.setAttribute("x", (xy[id][0] + (left ? -9 : 9) * upp).toFixed(1)); t.setAttribute("y", (xy[id][1] + 4 * upp).toFixed(1));
      t.setAttribute("font-size", (px * upp).toFixed(2));
      t.setAttribute("class", "lbl" + (isNow ? " now" : ""));
    }
  }
  // the dotted trail of today so far
  if (ri && ns.t === "stop") {
    // ridden so far: the rounded track up to the last station left, then the stretch the rider has covered
    const pts = roundPts(ns.d._ride.seq.slice(0, (ri.from ?? 0) + 1).map(s => xy[s.id])).concat(ri.trail ? ri.trail.slice(1) : []);
    G("done").innerHTML = `<path d="${pathD(pts)}"/>`;
  }
  else G("done").innerHTML = "";
  // rider
  const r = G("rider");
  if (!ri) r.style.display = "none";
  else {
    r.style.display = "";
    if (ri.dir) cur.flip = ri.dir > 0 ? -1 : 1; // the crow photo faces left
    const hop = ri.moving && !calm ? Math.abs(Math.sin(now / 105)) * 8 : 0;
    r.setAttribute("transform", `translate(${ri.pos[0].toFixed(1)} ${ri.pos[1].toFixed(1)})`);
    r.querySelector(".train").setAttribute("transform", `translate(0 ${-14 * upp}) scale(${upp * 1.1})`);
    r.querySelector(".crow").setAttribute("transform", `scale(${upp * 1.05 * cur.flip} ${upp * 1.05}) translate(0 ${-hop})`);
    r.querySelector(".pulse").setAttribute("r", ((16 + (calm ? 0 : 4 * Math.sin(now / 400))) * upp).toFixed(2));
  }
  // HUD
  if (near !== lastStepShown) {
    lastStepShown = near;
    bigName(ns.t === "stop" ? ns.info.name : ns.t === "day" ? (ns.d.title || "Day " + (ns.di + 1)) : "Ende");
    $("#count").textContent = ns.t === "stop" ? `${pad(ns.k + 1)} / ${pad(ns.d._stops.length)}` : ns.t === "day" ? `Day ${pad(ns.di + 1)}` : "End";
    $("#prev").disabled = near === 0; $("#next").disabled = near === steps.length - 1;
  }
  $$("#rail i").forEach((el, k) => {
    const d = DAYS0[k], n = d._stops.length;
    let fr = 0;
    if (di < 0 || k < di) fr = 1;
    else if (k === di) fr = ns.t === "stop" ? (ns.k + 1) / n : 0;
    el.style.setProperty("--f", fr.toFixed(3));
  });
}

// ---------- crumpled paper ----------
// Soft noise bends the sheet; sharp "turbulence" ridges light up as creases (dark folds + white highlights).
function paperFilter(id, seed) {
  return `<filter id="${id}" x="-12%" y="-12%" width="124%" height="124%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="2" seed="${seed}" result="warp"/>
    <feDisplacementMap in="SourceGraphic" in2="warp" scale="0" xChannelSelector="R" yChannelSelector="G" result="d"/>
    <feTurbulence type="turbulence" baseFrequency=".013 .017" numOctaves="2" seed="${seed + 5}" result="ridges"/>
    <feDiffuseLighting in="ridges" surfaceScale="0" diffuseConstant="1.45" lighting-color="#fff" result="lit"><feDistantLight azimuth="235" elevation="38"/></feDiffuseLighting>
    <feSpecularLighting in="ridges" surfaceScale="0" specularConstant=".55" specularExponent="30" lighting-color="#fff" result="spec"><feDistantLight azimuth="235" elevation="52"/></feSpecularLighting>
    <feComposite in="lit" in2="d" operator="in" result="litc"/>
    <feBlend in="d" in2="litc" mode="multiply" result="folds"/>
    <feComposite in="spec" in2="d" operator="in" result="specc"/>
    <feComposite in="folds" in2="specc" operator="arithmetic" k1="0" k2="1" k3=".5" k4="0" result="shaded"/>
    <feComposite in="shaded" in2="d" operator="arithmetic" k1="0" k2="0" k3="1" k4="0"/>
  </filter>`;
}
document.body.insertAdjacentHTML("afterbegin", `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${paperFilter("crT", 19)}</svg>`);
const paperOf = id => { const f = $("#" + id); return { disp: f.querySelector("feDisplacementMap"), lights: [...f.querySelectorAll("feDiffuseLighting, feSpecularLighting")], mix: f.querySelector("feComposite:last-child") }; };
// c = 0 flat .. 1 balled up
function scrunch(F, c) {
  F.disp.setAttribute("scale", (c * 75).toFixed(1));
  F.lights.forEach(l => l.setAttribute("surfaceScale", (c * 11).toFixed(1)));
  const k = Math.min(1, c * 3); // creases show up almost as soon as it starts folding
  F.mix.setAttribute("k2", k.toFixed(3)); F.mix.setAttribute("k3", (1 - k).toFixed(3));
}


// ---------- 2b. the ticket: crumpled until you scroll it flat ----------
{
  const lineChips = [...linesRidden].map(n => { const L = Object.values(C.lines).find(l => (l.label || "") === n) || C.lines[n]; return `<i style="background:${esc(L?.c || "#444")}">${esc(n)}</i>`; }).join("");
  $("#tkstats").innerHTML = `
    <b>Berlin AB</b><span class="r">${DAYS0.map(d => esc((d.title || "").slice(0, 2).toUpperCase())).join("·")}</span>
    <span class="big">${visitedIds.size}</span><span class="r big">${photos.length}</span>
    <b>Stationen</b><b class="r">Fotos</b>
    <b>${linesRidden.size} Linien</b><span class="lines">${lineChips}</span>`;
  $("#tknum").textContent = `${pad(DAYS0.length, 5)} ${pad(visitedIds.size * 100 + photos.length, 5)}`;
  $("#tkstamp").textContent = `U${pad(linesRidden.size, 2)}·${pad(visitedIds.size, 3)}ST ${DAYS0.length}T ${pad(photos.length, 4)}`;
}
// The ticket is folded into quarters: right half over left, then bottom half up over the top.
// Scrolling unfolds it, first the side flap, then the bottom, then it gets stamped.
const tk = $("#tk");
{
  const face = tk.innerHTML.replace(/ id="[^"]*"/g, "");
  const q = k => `<div class="tkq ${k}"><div class="face">${face}<i class="shade"></i></div><div class="back"><i class="shade"></i></div></div>`;
  tk.innerHTML = `<div class="tkfold"><div class="tkhalf top">${q("tl")}${q("tr")}</div><div class="tkhalf bot">${q("bl")}${q("br")}</div></div>`;
}
const tkBot = tk.querySelector(".tkhalf.bot"), tkFlaps = $$("#tk .tr, #tk .br"), tkStamps = $$("#tk .tk-stamp");
let lastTq = -1, lastQe = -1;
const tkFold = { want: 0, c: 0 }; // click to fold the open ticket back up
function drawTicket() {
  const sec = $("#ticket"), r = sec.getBoundingClientRect(), span = r.height - innerHeight;
  if (r.bottom < 0 || r.top > innerHeight) return;
  const qs = calm ? 1 : clamp(-r.top / span, 0, 1);
  if (qs < .84) tkFold.want = 0; // scrolling back up takes over the folding again
  tkFold.c = calm ? tkFold.want : tkFold.c + (tkFold.want - tkFold.c) * .12;
  if (Math.abs(tkFold.c - tkFold.want) < .002) tkFold.c = tkFold.want;
  // a click folds it back into the packet: the same fold as scrolling, played backwards
  const q = qs * (1 - tkFold.c);
  if (Math.abs(qs - lastTq) < .0005 && Math.abs(q - lastQe) < .0005) return; lastTq = qs; lastQe = q;
  const v = 1 - easeInOut(clamp((q - .06) / .34, 0, 1)); // side flap: 1 folded .. 0 open
  const h = 1 - easeInOut(clamp((q - .42) / .36, 0, 1)); // bottom half
  tkFlaps.forEach(f => { f.style.transform = `rotateY(${(-178 * v).toFixed(2)}deg)`; f.style.setProperty("--s", Math.sin(Math.PI * v * .98).toFixed(3)); });
  tkBot.style.transform = `rotateX(${(178 * h).toFixed(2)}deg)`; tkBot.style.setProperty("--s", Math.sin(Math.PI * h * .98).toFixed(3));
  // the folded packet sits centred, a bit bigger and tilted, and settles flat as it opens
  const open = 1 - (v + h) / 2;
  tk.style.transform = `translate(${(25 * v).toFixed(1)}%, ${(25 * h).toFixed(1)}%) rotate(${(-8 * (1 - open)).toFixed(2)}deg) scale(${(1 + .25 * (1 - open)).toFixed(3)})`;
  tkStamps.forEach(el => el.classList.toggle("on", q > .84));
  tk.setAttribute("aria-pressed", String(tkFold.want === 1));
  $("#thint").style.opacity = qs > .7 ? 0 : 1;
}

// the ticket tilts toward the cursor like a card in your hand, with light sliding across the paper
const tilt = { x: 0, y: 0, gx: 50, gy: 30 };
tk.setAttribute("role", "button"); tk.setAttribute("tabindex", "0"); tk.setAttribute("aria-label", "fold the ticket up"); tk.setAttribute("aria-pressed", "false");
const toggleFold = () => {
  if (lastTq < .84) return;
  tkFold.want = tkFold.want ? 0 : 1;
  const b = $("#cur b"); if (b) b.textContent = tkFold.want ? "Unfold" : "Fold it up"; // the label would otherwise wait for the next hover
};
tk.addEventListener("click", toggleFold);
tk.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleFold(); } });
function tiltTicket() {
  const fold = tk.querySelector(".tkfold"); if (!fold) return;
  const sec = $("#ticket").getBoundingClientRect();
  if (sec.bottom < 0 || sec.top > innerHeight || !fine || calm) return;
  const r = tk.getBoundingClientRect(), live = curPos.tx > -50;
  // -1..1 across the ticket, a little beyond its edges still counts
  const nx = live ? clamp((curPos.tx - (r.left + r.width / 2)) / (r.width * .9), -1, 1) : 0;
  const ny = live ? clamp((curPos.ty - (r.top + r.height / 2)) / (r.height * .9), -1, 1) : 0;
  const k = .12; // glide toward the cursor rather than snapping
  tilt.x = lerp(tilt.x, ny * -11, k); tilt.y = lerp(tilt.y, nx * 14, k);
  tilt.gx = lerp(tilt.gx, 50 + nx * 45, k); tilt.gy = lerp(tilt.gy, 40 + ny * 45, k);
  const open = clamp((lastTq - .7) / .2, 0, 1) * (1 - tkFold.c); // only while it's open
  fold.style.transform = `perspective(900px) rotateX(${(tilt.x * open).toFixed(2)}deg) rotateY(${(tilt.y * open).toFixed(2)}deg)`;
  fold.style.setProperty("--gx", tilt.gx.toFixed(1) + "%"); fold.style.setProperty("--gy", tilt.gy.toFixed(1) + "%");
  fold.style.setProperty("--glare", (open * (.35 + .65 * Math.min(1, Math.hypot(nx, ny)))).toFixed(3));
}

// ---------- 3. photos: slide in from the right, pile up on the left ----------
const pile = $("#pile"), gal = $("#photos");
const rnd = i => { const x = Math.sin(i * 91.17 + 3.7) * 24634.6345; return x - Math.floor(x); };
// "all" or just the faves; the pile, its scroll length and the captions all follow `shown`
const favSet = new Set(window.FAVES || []), base = p => p.split("/").pop();
const faves = photos.filter(p => favSet.has(base(p.src)));
let shown = photos, phEls = [];
function buildPile() {
  pile.innerHTML = shown.map((p, i) => `<button class="ph" data-i="${i}" aria-label="${esc(p.cap)}, photo ${i + 1} of ${shown.length}"><img data-src="${esc(p.src)}" alt="" decoding="async"></button>`).join("");
  phEls = [...pile.children];
}
buildPile();
pile.addEventListener("click", e => { const b = e.target.closest(".ph"); if (b) openLb(shown.map((p, j) => ({ src: p.src, cap: p.cap, num: `${pad(j + 1, 3)} / ${shown.length}` })), +b.dataset.i); });
function setShown(fav) {
  if ((shown === faves) === fav || (fav && !faves.length)) return;
  shown = fav ? faves : photos;
  $("#fAll").setAttribute("aria-pressed", String(!fav)); $("#fFav").setAttribute("aria-pressed", String(fav));
  buildPile(); sizeGallery(); lastCap = -1; gT = null;
  // start the pile again from the first photo
  scrollTo({ top: gal.getBoundingClientRect().top + scrollY, behavior: "instant" });
}
$("#fAll").addEventListener("click", () => setShown(false));
$("#fFav").addEventListener("click", () => setShown(true));
if (!faves.length) $(".gfilter").hidden = true;
function loadPh(el) {
  const img = el.firstChild; if (img.getAttribute("src")) return;
  img.onload = () => el.classList.toggle("land", img.naturalWidth > img.naturalHeight * 1.05);
  img.src = img.dataset.src;
}
const per = () => innerHeight * (phone() ? .13 : .11);
function sizeGallery() { gal.style.height = (innerHeight + shown.length * per()) + "px"; }
let lastCap = -1;
let gT = null, gLast = 0;
function drawGallery(vel) {
  const r = gal.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) { gT = null; return; }
  // the pile follows the scroll with a little glide, so photos float in instead of snapping per wheel tick
  const want = clamp(-r.top / per(), 0, shown.length) + 1, now = performance.now(), dt = Math.min(64, now - (gLast || now)); gLast = now;
  gT = gT === null || calm || Math.abs(want - gT) > 12 ? want : gT + (want - gT) * (1 - Math.exp(-dt / 160));
  const W = innerWidth, t = gT; // photo 0 is already down when you arrive
  const pileX = phone() ? W * .05 : W * .07, shift = phone() ? 9 : 24;
  const FLY = 1.8; // each photo takes this many photos' worth of scroll to slide in, so two are in flight at once
  for (let i = 0; i < phEls.length; i++) {
    const el = phEls[i], u = t - (i + 1);
    if (u < -FLY - .05 || u > 9) { if (el.style.display !== "none") el.style.display = "none"; continue; }
    loadPh(el);
    if (u < -.6 && phEls[i + 3]) loadPh(phEls[i + 3]);
    el.style.display = "block";
    // straight and level: photos slide in flat and stack, no tilt or lean (it made people dizzy)
    let x, s = 1, o = 1;
    if (u < 0) { const e = easeInOut(clamp(1 + u / FLY, 0, 1)); x = lerp(W + 60, pileX, e); s = lerp(1.04, 1, e); }
    else { x = pileX - Math.min(u, 9) * shift; s = 1 - Math.min(u, 9) * .035; o = u > 6 ? clamp(1 - (u - 6) / 3, 0, 1) : 1; }
    el.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0) scale(${s.toFixed(3)})`;
    el.style.opacity = o.toFixed(3); el.style.zIndex = i;
  }
  const top = clamp(Math.floor(t + .5) - 1, 0, shown.length - 1);
  if (top !== lastCap) {
    lastCap = top; const p = shown[top];
    $("#gnum").textContent = `${pad(top + 1, 3)} / ${shown.length}`; $("#gname").textContent = capSS(p.cap); $("#gday").textContent = p.day;
  }
}

// grid of everything, grouped by station
$("#gridbtn").addEventListener("click", () => {
  if (!$("#gridin").childElementCount) {
    let html = "", last = null;
    photos.forEach((p, i) => {
      if (p.cap !== last) { html += (last !== null ? "</div>" : "") + `<h4>${esc(p.cap)}${p.day ? " · " + esc(p.day) : ""}</h4><div class="row">`; last = p.cap; }
      html += `<button data-i="${i}" aria-label="${esc(p.cap)}"><img src="${esc(p.src)}" alt="" loading="lazy"></button>`;
    });
    $("#gridin").innerHTML = html + "</div>";
  }
  $("#grid").showModal();
});
$("#gridclose").addEventListener("click", () => $("#grid").close());
$("#gridin").addEventListener("click", e => { const b = e.target.closest("button"); if (b) openLb(photos.map((p, j) => ({ src: p.src, cap: p.cap, num: `${pad(j + 1, 3)} / ${photos.length}` })), +b.dataset.i); });

// ---------- lightbox ----------
const lb = { list: [], i: 0 };
function showLb() {
  const it = lb.list[lb.i]; $("#lbimg").src = it.src; $("#lbcap").textContent = capSS(it.cap); $("#lbnum").textContent = it.num || "";
  [lb.i - 1, lb.i + 1].forEach(j => { const n = lb.list[(j + lb.list.length) % lb.list.length]; if (n) new Image().src = n.src; });
  $("#lbprev").hidden = $("#lbnext").hidden = lb.list.length < 2;
}
function openLb(list, i) { lb.list = list; lb.i = i; showLb(); if (!$("#lb").open) { lb.back = document.activeElement; $("#lb").showModal(); } }
$("#lb").addEventListener("close", () => lb.back?.focus?.({ preventScroll: true }));
const stepLb = k => { lb.i = (lb.i + k + lb.list.length) % lb.list.length; showLb(); };
$("#lbprev").addEventListener("click", () => stepLb(-1));
$("#lbnext").addEventListener("click", () => stepLb(1));
$("#lbclose").addEventListener("click", () => $("#lb").close());
$("#lb").addEventListener("click", e => { if (e.target === $("#lb") || e.target.tagName === "FIGURE") $("#lb").close(); });
$("#lb").addEventListener("keydown", e => { if (e.key === "ArrowLeft") stepLb(-1); if (e.key === "ArrowRight") stepLb(1); });
let sx = null;
$("#lb").addEventListener("pointerdown", e => sx = e.clientX);
$("#lb").addEventListener("pointerup", e => { if (sx !== null && Math.abs(e.clientX - sx) > 50) stepLb(e.clientX < sx ? 1 : -1); sx = null; });

// ---------- the loop ----------
const nav = $(".nav");
// custom cursor (mouse only): a red square that says what a click will do
const curEl = $("#cur"), fine = matchMedia("(pointer: fine)").matches;
const curPos = { x: -100, y: -100, tx: -100, ty: -100 };
const curLabel = t => {
  if (!t) return "";
  if (t.closest(".ph, .thumbs button, .gridin button")) return "Open";
  if (t.closest(".map .hit")) return "Jump here";
  if (t.closest("#lb img, #lb figure")) return "Close";
  if (t.closest("#days button, .daylist button")) return "Go";
  if (t.closest("#ridertog")) return "Swap rider";
  if (t.closest("a[href='#ride'], .cue")) return "Ride ↓";
  if (t.closest("a[href='#photos']")) return "Photos ↓";
  if (t.closest("a[href='#top']")) return "Top ↑";
  if (t.closest("a, button, summary")) return "Click";
  if (t.closest(".map")) return "Scroll to ride";
  if (t.closest(".landing")) return "Scroll ↓";
  if (t.closest("#tk") && lastTq >= .84) return tkFold.want ? "Unfold" : "Fold it up";
  if (t.closest(".tstage")) return "Scroll to flatten";
  return "";
};
if (fine && !calm) {
  document.documentElement.classList.add("cur-on");
  addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; curPos.tx = e.clientX; curPos.ty = e.clientY; }, { passive: true });
  addEventListener("pointerover", e => { const l = curLabel(e.target); curEl.querySelector("b").textContent = l; curEl.classList.toggle("lbl", !!l); }, { passive: true });
  addEventListener("pointerdown", () => curEl.classList.add("down"));
  addEventListener("pointerup", () => curEl.classList.remove("down"));
  document.addEventListener("mouseleave", () => { curPos.tx = curPos.ty = -100; });
  // the browser's own cursor comes back over open dialogs, which sit in the top layer above ours
  for (const d of $$("dialog")) { new MutationObserver(() => document.documentElement.classList.toggle("cur-on", !$("dialog[open]"))).observe(d, { attributes: true, attributeFilter: ["open"] }); }
}
let lastY = scrollY, lastT = performance.now(), vel = 0;
function frame(now) {
  const y = scrollY, dt = Math.max(1, now - lastT);
  vel = lerp(vel, (y - lastY) / dt, .2); if (Math.abs(vel) < .001) vel = 0;
  lastY = y; lastT = now;
  if (fine && !calm) { curPos.x = lerp(curPos.x, curPos.tx, .35); curPos.y = lerp(curPos.y, curPos.ty, .35); curEl.style.setProperty("--x", curPos.x.toFixed(1) + "px"); curEl.style.setProperty("--y", curPos.y.toFixed(1) + "px"); }
  drawLanding(y, vel);
  const rr = $("#ride").getBoundingClientRect();
  if (rr.bottom > 0 && rr.top < innerHeight) drawRide(now);
  drawTicket();
  tiltTicket();
  drawGallery(vel);
  const t = $("#ticket").getBoundingClientRect().top, fb = $(".foot").getBoundingClientRect().bottom;
  nav.classList.toggle("dark", t < 30 && fb > 30);
  requestAnimationFrame(frame);
}
function layout() { sizeGallery(); measure(); }
let rt; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { const ph = ribbon.getAttribute("viewBox").startsWith("0 0 700"); if (ph !== phone()) buildRibbon(); layout(); }, 120); });
layout();
addEventListener("load", layout);
document.fonts?.ready.then(layout);
requestAnimationFrame(frame);
})();

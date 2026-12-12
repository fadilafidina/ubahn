{
const CITIES = window.CITIES, DAYS = window.DAYS, NOTES = window.NOTES || {};
const NS = "http://www.w3.org/2000/svg";
const K = 10000; // projection scale: user units per degree
const $ = s => document.querySelector(s);
const svg = $("#map");
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const el = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

// Rough.js if it loaded, else plain paths so the map still draws.
const rc = window.rough ? window.rough.svg(svg) : null;
const curve = (pts, o) => {
  if (rc) return rc.curve(pts, o);
  const p = el("path", { d: "M" + pts.map(q => q.join(",")).join("L"), fill: "none", stroke: o.stroke, "stroke-width": o.strokeWidth });
  if (o.strokeLineDash) p.setAttribute("stroke-dasharray", o.strokeLineDash.join(" "));
  const g = el("g"); g.appendChild(p); return g;
};
const circle = (x, y, d, o) => rc ? rc.circle(x, y, d, o) : el("circle", { cx: x, cy: y, r: d / 2, fill: o.fill || "none", stroke: o.stroke, "stroke-width": o.strokeWidth });

let city = "berlin", day = "all", vb = null, cityData, xy = {}, adj = {}, legCache = {};
const ink = () => getComputedStyle(svg).color;
const paper = () => getComputedStyle(document.documentElement).getPropertyValue("--paper").trim() || "#fff";

// ---------- data helpers ----------
const norm = s => typeof s === "string" ? { id: s } : s;
const ids = d => d.stops.map(norm).filter(s => s.id).map(s => s.id);
const dayNum = d => DAYS.indexOf(d) + 1;
const cityDays = () => DAYS.filter(d => d.city === city);
const selDays = () => day === "all" ? cityDays() : cityDays().filter(d => d.id === day);
const lineOf = n => cityData.lines[n];
const linesOf = id => Object.entries(cityData.lines).filter(([, l]) => l.st.includes(id))
  .map(([n, l]) => ({ n: l.label || n, c: l.c, s: !!l.s })).sort((a, b) => a.s - b.s)
  .filter((l, i, a) => a.findIndex(m => m.n === l.n) === i);
const visitedIn = days => [...new Set(days.flatMap(d => d.stops.map(norm).filter(s => s.id && !s.pass).map(s => s.id)))];
const daysAt = id => cityDays().filter(d => ids(d).includes(id));
const chips = id => linesOf(id).map(l => `<span class="chip ${esc(l.n)}" style="background:${esc(l.c)}">${esc(l.n)}</span>`).join("");
const noteFor = id => {
  const n = { ...(NOTES[`${city}/${id}`] || {}) };
  const g = cityDays().flatMap(d => d.stops.map(norm)).find(x => x.id === id && x.note);
  if (!n.note && g) n.note = g.note;
  return n;
};
const photosOf = id => noteFor(id).photos || [];
const factOf = id => (window.FACTS || {})[`${city}/${id}`];

// ---------- routing: which line(s) got me from one stop to the next ----------
function buildGraph() {
  adj = {}; legCache = {};
  for (const [n, l] of Object.entries(cityData.lines)) for (let i = 0; i < l.st.length - 1; i++) {
    const a = l.st[i], b = l.st[i + 1];
    (adj[a] ??= []).push({ to: b, line: n }); (adj[b] ??= []).push({ to: a, line: n });
  }
}
// Fewest changes first, then fewest stops. Returns [{line, chain:[ids]}].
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
  if (!end) return [{ line: null, chain: [a, b] }]; // no track between them: straight hop
  const steps = []; let k = end;
  while (k && !k.endsWith("|")) { const [s, ln] = k.split("|"); steps.unshift({ s, ln }); k = prev[k]; }
  const legs = []; let from = a;
  for (const { s, ln } of steps) {
    const last = legs.at(-1);
    if (last && last.line === ln) last.chain.push(s); else legs.push({ line: ln, chain: [from, s] });
    from = s;
  }
  return legs;
}
function dayHops(d) {
  if (legCache[d.id]) return legCache[d.id];
  const st = d.stops.map(norm).filter(s => s.id), hops = [];
  for (let i = 1; i < st.length; i++) if (st[i].id !== st[i - 1].id)
    hops.push({ to: st[i], legs: cityData.walk ? [{ line: null, chain: [st[i - 1].id, st[i].id] }] : route(st[i - 1].id, st[i].id) });
  return legCache[d.id] = { start: st[0], hops };
}
const dayLegs = d => dayHops(d).hops.flatMap(h => h.legs);
const onRoute = days => new Set(days.flatMap(d => [ids(d)[0], ...dayLegs(d).flatMap(l => l.chain)]).filter(Boolean));

// ---------- map ----------
function setupCity() {
  cityData = CITIES[city];
  const all = Object.keys(cityData.stations);
  const lat0 = all.reduce((a, id) => a + cityData.stations[id][1], 0) / all.length;
  const cos = Math.cos(lat0 * Math.PI / 180);
  xy = {};
  for (const id of all) { const s = cityData.stations[id]; xy[id] = [s[2] * cos * K, -s[1] * K]; }
  // Not to scale: spread the crowded centre out and pull the far-flung stops in,
  // so stations a few hundred metres apart get room to breathe.
  const mine = DAYS.filter(d => d.city === city).flatMap(ids).filter(id => xy[id]);
  if (mine.length) {
    const cx = mine.reduce((a, id) => a + xy[id][0], 0) / mine.length, cy = mine.reduce((a, id) => a + xy[id][1], 0) / mine.length;
    const R0 = 900, P = .42;
    for (const id of all) {
      const dx = xy[id][0] - cx, dy = xy[id][1] - cy, r = Math.hypot(dx, dy);
      if (!r) continue;
      const k = R0 * Math.pow(r / R0, P) / r;
      xy[id] = [cx + dx * k * 1.6, cy + dy * k * 1.6];
    }
  }
  buildGraph();
  svg.innerHTML = "";
  svg.innerHTML = `<defs><filter id="stk" x="-50%" y="-50%" width="200%" height="200%"><feDropShadow dx="0" dy=".8" stdDeviation="1" flood-color="#5a4020" flood-opacity=".35"/></filter></defs>`;
  svg.append(el("g", { id: "legs" }), el("g", { id: "dyn" }), el("g", { id: "walker" }));
}
function drawLegs() {
  const g = $("#legs"); if (!g) return; g.innerHTML = "";
  const seen = new Set(), list = [];
  for (const d of cityDays()) {
    const active = day === "all" || d.id === day;
    for (const l of dayLegs(d)) list.push({ l, active });
  }
  list.sort((a, b) => a.active - b.active);
  for (const { l, active } of list) {
    const key = (l.line || "walk") + ":" + [...l.chain].sort().join(",");
    if (seen.has(key + active)) continue; seen.add(key + active);
    const L = l.line && lineOf(l.line);
    const p = tapeLine(l.chain.map(id => xy[id]), L);
    if (!active) p.setAttribute("class", "dim");
    g.appendChild(p);
  }
}
// Lines look like strips of pastel washi tape: a soft pastel band with a darker hairline edge
// and little white stitches down the middle. Walking bits stay a dotted pencil line.
const pastel = (hex, k = .45) => { const n = parseInt(hex.slice(1), 16), c = [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (255 - v) * k)); return `rgb(${c})`; };
function smoothPath(pts) {
  if (pts.length < 3) return "M" + pts.map(q => q.join(",")).join("L");
  let d = `M${pts[0]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${c1} ${c2} ${p2}`;
  }
  return d;
}
function tapeLine(pts, L) {
  const g = el("g"), d = smoothPath(pts);
  const mk = (stroke, w, extra = {}) => { const p = el("path", { d, fill: "none", stroke, "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", ...extra }); p.style.vectorEffect = "non-scaling-stroke"; g.appendChild(p); };
  if (!L) { mk(ink(), 2.2, { "stroke-dasharray": "2 7", opacity: .7 }); return g; }
  const w = L.s ? 9 : 12;
  mk(pastel(L.c, .15), w + 2.5, { opacity: .55 });
  mk(pastel(L.c, .5), w);
  mk("#fff", 1.6, { "stroke-dasharray": "5 6", opacity: .8 });
  return g;
}
function fitTo(list, padFrac = .16) {
  const p = list.map(id => xy[id]), xs = p.map(q => q[0]), ys = p.map(q => q[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const w = Math.max(x1 - x0, 260), h = Math.max(y1 - y0, 200), pw = w * padFrac + 260, ph = h * padFrac + 170;
  vb = { x: (x0 + x1) / 2 - w / 2 - pw, y: (y0 + y1) / 2 - h / 2 - ph, w: w + 2 * pw, h: h + 2 * ph };
  draw();
}
const fitMine = () => { const v = [...onRoute(selDays())]; fitTo(v.length ? v : Object.keys(cityData.stations)); };
const upp = () => { const r = svg.getBoundingClientRect(); return Math.max(vb.w / (r.width || 1), vb.h / (r.height || 1)); };
let raf = 0;
const draw = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); };

let hereId = null;
function render() {
  if (!vb) return;
  svg.setAttribute("viewBox", `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
  const u = upp(), dyn = $("#dyn"), INK = ink(), PAPER = paper();
  dyn.innerHTML = "";
  const all = cityDays(), sel = selDays();
  const visited = new Set(visitedIn(all)), routeAll = onRoute(all), today = onRoute(sel);
  const order = {}; if (day !== "all") { let k = 0; sel[0]?.stops.forEach(s => { s = norm(s); if (!s.pass && !s.unknown) k++; if (s.id && !s.pass) order[s.id] ??= k; }); }
  const labels = [];
  for (const id of routeAll) {
    const [x, y] = xy[id], name = cityData.stations[id][0], v = visited.has(id);
    const g = el("g", { class: "st" + (today.has(id) ? "" : " dim") });
    const tt = el("title"); tt.textContent = name; g.appendChild(tt);
    const col = linesOf(id)[0]?.c || INK;
    if (v) {
      g.setAttribute("tabindex", "0"); g.setAttribute("role", "button"); g.setAttribute("aria-label", name); g.dataset.id = id;
      // a round sticker: white rim, pastel fill in the line's colour, a soft shadow, a big readable number
      if (id === hereId) g.appendChild(el("circle", { class: "halo", cx: x, cy: y, r: 27 * u, fill: pastel(col, .35), opacity: .5 }));
      const st = el("g", { class: "ring", filter: "url(#stk)" });
      st.append(el("circle", { cx: x, cy: y, r: 18 * u, fill: "#fffdf8" }), el("circle", { cx: x, cy: y, r: 14.5 * u, fill: pastel(col, .35) }));
      g.appendChild(st);
      if (order[id]) {
        const t = el("text", { class: "num", x, y: y + 7.2 * u, "text-anchor": "middle", "font-size": 21 * u, "stroke-width": 0 });
        t.style.fill = "#2b2723"; t.textContent = order[id]; g.appendChild(t);
      }
    } else {
      // stations you only rolled through: a tiny pearl on the line
      g.appendChild(el("circle", { cx: x, cy: y, r: 4 * u, fill: "#fffdf8", stroke: pastel(col, .2), "stroke-width": 1.8 * u }));
    }
    if (v) labels.push({ g, x, y, name, v, fs: (v ? 19 : 14) * u, off: (v ? 23 : 7) * u, pri: (id === hereId ? -1 : 0) + (today.has(id) ? 0 : 2) + (v ? 0 : 4) });
    dyn.appendChild(g);
  }
  const placed = [...routeAll].map(id => { const [x, y] = xy[id], rr = (visited.has(id) ? 19 : 5) * u; return { x0: x - rr, x1: x + rr, y0: y - rr, y1: y + rr }; });
  const hit = r => placed.some(p => r.x0 < p.x1 && r.x1 > p.x0 && r.y0 < p.y1 && r.y1 > p.y0);
  for (const L of labels.sort((a, b) => a.pri - b.pri)) {
    const w = L.name.length * L.fs * .44, h = L.fs * .9, o = L.off;
    for (const [dx, dy, a] of [[o, -o * .4, "start"], [o, o * .4 + h * .8, "start"], [-o, -o * .4, "end"], [-o, o * .4 + h * .8, "end"], [0, -o - 2 * u, "middle"], [0, o + h, "middle"]]) {
      const lx = a === "end" ? L.x + dx - w : a === "middle" ? L.x - w / 2 : L.x + dx;
      const r = { x0: lx, x1: lx + w, y0: L.y + dy - h, y1: L.y + dy + h * .2 };
      if (hit(r)) continue;
      placed.push(r);
      const t = el("text", { x: L.x + dx, y: L.y + dy, "text-anchor": a, "font-size": L.fs, "font-weight": 400, "stroke-width": 4 * u });
      if (!L.v) t.style.opacity = .65;
      t.textContent = L.name; L.g.appendChild(t);
      break;
    }
  }
  placeWalker();
}

// pan with a drag; zoom with a pinch or ctrl/cmd + wheel
const pts = new Map(); let down = null, moved = 0, pinch = 0;
svg.addEventListener("pointerdown", e => {
  pts.set(e.pointerId, [e.clientX, e.clientY]); svg.setPointerCapture(e.pointerId);
  down = { id: e.target.closest?.(".st")?.dataset.id }; moved = 0;
  if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a[0] - b[0], a[1] - b[1]); }
  svg.classList.add("drag");
});
svg.addEventListener("pointermove", e => {
  if (!pts.has(e.pointerId)) return;
  const prev = pts.get(e.pointerId), u = upp();
  pts.set(e.pointerId, [e.clientX, e.clientY]);
  if (pts.size === 2) {
    const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (pinch) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, pinch / d);
    pinch = d; moved += 10; return;
  }
  const dx = e.clientX - prev[0], dy = e.clientY - prev[1];
  moved += Math.abs(dx) + Math.abs(dy);
  vb.x -= dx * u; vb.y -= dy * u; draw();
});
const end = e => {
  pts.delete(e.pointerId); pinch = 0;
  if (!pts.size) { svg.classList.remove("drag"); if (moved < 6 && down?.id) stationClick(down.id); down = null; }
};
svg.addEventListener("pointerup", end);
svg.addEventListener("pointercancel", end);
function zoomAt(cx, cy, f) {
  const r = svg.getBoundingClientRect(), u = upp();
  const ox = (r.width - vb.w / u) / 2, oy = (r.height - vb.h / u) / 2;
  const px = vb.x + (cx - r.left - ox) * u, py = vb.y + (cy - r.top - oy) * u;
  const nw = Math.min(Math.max(vb.w * f, 200), 60000), k = nw / vb.w;
  vb = { x: px - (px - vb.x) * k, y: py - (py - vb.y) * k, w: nw, h: vb.h * k };
  draw();
}
svg.addEventListener("wheel", e => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); zoomAt(e.clientX, e.clientY, Math.exp(e.deltaY * .01)); }, { passive: false });
svg.addEventListener("keydown", e => { const id = e.target.dataset?.id; if (id && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); stationClick(id); } });

// ---------- the rider: a little train or the tiled bird ----------
// ride = { seq:[{id,line,stop}], stops:[seq index of each card], pos, dir, line }
let ride = null, phase = 0, lastP = 0;
let rider = "bird";
rider = "bird"; // the hooded crow is the only rider now (no train)
function riderSprite() {
  const g = $("#walker"); if (!g) return; g.innerHTML = "";
  if (rider === "train") {
    g.innerHTML = `
      <rect x="-25" y="-6" width="52" height="15" rx="7" fill="rgba(0,0,0,.18)"/>
      <rect x="-26" y="-8" width="25" height="16" rx="4" fill="#f2c200" stroke="#1b1a18" stroke-width="1.4"/>
      <path d="M1 -8 H17 C24 -8 27 -4 27 0 C27 4 24 8 17 8 H1 Z" fill="#f2c200" stroke="#1b1a18" stroke-width="1.4"/>
      <path d="M-23 0 H-4 M4 0 H17" stroke="#c99f00" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M20 -6 C25 -4 25 4 20 6" fill="none" stroke="#1d1f22" stroke-width="3" stroke-linecap="round"/>
      <rect x="-1.5" y="-4" width="3" height="8" fill="#1b1a18"/>
      <circle class="badge" cx="9" cy="0" r="3.4" fill="#fff" stroke="#1b1a18" stroke-width="1"/>`;
  } else {
    // a real hooded crow (Nebelkrähe), cut out of a photo; it faces left, feet at 0,0
    g.innerHTML = `<ellipse cx="0" cy="0" rx="11" ry="2.6" fill="rgba(0,0,0,.2)"/>
      <g class="hop"><image href="cutouts/crow.png" x="-19" y="-41" width="38" height="42" style="filter:drop-shadow(0 0 1.2px #fff) drop-shadow(0 0 .6px #fff)"/></g>`;
  }
}
let moving = 0;
// The station card floats beside the rider (never on top of it), on whichever side has room.
let cardSide = 1;
let cardWanted = false;
function hideCard() { cardWanted = false; $("#cards")?.classList.add("away"); }
function wantCard() { cardWanted = true; maybeShowCard(); }
function settled() { const r = camRaf; camRaf = 0; maybeShowCard(); camRaf = r; }
function maybeShowCard() {
  if (!cardWanted || camRaf || tween) return;
  cardWanted = false; placeCard(true); $("#cards")?.classList.remove("away");
}
function placeCard(force) {
  const c = $("#cards"), board = $(".board");
  if (!c || !board) return;
  if (!force && !c.classList.contains("overview")) return;
  if (c.classList.contains("overview") || !ride || !vb) { c.style.left = c.style.top = ""; return; }
  const B = board.getBoundingClientRect(), R = svg.getBoundingClientRect();
  const sx = R.left - B.left + (ride.pos[0] - vb.x) / vb.w * R.width, sy = R.top - B.top + (ride.pos[1] - vb.y) / vb.h * R.height;
  const tools = $(".maptools"), cw = c.offsetWidth, ch = c.offsetHeight, m = 16, gap = 84, bottom = (tools ? tools.getBoundingClientRect().top - B.top : B.height - 60) - 10;
  if (B.width < 700) { c.style.left = m + "px"; c.style.top = Math.max(m, bottom - ch) + "px"; return; }
  const fits = side => side > 0 ? sx + gap + cw <= B.width - m : sx - gap - cw >= m;
  if (!fits(cardSide) && fits(-cardSide)) cardSide = -cardSide;
  let x = cardSide > 0 ? sx + gap : sx - gap - cw;
  x = Math.max(m, Math.min(B.width - m - cw, x));
  const y = Math.max(m, Math.min(bottom - ch, sy - ch * .35));
  c.style.left = x.toFixed(1) + "px"; c.style.top = y.toFixed(1) + "px";
}
addEventListener("resize", () => placeCard(true));
function placeWalker() {
  const g = $("#walker"); if (!g) return;
  if (!ride) { g.style.display = "none"; return; }
  g.style.display = "";
  const u = upp(), [dx, dy] = ride.dir, go = performance.now() < moving;
  if (rider === "train") {
    g.setAttribute("transform", `translate(${ride.pos[0]} ${ride.pos[1]}) rotate(${Math.atan2(dy, dx) * 180 / Math.PI}) scale(${u * 1.15})`);
    const L = ride.line && lineOf(ride.line);
    g.querySelector(".badge")?.setAttribute("fill", L ? L.c : "#fff");
  } else {
    const t = performance.now(), hop = go ? Math.abs(Math.sin(t / 105)) * 9 : 0, flip = dx > 0 ? -1 : 1; // photo faces left
    g.setAttribute("transform", `translate(${ride.pos[0]} ${ride.pos[1]}) scale(${u * 1.3 * flip} ${u * 1.3})`);
    g.querySelector(".hop")?.setAttribute("transform", `translate(0 ${-hop}) rotate(${go ? Math.sin(t / 210) * 9 : 0} 0 -4)`);
  }
}
function buildRide(d) {
  const { start, hops } = dayHops(d);
  if (!start) return null;
  const seq = [{ id: start.id, line: null, stop: start }];
  for (const h of hops) {
    const items = h.legs.flatMap(l => l.chain.slice(1).map(id => ({ id, line: l.line })));
    items.forEach((it, j) => seq.push({ ...it, stop: j === items.length - 1 ? h.to : null }));
  }
  const stops = seq.map((s, i) => s.stop ? i : -1).filter(i => i >= 0);
  const a = xy[seq[0].id], b = xy[(seq[1] || seq[0]).id];
  return { seq, stops, pos: [...a], dir: [b[0] - a[0] || 1, b[1] - a[1]], line: seq[1]?.line };
}
// p runs 0 .. stops.length-1: whole numbers sit on a stop, fractions are between stops
let showing = -1;
function setProgress(p) {
  if (!ride) return;
  const n = ride.stops.length - 1;
  p = Math.max(0, Math.min(n, p));
  const k = Math.min(Math.floor(p), Math.max(n - 1, 0)), f = n ? p - k : 0;
  const i0 = ride.stops[k], i1 = ride.stops[Math.min(k + 1, n)];
  const segs = []; let total = 0;
  for (let i = i0; i < i1; i++) { const a = xy[ride.seq[i].id], b = xy[ride.seq[i + 1].id], len = Math.hypot(b[0] - a[0], b[1] - a[1]); segs.push({ a, b, len, line: ride.seq[i + 1].line }); total += len; }
  let want = f * total;
  if (!segs.length) ride.pos = [...xy[ride.seq[i0].id]];
  for (const s of segs) {
    if (want <= s.len || s === segs.at(-1)) {
      const t = s.len ? Math.min(want / s.len, 1) : 0;
      ride.pos = [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
      if (s.len) ride.dir = [s.b[0] - s.a[0], s.b[1] - s.a[1]];
      ride.line = s.line; break;
    }
    want -= s.len;
  }
  follow(k, f);
  phase += Math.abs(p - lastP) * 9; lastP = p; moving = performance.now() + 160;
  const near = Math.round(p), id = ride.seq[ride.stops[near]].id;
  if (near !== showing) {
    showing = near;
    document.querySelectorAll(".scard[data-k]").forEach(c => c.classList.toggle("on", +c.dataset.k === near));
    const cnt = $("#count"); if (cnt) cnt.textContent = `${near + 1} of ${ride.stops.length}`;
    $("#back").disabled = false; $("#fwd").textContent = near === ride.stops.length - 1 ? "Next day →" : "→";
  }
  if (id !== hereId) { hereId = id; draw(); } else placeWalker();
}
// camera: frame the hop being ridden (previous stop to next stop), centred on the rider
let follow_on = true;
// Follow camera. It frames the whole trip in progress (from where the ride started to the stop it is heading for),
// so nothing changes shape when the rider passes or reaches a station, and it glides towards that framing
// with exponential smoothing instead of snapping.
let camGoal = null, camRaf = 0, camT = 0;
function follow(k) {
  if (!follow_on || !ride) return;
  const n = ride.stops.length - 1, [lo, hi] = ride.span || [k, k + 1];
  const a = ride.stops[Math.max(0, Math.min(n, lo))], b = ride.stops[Math.max(0, Math.min(n, hi))];
  const pts = ride.seq.slice(Math.min(a, b), Math.max(a, b) + 1).map(s => xy[s.id]);
  const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
  const r = svg.getBoundingClientRect(), asp = (r.height || 1) / (r.width || 1);
  let w = Math.max(Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) / asp, 260) * 1.35 + 160;
  w = Math.min(w, 3200);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2 * .35 + ride.pos[0] * .65, cy = (Math.min(...ys) + Math.max(...ys)) / 2 * .35 + ride.pos[1] * .65;
  // on phones the day tabs sit at the top and the card at the bottom: keep the rider in the open band between them
  camGoal = r.width < 700 ? { cx: ride.pos[0], cy: ride.pos[1] + w * asp * .16, w, asp } : { cx, cy, w, asp };
  if (!vb || calm.matches) { setCam(camGoal); return; }
  if (!camRaf) { camT = 0; camRaf = requestAnimationFrame(camStep); }
}
function setCam(g) { vb = { x: g.cx - g.w / 2, y: g.cy - g.w * g.asp / 2, w: g.w, h: g.w * g.asp }; draw(); }
function camStep(now) {
  const dt = camT ? Math.min(now - camT, 64) : 16; camT = now;
  if (!camGoal || !follow_on) { camRaf = 0; return; }
  const g = camGoal, k = 1 - Math.exp(-dt / 260);
  const cw = vb.w, ccx = vb.x + vb.w / 2, ccy = vb.y + vb.h / 2;
  const w = Math.exp(Math.log(cw) + (Math.log(g.w) - Math.log(cw)) * k);
  const cx = ccx + (g.cx - ccx) * k, cy = ccy + (g.cy - ccy) * k;
  const off = Math.hypot(g.cx - cx, g.cy - cy) / g.w, zoom = Math.abs(g.w / w - 1);
  const done = off < .001 && zoom < .001;
  setCam(done ? g : { cx, cy, w, asp: g.asp });
  camRaf = done ? 0 : requestAnimationFrame(camStep);
  if (off < .02 && zoom < .02) settled();
}
function startRide() {
  const d = cityDays().find(x => x.id === day);
  cancelAnimationFrame(tween);
  ride = d ? buildRide(d) : null; hereId = null; lastP = 0; showing = -1;
  const cnt = $("#count"); if (cnt) cnt.textContent = ""; $("#fwd").textContent = "→";
  riderSprite();
  if (ride) { setProgress(0); wantCard(); } else placeCard(true);
}
function setRider(r) {
  rider = r; try { localStorage.setItem("ubahn-rider", r); } catch { }
  document.querySelectorAll("[data-rider]").forEach(b => b.setAttribute("aria-pressed", b.dataset.rider === r));
  riderSprite(); placeWalker();
}
document.querySelectorAll("[data-rider]").forEach(b => b.addEventListener("click", () => setRider(b.dataset.rider)));

// ← → glide the rider from stop to stop; one station card shows at a time
const cardsEl = $("#cards");
let tween = 0;
function goToStop(k) {
  if (!ride) return;
  cancelAnimationFrame(tween);
  const from = lastP, to = k, dist = Math.abs(to - from);
  ride.span = [Math.floor(Math.min(from, to)), Math.ceil(Math.max(from, to))];
  if (calm.matches || !dist) { setProgress(to); wantCard(); return; }
  hideCard();
  const dur = Math.min(900 + dist * 550, 3000), t0 = performance.now();
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; // ease in and out (cubic)
  const step = now => {
    const t = Math.min((now - t0) / dur, 1);
    setProgress(from + (to - from) * ease(t));
    if (t < 1) tween = requestAnimationFrame(step); else { tween = 0; moving = 0; placeWalker(); wantCard(); }
  };
  tween = requestAnimationFrame(step);
}
function stationClick(id) {
  if (ride) { const k = ride.stops.findIndex(i => ride.seq[i].id === id && !ride.seq[i].stop.pass); if (k >= 0) { goToStop(k); return; } }
  openCard(id);
}

// ---------- notepad + stop cards ----------
function shotsHTML(id, list) {
  const ph = list.length ? list : [null];
  return ph.map((p, i) => `<button class="pola" data-open="${esc(id)}" style="--r:${[-2.5, 2, -1, 3][i % 4]}deg"><span class="tape ${["", "b", "c"][i % 3]}"></span><div class="ph${p ? " has" : ""}">${p ? `<img src="${esc(p)}" alt="" loading="lazy">` : "photo goes here"}</div></button>`).join("");
}
function renderPad() {
  const ds = cityDays(), sel = selDays();
  $("#cityname").textContent = cityData.name;
  $("#blurb").textContent = cityData.blurb;
  $("#days").innerHTML = [`<button class="day" data-day="all" aria-pressed="${day === "all"}">All days</button>`]
    .concat(ds.map(d => `<button class="day" data-day="${esc(d.id)}" aria-pressed="${day === d.id}">${esc(d.title || "Day " + dayNum(d))}</button>`)).join("");
  $("#daytitle").textContent = day === "all" ? `${visitedIn(ds).length} stops over ${ds.length} day${ds.length === 1 ? "" : "s"}. Pick a day to ride it.` : `Day ${dayNum(sel[0])}${sel[0].date ? " · " + sel[0].date : ""}. Press → to ride.`;
  $("#samplenote").hidden = !ds.some(d => d.sample);
  $("#prev").disabled = $("#next").disabled = ds.length === 0;

  if (day === "all") {
    cardsEl.className = "cards overview";
    cardsEl.innerHTML = ds.map(d => `<li class="scard"><span class="no">Day ${dayNum(d)}</span><h3 data-day="${esc(d.id)}">${esc(d.title || "Day " + dayNum(d))}</h3>
      <p>${d.stops.map(norm).filter(s => s.id && !s.pass).map(s => esc(cityData.stations[s.id][0])).join(" · ")}</p>
      <button class="btn ghost day" data-day="${esc(d.id)}">Ride this day →</button></li>`).join("");
  } else {
    cardsEl.className = "cards";
    let k = 0, n = 0;
    const shown = new Set();
    cardsEl.innerHTML = sel[0].stops.map(norm).map(s => {
      if (s.unknown) return `<li class="scard unk"><span class="tag">a stop I can't name yet</span><h3>${esc(s.label)}</h3></li>`;
      if (s.pass) { k++; const seen = shown.has(s.id); shown.add(s.id); return `<li class="scard via" data-k="${k}"><span class="tag">rode through</span><h3>${esc(cityData.stations[s.id][0])}</h3>${!seen && factOf(s.id) ? `<aside class="fact"><b>fun fact</b>${esc(factOf(s.id))}</aside>` : ""}</li>`; }
      n++; const kk = k++, again = shown.has(s.id); shown.add(s.id);
      const nt = noteFor(s.id), ph = again ? [] : photosOf(s.id);
      return `<li class="scard" data-k="${kk}"><span class="no">${n}</span><h3 data-open="${esc(s.id)}">${esc(cityData.stations[s.id][0])}</h3><div class="chips">${chips(s.id)}</div>
        ${!again && nt.note ? `<p class="nt">${esc(nt.note)}</p>` : again ? `<p class="nt">back again</p>` : ""}
        ${!again && factOf(s.id) ? `<aside class="fact"><b>fun fact</b>${esc(factOf(s.id))}</aside>` : ""}
        ${again ? "" : `<div class="shots">${shotsHTML(s.id, ph)}</div>`}</li>`;
    }).join("");
    // the pass-through cards were numbered one too high above; renumber in order
    let j = 0; cardsEl.querySelectorAll(".scard:not(.unk)").forEach(c => { c.dataset.k = j++; });
  }

  // polaroid strip at the bottom
  const stops = visitedIn(ds);
  $("#striptitle").textContent = `Polaroids from ${cityData.name}. Drag them around; tap one to open it.`;
  $("#polas").innerHTML = stops.map((id, i) => {
    const ph = photosOf(id)[0], r = ((i * 37) % 7 - 3) * .8;
    return `<button class="pola" data-id="${esc(id)}" style="--r:${r}deg"><span class="tape ${["", "b", "c"][i % 3]}"></span>
      <div class="ph${ph ? " has" : ""}">${ph ? `<img src="${esc(ph)}" alt="">` : "photo goes here"}</div>
      <div class="cap">${esc(cityData.stations[id][0])}</div>
      <div class="meta">${daysAt(id).map(d => esc(d.title || "Day " + dayNum(d))).join(", ")}</div></button>`;
  }).join("") + (window.UNSORTED || []).map((u, i) => [u, i]).filter(([u]) => u.city === city).map(([u, i]) => `
    <button class="pola" data-u="${i}" style="--r:${(i % 2 ? 3 : -3)}deg"><span class="tape c"></span>
      <div class="ph has"><img src="${esc(u.src)}" alt=""></div>
      <div class="cap">Where was this?</div><div class="meta">${esc(u.guess || "help me remember")}</div></button>`).join("");
  document.querySelectorAll(".polas .pola").forEach(p => draggable(p, `pola:${city}/${p.dataset.id || "u" + p.dataset.u}`));
  // keep landscape photos landscape: once a photo loads, the polaroid takes its shape and the table is re-laid
  document.querySelectorAll(".polas .ph img").forEach(im => {
    const mark = () => { im.closest(".pola").classList.toggle("land", im.naturalWidth > im.naturalHeight * 1.05); clearTimeout(scatter.t); scatter.t = setTimeout(scatter, 60); };
    im.complete && im.naturalWidth ? mark() : im.addEventListener("load", mark, { once: true });
  });
  scatter();
}
// lay the polaroids out loosely, like they were tipped onto the page
function scatter() {
  const box = $("#polas"), ps = [...box.querySelectorAll(".pola")];
  if (!ps.length) return;
  const W = box.clientWidth, pw = Math.min(180, W * .4);
  const rnd = i => { const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  let x = 0, y = 10, rowH = 0, row = 0;
  ps.forEach((p, i) => {
    const w = p.classList.contains("land") ? pw * 1.45 : pw;
    if (x > 0 && x + w > W) { x = 0; y += rowH * .97; rowH = 0; row++; }
    const px = Math.max(0, Math.min(W - w, x + (row % 2 ? 22 : 0) + (rnd(i) - .5) * 18));
    const py = y + (rnd(i + 99) - .5) * 34;
    p.style.width = w + "px"; p.style.left = px + "px"; p.style.top = Math.max(0, py) + "px";
    p.style.setProperty("--r", ((rnd(i + 7) - .5) * 14).toFixed(1) + "deg");
    p.style.zIndex = 1 + Math.floor(rnd(i + 3) * ps.length);
    rowH = Math.max(rowH, p.offsetHeight || w * 1.45);
    x += w * .92 + 6;
  });
  box.style.height = y + rowH + 50 + "px";
  trinkets();
}
// Cute stickers stuck around the edges of the map (draggable, like everything else on the page).
const STICKERS = [
  ["heart", 9, 26, -12, `<svg viewBox="0 0 40 36"><path d="M20 34 C6 24 1 16 3 9 C5 2 15 0 20 8 C25 0 35 2 37 9 C39 16 34 24 20 34Z" fill="#f6b8c8" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><ellipse cx="11" cy="10" rx="4" ry="2.4" fill="#fff" opacity=".6" transform="rotate(-35 11 10)"/></svg>`],
  ["star", 92, 14, 14, `<svg viewBox="0 0 40 40"><path d="M20 2 L25 14 L38 15 L28 24 L31 37 L20 30 L9 37 L12 24 L2 15 L15 14Z" fill="#fbe08f" stroke="#fff" stroke-width="3" stroke-linejoin="round"/></svg>`],
  ["tower", 95, 52, 6, `<svg viewBox="0 0 40 90"><g stroke="#fff" stroke-width="3" stroke-linejoin="round"><path d="M18 4h4v22h-4z" fill="#b8c4e0"/><circle cx="20" cy="34" r="10" fill="#c9b8e6"/><path d="M17 44h6l3 44h-12z" fill="#b8c4e0"/></g><path d="M11 33h18" stroke="#fff" stroke-width="1.5"/></svg>`],
  ["flower", 72, 90, 0, `<svg viewBox="0 0 44 44"><g fill="#bfe3cf" stroke="#fff" stroke-width="2.5"><circle cx="22" cy="10" r="9"/><circle cx="34" cy="20" r="9"/><circle cx="29" cy="34" r="9"/><circle cx="15" cy="34" r="9"/><circle cx="10" cy="20" r="9"/></g><circle cx="22" cy="23" r="7" fill="#fbe08f" stroke="#fff" stroke-width="2.5"/></svg>`],
  ["sparkle", 55, 6, 0, `<svg viewBox="0 0 40 40"><path d="M20 1 C22 14 26 18 39 20 C26 22 22 26 20 39 C18 26 14 22 1 20 C14 18 18 14 20 1Z" fill="#c9b8e6" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg>`],
  ["cloud", 4, 62, -6, `<svg viewBox="0 0 90 50"><path d="M20 44 C6 44 3 30 13 25 C11 12 28 8 34 16 C38 4 60 4 63 18 C76 14 86 26 79 35 C84 44 74 46 70 44Z" fill="#cfe4f6" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><text x="44" y="35" text-anchor="middle" font-family="Dila, cursive" font-size="15" fill="#5a6f86">berlin</text></svg>`],
  ["pretzel", 86, 78, 18, `<svg viewBox="0 0 60 50"><path d="M30 44 C10 44 4 30 10 18 C16 6 30 8 30 22 C30 8 44 6 50 18 C56 30 50 44 30 44 M14 36 L46 20 M46 36 L14 20" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/><path d="M30 44 C10 44 4 30 10 18 C16 6 30 8 30 22 C30 8 44 6 50 18 C56 30 50 44 30 44 M14 36 L46 20 M46 36 L14 20" fill="none" stroke="#e8b98a" stroke-width="6" stroke-linecap="round"/><g fill="#fff"><circle cx="20" cy="14" r="1.3"/><circle cx="42" cy="14" r="1.3"/><circle cx="30" cy="40" r="1.3"/></g></svg>`],
  ["smile", 30, 93, 8, `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="#fbe08f" stroke="#fff" stroke-width="3"/><circle cx="14" cy="16" r="2" fill="#5b4a2a"/><circle cx="26" cy="16" r="2" fill="#5b4a2a"/><path d="M12 23 C15 29 25 29 28 23" fill="none" stroke="#5b4a2a" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="23" r="2.5" fill="#f6b8c8"/><circle cx="30" cy="23" r="2.5" fill="#f6b8c8"/></svg>`],
];
function mapStickers() {
  const b = $(".board"); if (!b || $(".mapstickers")) return;
  const box = document.createElement("div"); box.className = "mapstickers"; box.setAttribute("aria-hidden", "true");
  box.innerHTML = STICKERS.map(([k, x, y, r, svgS]) => `<div class="msticker s-${k}" style="left:${x}%;top:${y}%;--r:${r}deg">${svgS}</div>`).join("");
  b.querySelector(".mapcol").after(box);
  box.querySelectorAll(".msticker").forEach((n, i) => draggable(n, "msticker:" + STICKERS[i][0]));
}
// metal trinkets scattered over the table: stars, paper clips, keys and a safety pin. All draggable.
const METAL = `<defs>
  <linearGradient id="silver" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f4f2"/><stop offset=".35" stop-color="#a9acaf"/><stop offset=".55" stop-color="#e6e7e8"/><stop offset="1" stop-color="#7d8186"/></linearGradient>
  <linearGradient id="brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7e3a3"/><stop offset=".4" stop-color="#b8892f"/><stop offset=".6" stop-color="#e9c96e"/><stop offset="1" stop-color="#8a6420"/></linearGradient>
  <linearGradient id="copper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6c6a0"/><stop offset=".45" stop-color="#b0623a"/><stop offset=".6" stop-color="#e09a6e"/><stop offset="1" stop-color="#7a3d22"/></linearGradient></defs>`;
const star = m => `<svg viewBox="-12 -12 24 24"><path d="M0 -11 L3.2 -3.6 L11 -3.4 L4.9 1.6 L7 9.4 L0 5 L-7 9.4 L-4.9 1.6 L-11 -3.4 L-3.2 -3.6 Z" fill="url(#${m})" stroke="rgba(60,50,30,.45)" stroke-width=".5"/><path d="M0 -11 L0 5 M-11 -3.4 L4.9 1.6 M11 -3.4 L-4.9 1.6" stroke="rgba(255,255,255,.35)" stroke-width=".4"/></svg>`;
const TRINKETS = {
  clip: `<svg viewBox="0 0 16 46"><path d="M5 40 V8 a3.2 3.2 0 0 1 6.4 0 V36 a5 5 0 0 1 -10 0 V12" fill="none" stroke="url(#silver)" stroke-width="1.8" stroke-linecap="round"/><path d="M5 40 V8 a3.2 3.2 0 0 1 6.4 0 V36 a5 5 0 0 1 -10 0 V12" fill="none" stroke="rgba(40,40,40,.35)" stroke-width=".3"/></svg>`,
  clipb: `<svg viewBox="0 0 16 46"><path d="M5 40 V8 a3.2 3.2 0 0 1 6.4 0 V36 a5 5 0 0 1 -10 0 V12" fill="none" stroke="url(#brass)" stroke-width="1.8" stroke-linecap="round"/></svg>`,
  star: star("silver"), starb: star("brass"), starc: star("copper"),
  key: `<svg viewBox="0 0 70 26"><circle cx="11" cy="13" r="9" fill="none" stroke="url(#brass)" stroke-width="4"/><circle cx="11" cy="13" r="3" fill="none" stroke="url(#brass)" stroke-width="1.5"/><rect x="19" y="11" width="44" height="4" rx="1.5" fill="url(#brass)"/><path d="M52 15 h4 v6 h-4 Z M58 15 h3 v8 h-3 Z" fill="url(#brass)"/><rect x="22" y="10" width="3" height="6" rx="1" fill="url(#brass)"/></svg>`,
  keys: `<svg viewBox="0 0 60 28"><circle cx="10" cy="14" r="7.5" fill="url(#silver)" stroke="rgba(60,60,60,.4)" stroke-width=".5"/><circle cx="10" cy="14" r="2.4" fill="#e9e3d6"/><path d="M17 11.5 H56 l-2 3 l2 3 H50 l-1.5 2 l-1.5 -2 l-1.5 2 l-1.5 -2 l-1.5 2 l-1.5 -2 H17 Z" fill="url(#silver)" stroke="rgba(60,60,60,.4)" stroke-width=".5"/></svg>`,
  pin: `<svg viewBox="0 0 64 16"><path d="M6 8 a4 4 0 0 1 4 -4 H52 M10 12 H52" fill="none" stroke="url(#silver)" stroke-width="1.4" stroke-linecap="round"/><path d="M2 8 a4 4 0 0 0 8 0 a4 4 0 0 0 -8 0" fill="none" stroke="url(#silver)" stroke-width="1.4"/><rect x="50" y="2" width="12" height="12" rx="3" fill="url(#silver)" stroke="rgba(60,60,60,.4)" stroke-width=".5"/></svg>`,
};
function trinkets() {
  const box = $("#polas"); if (!box) return;
  box.querySelectorAll(".trinket").forEach(t => t.remove());
  if (!$("#metaldefs")) document.body.insertAdjacentHTML("beforeend", `<svg id="metaldefs" width="0" height="0" style="position:absolute">${METAL}</svg>`);
  const W = box.clientWidth, H = box.clientHeight;
  const rnd = i => { const x = Math.sin(i * 91.17 + 3.7) * 24634.6345; return x - Math.floor(x); };
  const list = ["star", "key", "starb", "clip", "pin", "starc", "keys", "star", "clipb", "starb", "star", "clip"];
  const n = Math.min(list.length, Math.max(6, Math.round(W * H / 70000)));
  for (let i = 0; i < n; i++) {
    const k = list[i], t = document.createElement("div");
    t.className = "trinket t-" + k.replace(/[bc]$/, ""); t.innerHTML = TRINKETS[k]; t.setAttribute("aria-hidden", "true");
    t.style.left = (rnd(i) * (W - 70)).toFixed(0) + "px"; t.style.top = (rnd(i + 50) * (H - 60)).toFixed(0) + "px";
    t.style.setProperty("--r", ((rnd(i + 20) - .5) * 120).toFixed(0) + "deg");
    box.append(t); draggable(t, `trinket:${i}`);
  }
}
addEventListener("resize", () => { clearTimeout(scatter.t); scatter.t = setTimeout(scatter, 150); });

function openCard(id) {
  const s = cityData.stations[id], n = noteFor(id), photos = n.photos?.length ? n.photos : [null];
  $("#cardbody").innerHTML = `
    <div class="sign ${cityData.walk ? "walk" : ""}">${cityData.walk ? "" : `<span class="u">${linesOf(id).every(l => l.s) ? "S" : "U"}</span>`}${esc(s[0])}</div>
    <div class="lines">${chips(id)}</div>
    <p class="when">${daysAt(id).map(d => `Day ${dayNum(d)}${d.title ? " · " + esc(d.title) : ""}`).join("<br>")}</p>
    <p class="note">${n.note ? esc(n.note) : "A note about this stop goes here."}</p>
    ${factOf(id) ? `<aside class="fact"><b>fun fact</b>${esc(factOf(id))}</aside>` : ""}
    <div class="photos">${photos.map((p, i) => `<div class="pola" style="--r:${i % 2 ? 2 : -2}deg"><span class="tape ${i % 2 ? "b" : ""}"></span><div class="ph${p ? " has" : ""}" style="aspect-ratio:auto">${p ? `<img src="${esc(p)}" alt="">` : "photo goes here"}</div></div>`).join("")}</div>`;
  $("#dlg").showModal();
}
$("#close").addEventListener("click", () => $("#dlg").close());
$("#dlg").addEventListener("click", e => { if (e.target === $("#dlg")) $("#dlg").close(); });

document.addEventListener("click", e => {
  const d = e.target.closest("[data-day]"); if (d) { setDay(d.dataset.day); return; }
  const o = e.target.closest("[data-open]"); if (o) { openCard(o.dataset.open); return; }
  const s = e.target.closest(".polas .pola"); if (!s || s._moved > 4) return;
  if (s.dataset.u) { const u = window.UNSORTED[+s.dataset.u]; $("#cardbody").innerHTML = `<p class="note">Where was this?</p><p class="when">${esc(u.guess || "Not matched to a station yet.")}</p><div class="pola" style="--r:-1deg"><div class="ph has" style="aspect-ratio:auto"><img src="${esc(u.src)}" alt=""></div></div>`; $("#dlg").showModal(); return; }
  openCard(s.dataset.id);
});
function setDay(d) {
  day = d; drawLegs(); renderPad(); fitMine(); startRide();
  const top = $(".board").getBoundingClientRect().top + scrollY - 10;
  if (scrollY > top) scrollTo({ top, behavior: "auto" });
}
function stepDay(k) { const o = cityDays().map(d => d.id); if (!o.length) return; const i = o.indexOf(day); setDay(o[i < 0 ? 0 : (i + k + o.length) % o.length]); }
$("#prev").addEventListener("click", () => stepDay(-1));
$("#next").addEventListener("click", () => stepDay(1));
$("#fit").addEventListener("click", () => { follow_on = !follow_on; $("#fit").textContent = follow_on ? "Whole day" : "Follow"; if (follow_on && ride) setProgress(lastP); else fitMine(); });
document.addEventListener("keydown", e => {
  if ($("#dlg").open || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  e.preventDefault(); stepStop(e.key === "ArrowRight" ? 1 : -1);
});
function stepStop(dir) {
  if (!ride) { stepDay(dir); return; }
  const nxt = Math.round(lastP + dir * .51);
  if (nxt >= ride.stops.length) { stepDay(1); return; }
  if (nxt < 0) { stepDay(-1); return; }
  goToStop(nxt);
}
$("#back").addEventListener("click", () => stepStop(-1));
$("#fwd").addEventListener("click", () => stepStop(1));

// ---------- loose paper you can push around ----------
let pos = {}, zTop = 40;
try { pos = JSON.parse(localStorage.getItem("ubahn-pieces") || "{}"); } catch { }
const savePos = () => { try { localStorage.setItem("ubahn-pieces", JSON.stringify(pos)); } catch { } };
const applyPos = (n, key) => { const p = pos[key] || [0, 0]; n.style.setProperty("--dx", p[0] + "px"); n.style.setProperty("--dy", p[1] + "px"); };
function draggable(n, key) {
  n.dataset.key = key; applyPos(n, key);
  n.addEventListener("pointerdown", e => {
    if (e.button) return;
    n.setPointerCapture(e.pointerId);
    const st = [e.clientX, e.clientY], p0 = pos[key] || [0, 0];
    n._moved = 0; n.classList.add("grab"); n.style.zIndex = ++zTop;
    const mv = ev => {
      const dx = ev.clientX - st[0], dy = ev.clientY - st[1];
      n._moved = Math.max(n._moved, Math.abs(dx) + Math.abs(dy));
      if (n._moved > 4) { pos[key] = [p0[0] + dx, p0[1] + dy]; applyPos(n, key); }
    };
    const up = () => {
      n.classList.remove("grab");
      n.removeEventListener("pointermove", mv); n.removeEventListener("pointerup", up); n.removeEventListener("pointercancel", up);
      if (n._moved > 4) savePos();
    };
    n.addEventListener("pointermove", mv); n.addEventListener("pointerup", up); n.addEventListener("pointercancel", up);
  });
}
document.querySelectorAll(".piece").forEach(p => draggable(p, "piece:" + p.dataset.piece));
// Tidy up: everything glides back home instead of jumping.
$("#tidy").addEventListener("click", () => {
  document.body.classList.add("tidying");
  requestAnimationFrame(() => { pos = {}; savePos(); document.querySelectorAll("[data-key]").forEach(n => applyPos(n, n.dataset.key)); });
  clearTimeout(window._tidyT); window._tidyT = setTimeout(() => document.body.classList.remove("tidying"), 1300);
});
// Polaroids drift up into focus as they scroll into view.
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("seen"); seen.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
new MutationObserver(() => document.querySelectorAll(".polas .pola:not(.seen),.stations-head:not(.seen),.desk .piece:not(.seen),.hero:not(.seen)").forEach(n => seen.observe(n)))
  .observe(document.body, { childList: true, subtree: true });
document.querySelectorAll(".stations-head,.desk .piece,.hero").forEach(n => seen.observe(n));

$("#tk")?.remove();
mapStickers();

// ---------- city pages ----------
// The handwriting font's punctuation looks off, so anything set in it is written without punctuation
// and with plain Latin letters (Südkreuz becomes Sudkreuz, Straße becomes Strasse).
const HAND = ".sticky p,.maptools .hint,.pad .blurb,.daytitle,.pola .cap,.pola .meta,.card .when,.card .note,.scard .no,.scard .nt,.scard .tag,.sub,.ticket i,.overview p,.count,.fact b,.credit";
const unpunct = t => t.replace(/ß/g, "ss").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u2019']/g, "").replace(/[-\u2013\u2014\/]/g, " ").replace(/[.,;:!?\u2026\u00b7"\u201c\u201d()\[\]]/g, " ").replace(/ {2,}/g, " ").replace(/^ | $/gm, "");
function dehand(root = document.body) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    if (!n.parentElement?.closest(HAND)) continue;
    const t = unpunct(n.nodeValue);
    if (t !== n.nodeValue && t.trim()) n.nodeValue = /^\s/.test(n.nodeValue) ? " " + t : t;
  }
}
new MutationObserver(() => dehand()).observe(document.body, { childList: true, subtree: true, characterData: true });
dehand();
function go() {
  const h = location.hash.slice(1);
  city = CITIES[h] ? h : "berlin";
  setupCity();
  const first = cityDays().find(d => !d.sample) || cityDays()[0];
  day = first ? first.id : "all";
  drawLegs(); renderPad(); fitMine(); startRide();
}
window.addEventListener("hashchange", go);
const ro = new ResizeObserver(draw); ro.observe(svg);
setRider(rider);
go();
}

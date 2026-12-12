# PRD: U-Bahn Scrapbook

**Folder:** `~/src/ubahn-scrapbook` (git repo, `main`, nothing pushed yet)
**Status:** Draft v0.1, built as a placeholder with sample data
**Working title:** "U-Bahn scrapbook"

---

## 1. Summary

An interactive, scrapbook-style map of every U-Bahn station I visited in Berlin. (Leipzig and Dresden were dropped: Berlin only.)

The map is a hand-drawn version of the U-Bahn network, sketched in ink lines in each line's own colour. The stations I visited are stamped and labelled by hand, and each day's route is drawn as a pencil trail in the order I travelled. Clicking a station opens a notepad page with its photos (polaroids held on with washi tape), the day(s) I passed through, and a short note.

The look is clean and minimal, but it should feel like a real scrapbook: paper textures, notepad pages, paper cutouts, washi tape, and hand-drawn buttons that I draw myself.

## 2. Goals and non-goals

**Goals**
- One map you can explore: pan, zoom, tap a station, flip through the days.
- Show the order: Day 1 → Day N, each day's route as a numbered trail.
- Make the photos the payoff. Every visited station has a spot for one or more photos, shown as empty taped boxes until I add them.
- Hand-made feel everywhere: wobbly ink lines, handwriting labels, my own doodled buttons.
- A static site with no backend. Adding a day, a station or a photo means editing `data.js` and adding an image file.

**Non-goals (v1)**
- No accounts, comments, uploads to a server, or CMS.
- No exact geographic street map. The network is a sketch of the real U-Bahn, not a navigation map.
- No S-Bahn, tram or bus network in Berlin (unless I decide otherwise, see open questions).

## 3. Pages

| Page | What it shows |
|---|---|
| **Berlin** (home) | The hand-drawn U1–U9 network. Visited stations stamped. Day tabs on a notepad beside the map. |
| **Leipzig** (bonus) | Leipzig has no U-Bahn. This page uses the underground City-Tunnel S-Bahn stations (Hauptbahnhof, Markt, Wilhelm-Leuschner-Platz, Bayerischer Bahnhof) and anything else I add. |
| **Dresden** (on foot) | No transit, just the places we walked to, joined by a dotted footprint trail. |
| **Doodle pad** | A drawing page where I draw my own buttons (next day, close, city tabs, zoom). Saved doodles replace the default buttons. |

## 4. Interactions

- **City tabs** (folder tabs at the top): Berlin, Leipzig, Dresden. Each has its own link (`#berlin`, `#leipzig`, `#dresden`).
- **Day tabs** (sticky-note tabs on the notepad): "All days", then Day 1, Day 2, … Picking a day highlights that day's trail on the map and fades the rest.
- **Station list** (notepad page): the day's stations in order, as ticket stubs. Tap one to open its card.
- **Map**: drag to pan, scroll or pinch to zoom, "Fit my stations" and "Whole network" buttons.
- **Station card** (a taped notepad page): station sign, its lines, which day(s), note, photo slots.
- **Keyboard**: arrow keys step through days, Escape closes a card.

## 5. Design language

Reference: the Readymag "Paper Archive" template. Dark, quiet and editorial, with real paper objects on top.

- **Desk:** near-black ground (#131212) in both themes. Text is warm off-white.
- **Type:** Instrument Serif everywhere: huge stacked titles ("U-Bahn / Archive", "The / Stations"), uppercase serif nav. Work Sans only for small line badges and signage.
- **Paper:** the map and the notepad are paper sheets lying on the desk. Loose pieces (station clock, yellow U8 train front, Einzelfahrschein ticket, sticky note, washi tape) and every polaroid can be dragged; positions are saved in the browser, and "Tidy up" resets them.
- **Map:** only the track I actually rode, routed stop to stop with the right changes, in each line's colour, slightly hand-drawn (Rough.js).
- **Walker:** pick a day and a little figure (purple beanie, puffer, tote) walks the route. At each stop a polaroid with the photo and note pops up and the stop lights up on the notepad. Drawable on the doodle pad ("walker" slot).
- **Buttons:** thin outlined pills; replaceable by my own doodles.

## 6. Data model (`data.js`)

```js
CITIES.berlin.stations = { alex: ["Alexanderplatz", 52.5215, 13.4116], ... }
CITIES.berlin.lines    = { U2: { c: "#da421e", st: ["ruhleben", ..., "pankow"] }, ... }
DAYS  = [{ id: "d1", city: "berlin", date: "2026-…", title: "…", stops: ["alex", "rosalux", ...] }]
NOTES = { "berlin/alex": { note: "…", photos: ["photos/alex-1.jpg"] } }
DOODLES = { next: "<svg…>", close: "<svg…>" }  // committed hand-drawn buttons
```

## 7. Hosting

- **Now:** a private Claude artifact so I can click around while I collect photos.
- **Later:** GitHub Pages or Vercel on a `*.pancakes.zip` subdomain, like my other sites, with the shared Umami tag.

## 8. Milestones

1. ✅ Placeholder: network sketch, sample days, empty photo slots, doodle pad.
2. ✅ Real Berlin days, S-Bahn stops, ridden-routes-only map, walking figure, Paper Archive restyle.
3. Photos: add, crop, caption.
4. My hand-drawn buttons and any stickers/doodles.
5. Polish: stamp animation, mobile layout pass, launch on pancakes.zip.

## 9. Open questions

1. **Station list:** day by day, in order. One station per line is perfect; add a note for any that matter.
2. **Transfers:** do you want only the stations you got off at, or every station you passed through? (Passed-through could be drawn as a lighter trail.)
3. **Leipzig:** Leipzig has no U-Bahn. Were these the City-Tunnel S-Bahn stations, or something else (tram stops, the station at the Hbf)?
4. **Dresden:** should it get a page with a few walked places, or just a small note on the Leipzig page?
5. **Dates:** do you want real dates on each day, or just Day 1, Day 2…?
6. **Photos:** roughly how many per station? Any stations with a story you want written up?
7. **Buttons:** draw them on the doodle pad, or on paper and send me photos to cut out?
8. **Language:** station names in German only, or with small English notes?
9. **Hosting:** put it on `ubahn.pancakes.zip` (or another name) once the real data is in?

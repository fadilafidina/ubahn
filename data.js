// U-Bahn scrapbook data. Edit this file to add days, stations, notes and photos.
// Station: id: [name, lat, lon]. Lines: ordered station ids (a sketch, not every stop).

window.CITIES = {
  berlin: {
    name: "Berlin",
    blurb: "The U-Bahn, line by line, stop by stop.",
    stations: {
      warschauer: ["Warschauer Straße", 52.5058, 13.4497],
      schlesisches: ["Schlesisches Tor", 52.5010, 13.4419],
      goerli: ["Görlitzer Bahnhof", 52.4991, 13.4282],
      kotti: ["Kottbusser Tor", 52.4991, 13.4180],
      prinzenstr: ["Prinzenstraße", 52.4983, 13.4062],
      hallesches: ["Hallesches Tor", 52.4977, 13.3914],
      moeckern: ["Möckernbrücke", 52.4990, 13.3830],
      gleisdreieck: ["Gleisdreieck", 52.4994, 13.3743],
      kurfuerstenstr: ["Kurfürstenstraße", 52.4999, 13.3627],
      nolle: ["Nollendorfplatz", 52.4994, 13.3536],
      wittenberg: ["Wittenbergplatz", 52.5019, 13.3428],
      kudamm: ["Kurfürstendamm", 52.5036, 13.3313],
      uhland: ["Uhlandstraße", 52.5028, 13.3266],
      spichern: ["Spichernstraße", 52.4963, 13.3307],
      fehrbelliner: ["Fehrbelliner Platz", 52.4903, 13.3145],
      heidelberger: ["Heidelberger Platz", 52.4797, 13.3123],
      breitenbach: ["Breitenbachplatz", 52.4669, 13.3085],
      dahlemdorf: ["Dahlem-Dorf", 52.4573, 13.2897],
      krummelanke: ["Krumme Lanke", 52.4434, 13.2416],
      pankow: ["Pankow", 52.5675, 13.4120],
      vineta: ["Vinetastraße", 52.5592, 13.4135],
      schoenhauser: ["Schönhauser Allee", 52.5491, 13.4146],
      eberswalder: ["Eberswalder Straße", 52.5414, 13.4120],
      senefelder: ["Senefelderplatz", 52.5326, 13.4127],
      rosalux: ["Rosa-Luxemburg-Platz", 52.5281, 13.4106],
      alex: ["Alexanderplatz", 52.5215, 13.4116],
      kloster: ["Klosterstraße", 52.5172, 13.4125],
      maerkisches: ["Märkisches Museum", 52.5126, 13.4091],
      spittel: ["Spittelmarkt", 52.5114, 13.4040],
      hausvogtei: ["Hausvogteiplatz", 52.5133, 13.3963],
      stadtmitte: ["Stadtmitte", 52.5118, 13.3897],
      mohren: ["Mohrenstraße", 52.5117, 13.3843],
      potsdamer: ["Potsdamer Platz", 52.5096, 13.3759],
      mendelssohn: ["Mendelssohn-Bartholdy-Park", 52.5037, 13.3747],
      buelow: ["Bülowstraße", 52.4977, 13.3626],
      zoo: ["Zoologischer Garten", 52.5069, 13.3324],
      ernstreuter: ["Ernst-Reuter-Platz", 52.5119, 13.3222],
      sophie: ["Sophie-Charlotte-Platz", 52.5110, 13.2965],
      olympia: ["Olympia-Stadion", 52.5170, 13.2502],
      ruhleben: ["Ruhleben", 52.5255, 13.2418],
      viktoria: ["Viktoria-Luise-Platz", 52.4960, 13.3432],
      bayerischer: ["Bayerischer Platz", 52.4886, 13.3404],
      rathausschoeneberg: ["Rathaus Schöneberg", 52.4832, 13.3420],
      innsbrucker: ["Innsbrucker Platz", 52.4782, 13.3430],
      hbf: ["Hauptbahnhof", 52.5250, 13.3690],
      bundestag: ["Bundestag", 52.5204, 13.3730],
      brandenburger: ["Brandenburger Tor", 52.5164, 13.3811],
      linden: ["Unter den Linden", 52.5170, 13.3890],
      museumsinsel: ["Museumsinsel", 52.5167, 13.3985],
      rotesrathaus: ["Rotes Rathaus", 52.5180, 13.4080],
      schilling: ["Schillingstraße", 52.5203, 13.4220],
      strausberger: ["Strausberger Platz", 52.5180, 13.4329],
      weberwiese: ["Weberwiese", 52.5168, 13.4453],
      frankfurtertor: ["Frankfurter Tor", 52.5157, 13.4540],
      samariter: ["Samariterstraße", 52.5148, 13.4648],
      frankfurterallee: ["Frankfurter Allee", 52.5144, 13.4750],
      lichtenberg: ["Lichtenberg", 52.5106, 13.4985],
      wuhletal: ["Wuhletal", 52.5126, 13.5753],
      hoenow: ["Hönow", 52.5381, 13.6330],
      alttegel: ["Alt-Tegel", 52.5891, 13.2837],
      kurtschumacher: ["Kurt-Schumacher-Platz", 52.5636, 13.3263],
      see: ["Seestraße", 52.5502, 13.3524],
      leopold: ["Leopoldplatz", 52.5464, 13.3594],
      wedding: ["Wedding", 52.5428, 13.3661],
      naturkunde: ["Naturkundemuseum", 52.5311, 13.3820],
      oranienburger: ["Oranienburger Tor", 52.5254, 13.3874],
      friedrich: ["Friedrichstraße", 52.5200, 13.3878],
      koch: ["Kochstraße / Checkpoint Charlie", 52.5059, 13.3907],
      mehringdamm: ["Mehringdamm", 52.4935, 13.3881],
      luftbruecke: ["Platz der Luftbrücke", 52.4855, 13.3856],
      tempelhof: ["Tempelhof", 52.4706, 13.3857],
      altmariendorf: ["Alt-Mariendorf", 52.4396, 13.3876],
      spandau: ["Rathaus Spandau", 52.5354, 13.2001],
      richardwagner: ["Richard-Wagner-Platz", 52.5163, 13.3074],
      wilmersdorfer: ["Wilmersdorfer Straße", 52.5065, 13.3065],
      berliner: ["Berliner Straße", 52.4870, 13.3310],
      kleistpark: ["Kleistpark", 52.4906, 13.3600],
      yorck: ["Yorckstraße", 52.4923, 13.3707],
      gneisenau: ["Gneisenaustraße", 52.4914, 13.3956],
      suedstern: ["Südstern", 52.4891, 13.4078],
      hermannplatz: ["Hermannplatz", 52.4867, 13.4247],
      rathausneukoelln: ["Rathaus Neukölln", 52.4815, 13.4350],
      rudow: ["Rudow", 52.4157, 13.4966],
      wittenau: ["Wittenau", 52.5965, 13.3343],
      osloer: ["Osloer Straße", 52.5571, 13.3733],
      gesundbrunnen: ["Gesundbrunnen", 52.5487, 13.3883],
      volta: ["Voltastraße", 52.5419, 13.3929],
      bernauer: ["Bernauer Straße", 52.5378, 13.3963],
      rosenthaler: ["Rosenthaler Platz", 52.5297, 13.4014],
      weinmeister: ["Weinmeisterstraße", 52.5257, 13.4053],
      jannowitz: ["Jannowitzbrücke", 52.5150, 13.4180],
      heineheine: ["Heinrich-Heine-Straße", 52.5106, 13.4166],
      moritz: ["Moritzplatz", 52.5039, 13.4106],
      schoenlein: ["Schönleinstraße", 52.4933, 13.4223],
      hermannstr: ["Hermannstraße", 52.4672, 13.4314],
      amrumer: ["Amrumer Straße", 52.5422, 13.3492],
      westhafen: ["Westhafen", 52.5361, 13.3436],
      turm: ["Turmstraße", 52.5258, 13.3420],
      hansa: ["Hansaplatz", 52.5180, 13.3424],
      guentzel: ["Güntzelstraße", 52.4910, 13.3307],
      bundesplatz: ["Bundesplatz", 52.4777, 13.3290],
      fwplatz: ["Friedrich-Wilhelm-Platz", 52.4718, 13.3281],
      wsplatz: ["Walther-Schreiber-Platz", 52.4650, 13.3283],
      steglitz: ["Rathaus Steglitz", 52.4560, 13.3209],
      franzneumann: ["Franz-Neumann-Platz", 52.5638, 13.3647],
      residenz: ["Residenzstraße", 52.5708, 13.3611],
      paracelsus: ["Paracelsus-Bad", 52.5745, 13.3510],
      lindauer: ["Lindauer Allee", 52.5757, 13.3394],
      bonhoeffer: ["Karl-Bonhoeffer-Nervenklinik", 52.5788, 13.3297],
      reinickendorf: ["Rathaus Reinickendorf", 52.5885, 13.3256],
      suedkreuz: ["Südkreuz", 52.4757, 13.3655],
      ostbahnhof: ["Ostbahnhof", 52.5103, 13.4347],
      ostkreuz: ["Ostkreuz", 52.5030, 13.4690],
      storkower: ["Storkower Straße", 52.5240, 13.4650],
      landsberger: ["Landsberger Allee", 52.5291, 13.4552],
      greifswalder: ["Greifswalder Straße", 52.5402, 13.4387],
      prenzlauer: ["Prenzlauer Allee", 52.5447, 13.4268],
      neukoelln: ["Neukölln", 52.4693, 13.4423],
      treptower: ["Treptower Park", 52.4935, 13.4616],
      beussel: ["Beusselstraße", 52.5344, 13.3290],
      jungfernheide: ["Jungfernheide", 52.5306, 13.2996],
      westend: ["Westend", 52.5186, 13.2848],
      westkreuz: ["Westkreuz", 52.5010, 13.2830],
      halensee: ["Halensee", 52.4964, 13.2909],
      hohenzollern: ["Hohenzollerndamm", 52.4886, 13.3006],
      schoeneberg: ["Schöneberg", 52.4796, 13.3519],
      charlottenburg: ["Charlottenburg", 52.5049, 13.3048],
      savigny: ["Savignyplatz", 52.5052, 13.3194],
      tiergarten: ["Tiergarten", 52.5139, 13.3364],
      bellevue: ["Bellevue", 52.5199, 13.3471],
      hackescher: ["Hackescher Markt", 52.5225, 13.4024],
      anhalter: ["Anhalter Bahnhof", 52.5033, 13.3816],
      oranienburgerstr: ["Oranienburger Straße", 52.5251, 13.3929],
      nordbahnhof: ["Nordbahnhof", 52.5320, 13.3887],
      humboldthain: ["Humboldthain", 52.5447, 13.3792]
    },
    lines: {
      U1: { c: "#62a83f", st: ["uhland","kudamm","wittenberg","nolle","kurfuerstenstr","gleisdreieck","moeckern","hallesches","prinzenstr","kotti","goerli","schlesisches","warschauer"] },
      U2: { c: "#da421e", st: ["ruhleben","olympia","sophie","ernstreuter","zoo","wittenberg","nolle","buelow","gleisdreieck","mendelssohn","potsdamer","mohren","stadtmitte","hausvogtei","spittel","maerkisches","kloster","alex","rosalux","senefelder","eberswalder","schoenhauser","vineta","pankow"] },
      U3: { c: "#16836a", st: ["warschauer","schlesisches","goerli","kotti","prinzenstr","hallesches","moeckern","gleisdreieck","kurfuerstenstr","nolle","wittenberg","spichern","fehrbelliner","heidelberger","breitenbach","dahlemdorf","krummelanke"] },
      U4: { c: "#e8c300", st: ["nolle","viktoria","bayerischer","rathausschoeneberg","innsbrucker"] },
      U5: { c: "#7e5330", st: ["hbf","bundestag","brandenburger","linden","museumsinsel","rotesrathaus","alex","schilling","strausberger","weberwiese","frankfurtertor","samariter","frankfurterallee","lichtenberg","wuhletal","hoenow"] },
      U6: { c: "#8c6dab", st: ["alttegel","kurtschumacher","see","leopold","wedding","naturkunde","oranienburger","friedrich","linden","stadtmitte","koch","hallesches","mehringdamm","luftbruecke","tempelhof","altmariendorf"] },
      U7: { c: "#3d8cc4", st: ["spandau","richardwagner","wilmersdorfer","fehrbelliner","berliner","bayerischer","kleistpark","yorck","moeckern","mehringdamm","gneisenau","suedstern","hermannplatz","rathausneukoelln","rudow"] },
      U8: { c: "#224f86", st: ["wittenau","reinickendorf","bonhoeffer","lindauer","paracelsus","residenz","franzneumann","osloer","gesundbrunnen","volta","bernauer","rosenthaler","weinmeister","alex","jannowitz","heineheine","moritz","kotti","schoenlein","hermannplatz","hermannstr"] },
      U9: { c: "#f3791d", st: ["osloer","leopold","amrumer","westhafen","turm","hansa","zoo","kudamm","spichern","guentzel","berliner","bundesplatz","fwplatz","wsplatz","steglitz"] },
      "S Ring": { c: "#2a9a5c", s: true, label: "S", st: ["suedkreuz","tempelhof","hermannstr","neukoelln","treptower","ostkreuz","frankfurterallee","storkower","landsberger","greifswalder","prenzlauer","schoenhauser","gesundbrunnen","wedding","westhafen","beussel","jungfernheide","westend","westkreuz","halensee","hohenzollern","heidelberger","bundesplatz","innsbrucker","schoeneberg","suedkreuz"] },
      "S Stadtbahn": { c: "#2a9a5c", s: true, label: "S", st: ["westkreuz","charlottenburg","savigny","zoo","tiergarten","bellevue","hbf","friedrich","hackescher","alex","jannowitz","ostbahnhof","warschauer","ostkreuz"] },
      "S Nord-Süd": { c: "#2a9a5c", s: true, label: "S", st: ["suedkreuz","yorck","anhalter","potsdamer","brandenburger","friedrich","oranienburgerstr","nordbahnhof","humboldthain","gesundbrunnen"] }
    }
  }
};

// Days in the order you travelled. stops = station ids above, in order.
// A stop is a station id, or an object: { id, pass: true } = rode through / changed,
// { id, guess: true } = not sure which station, { label, unknown: true } = not on the map yet.
// sample: true marks placeholder days.
window.DAYS = [
  { id: "before", city: "berlin", title: "Thursday",
    stops: ["suedkreuz", { label: "somewhere to change for Ostbahnhof", unknown: true }, "ostbahnhof", "alex",
            "samariter",
            "frankfurterallee", "landsberger"] },
  { id: "sat", city: "berlin", title: "Saturday",
    stops: ["tempelhof",
            { id: "tempelhof", bonus: true, name: "Tempelhof Park",
              note: "Went out to Tempelhof Park and it was so eerie and mystical, full of birds against the grey skies.",
              fact: "This was Tempelhof Airport. During the 1948–49 Berlin Airlift, Allied planes landed here every few minutes to fly food and coal into West Berlin. The airport closed in 2008, the runways opened as a park in 2010, and in 2014 Berliners voted to keep the whole field free of building.",
              photos: ["photos/tempelhofpark-1.jpg", "photos/tempelhofpark-2.jpg", "photos/tempelhofpark-3.jpg", "photos/tempelhofpark-4.jpg", "photos/tempelhofpark-5.jpg", "photos/tempelhofpark-6.jpg"] },
            "heidelberger", "breitenbach", "dahlemdorf", "wittenberg"] },
  { id: "sun", city: "berlin", title: "Sunday",
    stops: ["koch", { id: "friedrich", pass: true }, "nordbahnhof", "brandenburger", "bundestag", "museumsinsel", "alex", "rosalux",
            { id: "alex", pass: true },
            { id: "bundestag", note: "Back again, and this time I went up the Bundestag!",
              fact: "The glass dome on top of the Reichstag building is by Norman Foster and opened in 1999. Two spiral ramps wind up inside it, and the mirrored cone in the middle bounces daylight down into the debating chamber below.",
              photos: ["photos/reichstag-1.jpg", "photos/reichstag-2.jpg", "photos/reichstag-3.jpg", "photos/reichstag-4.jpg", "photos/reichstag-5.jpg", "photos/reichstag-6.jpg"] },
            { id: "alex", pass: true },
            "rosenthaler", "kloster", "maerkisches", "bernauer", { id: "volta", pass: true },
            "franzneumann", "residenz", "paracelsus", "lindauer", "rotesrathaus"] }
];

// Notes and photos per station: "city/id": { note, photos: ["photos/file.jpg", ...] }
window.NOTES = {
  "berlin/koch": { note: "Easy transit station from Checkpoint Charlie.", photos: ["photos/koch-1.jpg", "photos/koch-2.jpg"] },
  "berlin/rosenthaler": { note: "Uranium pink tiles, how cool!", photos: ["photos/rosenthaler-1.jpg", "photos/rosenthaler-2.jpg", "photos/rosenthaler-4.jpg"] },
  "berlin/kloster": { note: "Lots of reverence to the history of transportation in Berlin.", photos: ["photos/kloster-1.jpg", "photos/kloster-2.jpg", "photos/kloster-3.jpg", "photos/kloster-4.jpg", "photos/kloster-5.jpg", "photos/kloster-6.jpg", "photos/kloster-7.jpg", "photos/kloster-8.jpg"] },
  "berlin/maerkisches": { note: "Absolutely no poles on the platform, the ceiling is just one large dome!", photos: ["photos/maerkisches-3.jpg", "photos/maerkisches-1.jpg", "photos/maerkisches-4.jpg"] },
  "berlin/bernauer": { note: "No comment, just passed through.", photos: ["photos/bernauer-2.jpg", "photos/bernauer-1.jpg", "photos/bernauer-3.jpg"] },
  "berlin/volta": { note: "Passed by." },
  "berlin/franzneumann": { note: "Bird tiles! Trees on the walls! 2 euro manoush hit the spot!", photos: ["photos/franzneumann-3.jpg", "photos/franzneumann-2.jpg", "photos/franzneumann-1.jpg", "photos/franzneumann-4.jpg", "photos/franzneumann-5.jpg", "photos/franzneumann-6.jpg"] },
  "berlin/residenz": { note: "Cream tiles and beautiful, intricate illustrations.", photos: ["photos/residenz-1.jpg", "photos/residenz-2.jpg", "photos/residenz-3.jpg", "photos/residenz-4.jpg"] },
  "berlin/paracelsus": { note: "Crazy box lights, vectors everywhere.", photos: ["photos/paracelsus-2.jpg", "photos/paracelsus-3.jpg", "photos/paracelsus-4.jpg", "photos/paracelsus-5.jpg", "photos/paracelsus-6.jpg", "photos/paracelsus-1.jpg"] },
  "berlin/lindauer": { note: "Roses on the walls, lamps hanging from the ceiling. What a masterpiece.", photos: ["photos/lindauer-1.jpg", "photos/lindauer-2.jpg", "photos/lindauer-3.jpg", "photos/lindauer-4.jpg", "photos/lindauer-5.jpg", "photos/lindauer-6.jpg"] },
  "berlin/rotesrathaus": { note: "The pillars smooth out into the ceiling seamlessly.", photos: ["photos/rotesrathaus-1.jpg", "photos/rotesrathaus-2.jpg", "photos/rotesrathaus-3.jpg", "photos/rotesrathaus-5.jpg", "photos/rotesrathaus-4.jpg"] },
  "berlin/heidelberger": { note: "Like an underground palace, ethereal and magical, the glow of the lamps bouncing off the floors.", photos: ["photos/heidelberger-3.jpg", "photos/heidelberger-4.jpg", "photos/heidelberger-5.jpg", "photos/heidelberger-6.jpg", "photos/heidelberger-7.jpg", "photos/heidelberger-8.jpg"] },
  "berlin/breitenbach": { photos: ["photos/breitenbach-1.jpg", "photos/breitenbach-2.jpg"] },
  "berlin/wittenberg": { note: "The antique interior was so unique, with large murals!", photos: ["photos/wittenberg-1.jpg", "photos/wittenberg-2.jpg", "photos/wittenberg-3.jpg"] },
  "berlin/rosalux": { note: "Grunge, under construction, but also beautiful pillars. The contrast was delightful.", photos: ["photos/rosalux-1.jpg", "photos/rosalux-2.jpg", "photos/rosalux-3.jpg", "photos/rosalux-4.jpg", "photos/rosalux-5.jpg", "photos/rosalux-6.jpg"] },
  "berlin/alex": { note: "So many times transiting here. There was a guy with a washing machine, and I got a bad lactose reaction from a coffee vending machine. This felt like an underground fishbowl swimming pool.", photos: ["photos/alex-9.jpg", "photos/alex-10.jpg", "photos/alex-11.jpg", "photos/alex-1.jpg", "photos/alex-2.jpg", "photos/alex-3.jpg", "photos/alex-4.jpg", "photos/alex-5.jpg", "photos/alex-8.jpg"] },
  "berlin/bundestag": { note: "BUNDESTAG WAS AMAZING. Saw it as the sun set, and got to see it in daylight and in the night light glow. How magical.", photos: ["photos/bundestag-4.jpg", "photos/bundestag-5.jpg", "photos/bundestag-1.jpg", "photos/bundestag-6.jpg", "photos/bundestag-7.jpg", "photos/bundestag-2.jpg", "photos/bundestag-3.jpg"] },
  "berlin/nordbahnhof": { note: "Nordbahnhof had the ghost stations exhibition, so eerie and liminal. The Christmas train looked like a movie, so decorated.", photos: ["photos/nordbahnhof-4.jpg", "photos/nordbahnhof-1.jpg", "photos/nordbahnhof-2.jpg", "photos/nordbahnhof-3.jpg", "photos/nordbahnhof-5.jpg"] },
  "berlin/museumsinsel": { note: "I sat here for half an hour staring at the stars and watching time fly by.", photos: ["photos/museumsinsel-4.jpg", "photos/museumsinsel-5.jpg", "photos/museumsinsel-6.jpg", "photos/museumsinsel-7.jpg", "photos/museumsinsel-1.jpg", "photos/museumsinsel-3.jpg"] },
  "berlin/dahlemdorf": { note: "The wooden bench people had b**bs and a ding dong :P", photos: ["photos/dahlemdorf-1.jpg"] },
  "berlin/samariter": { photos: ["photos/samariter-4.jpg", "photos/samariter-5.jpg", "photos/samariter-6.jpg", "photos/samariter-7.jpg", "photos/samariter-1.jpg", "photos/samariter-2.jpg", "photos/samariter-3.jpg"] },
  "berlin/tempelhof": { photos: ["photos/tempelhof-1.jpg", "photos/tempelhof-2.jpg"] },
  "berlin/suedkreuz": { note: "This was our transit station between Leipzig and Berlin! It has fun lifts.", photos: ["photos/suedkreuz-1.jpg", "photos/suedkreuz-2.jpg", "photos/suedkreuz-3.jpg", "photos/suedkreuz-4.jpg", "photos/suedkreuz-5.jpg"] },
  "berlin/ostbahnhof": { note: "Near the water, and met work locals here! The station was eerie at night.", photos: ["photos/ostbahnhof-1.jpg", "photos/ostbahnhof-2.jpg", "photos/ostbahnhof-3.jpg", "photos/ostbahnhof-4.jpg"] },
  "berlin/frankfurterallee": { note: "Simple transit station, not memorable.", photos: ["photos/frankfurterallee-1.jpg", "photos/frankfurterallee-2.jpg", "photos/frankfurterallee-3.jpg"] },
  "berlin/landsberger": { note: "Next to the accommodation, near the conference. It's so mid.", photos: ["photos/landsberger-1.jpg"] },
  "berlin/brandenburger": { note: "It was worth seeing in daylight and at night." }
};

// Photos not yet matched to a station: shown as "where was this?" polaroids.
window.UNSORTED = [
  { src: "photos/unsorted-clock.jpg", city: "berlin" },
  { src: "photos/unsorted-beret.jpg", city: "berlin", guess: "red riveted arch: Alexanderplatz U2?" },
];


// Fun facts for every stop on the routes, shown on each station's card.
window.FACTS = {
  "berlin/suedkreuz": "Called Papestraße until 2006, when it was rebuilt as a big two-level interchange: the Ringbahn crosses the north–south lines here. The Ringbahn is a loop around the city centre with no ends: the S41 goes clockwise and the S42 anticlockwise, about an hour to go all the way round. Berliners call its shape the Hundekopf (dog's head). The Wall cut the loop in 1961, and it only ran fully round again in 2002.",
  "berlin/ostbahnhof": "In GDR days this was East Berlin's main station, and from 1987 to 1998 it was even called Hauptbahnhof.",
  "berlin/alex": "Three U-Bahn lines meet here. The U2 platform dates from 1913; the U5 and U8 halls came in 1930, designed by Alfred Grenander, who shaped much of the early network.",
  "berlin/samariter": "Opened in 1930 on the line east to Friedrichsfelde, with sea-green tiles and riveted green steel pillars. It takes its name from the street above, named after the nearby Samariterkirche.",
  "berlin/frankfurterallee": "The U5 platform opened in 1930, when the line first ran east from Alexanderplatz to Friedrichsfelde.",
  "berlin/landsberger": "This Ringbahn stop used to be called Zentralviehhof, after the city's huge cattle market next door.",
  "berlin/tempelhof": "Where the U6 meets the Ringbahn, the S-Bahn loop that circles the centre. The old Tempelhof Airport, closed in 2008 and now a giant park, is a short walk north.",
  "berlin/heidelberger": "Opened in 1913 and often called one of the most beautiful stations in Berlin: vaulted ceilings, lanterns and a deep, almost church-like hall.",
  "berlin/breitenbach": "Opened in 1913 on the line built out to the villa suburb of Dahlem.",
  "berlin/dahlemdorf": "Above the platform, the station building has a thatched roof, designed to look like a village farmhouse.",
  "berlin/wittenberg": "One of Berlin's oldest stations (1902). The London Underground roundel was a gift from London Transport in 1952, for the station's 50th birthday.",
  "berlin/koch": "During the Cold War this was the last West Berlin stop on the U6 before trains rolled slowly, without stopping, through dimly lit ghost stations under the East.",
  "berlin/friedrichstraße": "",
  "berlin/friedrich": "The one East Berlin station where western trains still stopped during division. It was a border crossing, and its departure hall became known as the Tränenpalast, the Palace of Tears.",
  "berlin/nordbahnhof": "A ghost station from 1961 to 1990: S-Bahn trains from the West ran through without stopping while border guards watched. Today there's a small exhibition about the ghost stations inside.",
  "berlin/brandenburger": "The S-Bahn station (then called Unter den Linden) was a ghost station while the Wall stood. The U5 platform only opened in 2020.",
  "berlin/bundestag": "Opened in 2009 on the 'U55', a tiny three-stop shuttle that was nicknamed the most expensive short line in Germany. It joined the U5 in 2020.",
  "berlin/museumsinsel": "Berlin's newest U-Bahn station, opened in 2021. The starry ceiling by architect Max Dudler is inspired by Schinkel's famous stage set for The Magic Flute.",
  "berlin/rosalux": "Opened in 1913 as Schönhauser Tor and renamed several times since; it has carried Rosa Luxemburg's name since 1978.",
  "berlin/rosenthaler": "A U8 ghost station from 1961 to 1990, when West Berlin trains passed through without stopping. Its salmon pink tiles have that glowy glaze of the era, and glazes like it were often coloured with uranium oxide.",
  "berlin/kloster": "Opened in 1913 on the line to Alexanderplatz. The old carriage at the end of the platform is a nod to the line's early days.",
  "berlin/maerkisches": "Opened in 1913 as Inselbrücke and renamed in 1935 after the city museum upstairs.",
  "berlin/bernauer": "The Berlin Wall ran right along Bernauer Straße. The station was a ghost station from 1961 to 1990, its East Berlin entrances bricked up.",
  "berlin/volta": "Opened in 1930 in Wedding, West Berlin. During division, U8 trains left it heading south and dipped under East Berlin without stopping.",
  "berlin/franzneumann": "Opened in 1987 when West Berlin extended the U8 north into Reinickendorf, long after the war and while the Wall still stood. Like many West Berlin stations of the 70s and 80s, it was designed by Rainer G. Rümmler, the city’s in-house U-Bahn architect, who loved bold, playful tile art.",
  "berlin/residenz": "Opened in 1987 on the U8 extension, another Rümmler station with its own illustrated theme.",
  "berlin/paracelsus": "Named after the swimming baths nearby, which are named after the Renaissance doctor Paracelsus. It was the end of the U8 from 1987 until 1994.",
  "berlin/lindauer": "One of the youngest U8 stations, opened in 1994 when the line was extended to Wittenau.",
  "berlin/rotesrathaus": "Opened in December 2020 when the U5 finally ran through to Hauptbahnhof; named after the red-brick city hall above."
};
delete window.FACTS["berlin/friedrichstraße"];

// Favourites for the "faves" filter on the photos page (file names; shown in trip order).
// Picked for composition (symmetry, leading lines, repetition, negative space), colour, and story.
window.FAVES = [
  "suedkreuz-3.jpg",        // departure board as a bold silhouette
  "ostbahnhof-2.jpg",       // vaulted roof pulling everything to one point
  "ostbahnhof-4.jpg",       // "gute zeit in berlin": the trip in one billboard
  "alex-2.jpg",             // escalator diagonals, one small red figure
  "samariter-1.jpg",        // dead-centre symmetry in sea green
  "frankfurterallee-1.jpg", // red wall as a leading line
  "tempelhofpark-2.jpg",    // a cyclist in the fog, almost all empty space
  "tempelhofpark-6.jpg",    // red and white hut, the only colour for miles
  "heidelberger-3.jpg",     // arches stepping back to a train
  "wittenberg-3.jpg",       // warm windows, cold night, perfect symmetry
  "koch-2.jpg",             // the ticket in hand
  "nordbahnhof-4.jpg",      // red carriage streaking past
  "nordbahnhof-2.jpg",      // the christmas train
  "bundestag-1.jpg",        // round lamps in perfect symmetry
  "museumsinsel-4.jpg",     // starry blue ceiling into the tunnel
  "museumsinsel-1.jpg",     // one figure in a long white corridor
  "rosalux-4.jpg",          // yellow train dead centre
  "reichstag-1.jpg",        // the dome in warm light, people tiny on the ramp
  "reichstag-6.jpg",        // the dome as pure spiral
  "rosenthaler-4.jpg",      // uranium tiles, nothing else
  "kloster-5.jpg",          // orange columns repeating
  "kloster-7.jpg",          // round window, pure geometry
  "franzneumann-2.jpg",     // the tile bird
  "franzneumann-1.jpg",     // yellow train past the bird tiles
  "franzneumann-6.jpg",     // tiled box pillars and one figure at the end
  "residenz-1.jpg",         // ornamented pillar, centred
  "paracelsus-5.jpg",       // box lights marching into the dark
  "lindauer-1.jpg",         // hanging lamps over the tracks
  "rotesrathaus-1.jpg",     // the pillar melting into the ceiling
  "unsorted-beret.jpg"      // a man in a beret framed by a red arch
];

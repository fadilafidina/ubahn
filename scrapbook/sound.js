// Sound: a soft generative music-box loop plus ride sounds (caw, rumble, clacks, arrival chime).
// Everything is synthesized with Web Audio, so there are no audio files. Off until the reader turns it on.
(() => {
  let ac, master, musicBus, sfxBus, noiseBuf, musicTimer = 0, on = false;
  try { on = localStorage.getItem("ubahn-sound") === "on"; } catch { }

  function init() {
    if (ac) return;
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = .8; master.connect(ac.destination);
    // a soft echo so the music box sounds like it's playing in a tiled station
    const delay = ac.createDelay(1), fb = ac.createGain(), wet = ac.createGain(), tone = ac.createBiquadFilter();
    delay.delayTime.value = .42; fb.gain.value = .38; wet.gain.value = .35; tone.type = "lowpass"; tone.frequency.value = 2200;
    delay.connect(tone); tone.connect(fb); fb.connect(delay); tone.connect(wet); wet.connect(master);
    musicBus = ac.createGain(); musicBus.gain.value = .16; musicBus.connect(master); musicBus.connect(delay);
    sfxBus = ac.createGain(); sfxBus.gain.value = .5; sfxBus.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.5; } // brown-ish noise
  }
  const noise = () => { const n = ac.createBufferSource(); n.buffer = noiseBuf; n.loop = true; return n; };

  // ---- music: a slow, wistful music box over four chords, notes picked at random so it never quite repeats
  const CHORDS = [[57, 60, 64, 69, 72, 76], [53, 57, 60, 65, 69, 72], [48, 55, 60, 64, 67, 72], [55, 59, 62, 67, 71, 74]]; // Am F C G
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function bell(t, m, v) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
    o.type = "sine"; o.frequency.value = hz(m); o2.type = "sine"; o2.frequency.value = hz(m) * 4.01;
    const g2 = ac.createGain(); g2.gain.value = .12; o2.connect(g2); g2.connect(g);
    o.connect(g); g.connect(musicBus);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0005, t + 2.6);
    o.start(t); o2.start(t); o.stop(t + 2.7); o2.stop(t + 2.7);
  }
  let beat = 0, nextT = 0;
  const STEP = .48;
  function schedule() {
    while (nextT < ac.currentTime + .6) {
      const ch = CHORDS[Math.floor(beat / 8) % CHORDS.length];
      if (beat % 8 === 0) bell(nextT, ch[0] - 12, .5);
      if (Math.random() < (beat % 2 ? .45 : .8)) bell(nextT, ch[1 + Math.floor(Math.random() * 5)], .22 + Math.random() * .12);
      beat++; nextT += STEP * (beat % 2 ? 1.06 : .94); // a little swing
    }
  }
  function startMusic() { if (musicTimer) return; beat = 0; nextT = ac.currentTime + .1; schedule(); musicTimer = setInterval(schedule, 200); }
  function stopMusic() { clearInterval(musicTimer); musicTimer = 0; }

  // ---- ride sounds
  function caw(t) {
    for (const [dt, len] of [[0, .22], [.3, .26]]) {
      const o = ac.createOscillator(), bp = ac.createBiquadFilter(), g = ac.createGain(), n = noise(), ng = ac.createGain();
      o.type = "sawtooth"; o.frequency.setValueAtTime(720, t + dt); o.frequency.exponentialRampToValueAtTime(430, t + dt + len);
      bp.type = "bandpass"; bp.frequency.value = 1350; bp.Q.value = 2.5;
      ng.gain.value = .5; n.connect(ng); ng.connect(bp); o.connect(bp); bp.connect(g); g.connect(sfxBus);
      g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(.5, t + dt + .03); g.gain.exponentialRampToValueAtTime(.001, t + dt + len);
      o.start(t + dt); n.start(t + dt); o.stop(t + dt + len + .05); n.stop(t + dt + len + .05);
    }
  }
  function clack(t, v) {
    const n = noise(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = "bandpass"; f.frequency.value = 900; f.Q.value = 1.2; n.connect(f); f.connect(g); g.connect(sfxBus);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .09); n.start(t); n.stop(t + .1);
  }
  function rumble(t, dur) {
    const n = noise(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = "lowpass"; f.frequency.setValueAtTime(140, t); f.frequency.linearRampToValueAtTime(320, t + dur / 2); f.frequency.linearRampToValueAtTime(140, t + dur);
    n.connect(f); f.connect(g); g.connect(sfxBus);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.9, t + dur * .3); g.gain.linearRampToValueAtTime(.7, t + dur * .7); g.gain.linearRampToValueAtTime(0, t + dur + .3);
    n.start(t); n.stop(t + dur + .4);
    // "da-dum, da-dum" over the rail joints, fastest in the middle of the ride
    let x = .25;
    while (x < dur - .15) {
      const mid = 1 - Math.abs(x / dur - .5) * 2, gap = .55 - .3 * mid;
      clack(t + x, .25 + .25 * mid); clack(t + x + .1, .2 + .2 * mid); x += gap;
    }
  }
  function chime(t) {
    [[76, 0], [72, .22]].forEach(([m, dt]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = "triangle"; o.frequency.value = hz(m); o.connect(g); g.connect(sfxBus);
      g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(.35, t + dt + .01); g.gain.exponentialRampToValueAtTime(.001, t + dt + 1.2);
      o.start(t + dt); o.stop(t + dt + 1.3);
    });
  }
  let lastCaw = 0;
  window.sfx = {
    ride(durMs) {
      if (!on || !ac) return;
      const t = ac.currentTime + .02, dur = durMs / 1000;
      if (t - lastCaw > 6 || Math.random() < .35) { caw(t); lastCaw = t; }
      rumble(t + .15, dur);
    },
    arrive() { if (on && ac) chime(ac.currentTime + .05); },
  };

  function paint() {
    const b = document.getElementById("soundtog"); if (!b) return;
    b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", on ? "Sound on" : "Sound off"); b.innerHTML = `♪<span class="lbl"> sound ${on ? "on" : "off"}</span>`;
  }
  function set(v) {
    on = v; try { localStorage.setItem("ubahn-sound", on ? "on" : "off"); } catch { }
    if (on) { init(); ac.resume(); master.gain.cancelScheduledValues(ac.currentTime); master.gain.setTargetAtTime(.8, ac.currentTime, .3); startMusic(); }
    else if (ac) { master.gain.setTargetAtTime(0, ac.currentTime, .15); setTimeout(() => { if (!on) { stopMusic(); ac.suspend(); } }, 600); }
    paint();
  }
  document.getElementById("soundtog")?.addEventListener("click", () => set(!on));
  // browsers only allow audio after a tap, so a saved "on" waits for the first one
  if (on) { on = false; paint(); document.getElementById("soundtog")?.classList.add("waiting");
    addEventListener("pointerdown", function first(e) { removeEventListener("pointerdown", first, true); if (e.target.id !== "soundtog") set(true); document.getElementById("soundtog")?.classList.remove("waiting"); }, true); }
  else paint();
})();

/* Eight tunes made for the arcade, played note by note as they go. There are no recordings in here. */
var Music = (function () {
  var TRACKS = [   // all written for the Arcade: chord progressions, tempo and a seed for the tune
    { name: "Neon Grid",   bpm: 126, key: 57, prog: [[0, "m"], [-4, "M"], [3, "M"], [-2, "M"]], seed: 11, bass: "R.RoR.RoR.RoR.Ro", lead: .5 },
    { name: "Night Drive", bpm: 112, key: 50, prog: [[0, "m"], [-4, "M"], [-2, "M"], [-5, "m"]], seed: 23, bass: "R..RR.o.R..RR.oR", lead: .4 },
    { name: "Pixel Riot",  bpm: 140, key: 52, prog: [[0, "m"], [-4, "M"], [-2, "M"], [-5, "M"]], seed: 37, bass: "RoRoRoRoRoRoRoRo", lead: .6 },
    { name: "Laser Dawn",  bpm: 120, key: 54, prog: [[0, "m"], [-4, "M"], [3, "M"], [-2, "M"], [0, "m"], [-4, "M"], [-7, "M"], [-5, "M"]], seed: 53, bass: "R.R.oR.RR.R.oR.o", lead: .45 },
    { name: "Turbo Arcade", bpm: 132, key: 55, prog: [[0, "M"], [-3, "m"], [-7, "M"], [-5, "M"]], seed: 71, bass: "R.oRR.oRR.oRR.oo", lead: .55 },
    { name: "Boss Approaching", bpm: 148, key: 49, prog: [[0, "m"], [1, "M"], [0, "m"], [-2, "m"]], seed: 89, bass: "RRoRRRoRRRoRRoRo", lead: .5 },
    { name: "High Score Table", bpm: 104, key: 53, prog: [[0, "M"], [-5, "M"], [-3, "m"], [-7, "M"]], seed: 97, bass: "R...o...R..Ro...", lead: .45 },
    { name: "Last Credit", bpm: 136, key: 57, prog: [[0, "m"], [3, "M"], [-2, "M"], [5, "M"]], seed: 113, bass: "R.Ro.RoRR.Ro.RoR", lead: .6 }
  ];
  var BARS = 48, ac = null, master = null, waves = {}, noise = null, timer = null, track = 0, step = 0, nextT = 0, playing = false;
  var on = load("music", true), vol = load("musicVol", .6);   // the music's own level, 0..1
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function rng(seed) { var x = seed * 9301 + 49297; return function () { x = (x * 9301 + 49297) % 233280; return x / 233280; }; }
  function setup() {
    if (ac) return true;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return false;
    ac = window.AC = window.AC || new C();
    master = ac.createGain(); master.gain.value = .13 * vol;
    var comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    [.125, .25, .5].forEach(function (d) {   // pulse waves of different widths, like the old sound chips
      var n = 64, re = new Float32Array(n), im = new Float32Array(n);
      for (var i = 1; i < n; i++) im[i] = 2 / (i * Math.PI) * Math.sin(i * Math.PI * d);
      waves[d] = ac.createPeriodicWave(re, im);
    });
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    var ch = noise.getChannelData(0); for (var i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    return true;
  }
  function tone(freq, t, dur, vol, wave, opts) {
    opts = opts || {};
    var o = ac.createOscillator(), g = ac.createGain();
    if (waves[wave]) o.setPeriodicWave(waves[wave]); else o.type = wave;
    o.frequency.setValueAtTime(freq, t);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(opts.slide, t + dur);
    if (opts.vib) { var l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6; lg.gain.value = freq * .012; l.connect(lg); lg.connect(o.frequency); l.start(t + .08); l.stop(t + dur); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .004);
    g.gain.setTargetAtTime(vol * (opts.sus || .3), t + .01, opts.dec || .06);
    g.gain.setTargetAtTime(0, t + dur * .9, .02);
    var out = g;
    if (opts.lp) { var f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = opts.lp; f.Q.value = 6; g.connect(f); out = f; }
    o.connect(g); out.connect(master);
    o.start(t); o.stop(t + dur + .05);
  }
  function hit(t, kind) {
    if (kind === "k") { tone(150, t, .16, .9, "sine", { slide: 40, sus: .2, dec: .05 }); return; }
    var s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = noise; f.type = kind === "h" ? "highpass" : "bandpass"; f.frequency.value = kind === "h" ? 7000 : 1800;
    var v = kind === "h" ? .18 : kind === "o" ? .2 : .5, d = kind === "h" ? .04 : kind === "o" ? .18 : .16;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * .5); s.stop(t + d + .02);
  }
  var tune = null;
  function makeTune(T) {   // a four-bar tune built once per track from its seed, then repeated with small changes
    var r = rng(T.seed), out = [], rhythm = [];
    for (var i = 0; i < 16; i++) rhythm.push(r() < T.lead ? 1 : 0);
    rhythm[0] = 1;
    for (var bar = 0; bar < 4; bar++) {
      var n = [];
      for (var s = 0; s < 16; s++) n.push(rhythm[s] ? [0, 2, 4, 7, 9, 12, 4, 7][Math.floor(r() * 8)] : (s && r() < .25 ? -1 : null));
      out.push(n);
    }
    return out;
  }
  function chordAt(T, bar) { var c = T.prog[bar % T.prog.length]; return { root: T.key + c[0], minor: c[1] === "m" }; }
  function schedule() {
    var T = TRACKS[track], dt = 60 / T.bpm / 4;
    while (nextT < ac.currentTime + .15) {
      var bar = Math.floor(step / 16), s = step % 16, t = nextT;
      if (bar >= BARS) { next(true); return; }
      var sec = Math.floor(bar / 8), part = ["intro", "groove", "full", "lead", "lead", "break"][sec % 6];
      var ch = chordAt(T, bar), third = ch.minor ? 3 : 4, tones = [0, third, 7, 12];
      // drums
      if (part !== "break" || bar % 8 >= 6) {
        if (s % 4 === 0 && part !== "intro") hit(t, "k");
        if (part === "intro" && s === 0) hit(t, "k");
        if (s === 4 || s === 12) if (part !== "intro") hit(t, "s");
        if (s % 2 === 0) hit(t, "h"); else if (s % 4 === 2 && part !== "intro") hit(t, "o");
        if (bar % 8 === 7 && s >= 12) hit(t, "s");                       // little fill into the next section
      }
      // bass
      var bp = T.bass[s];
      if (part !== "break" && bp !== ".") tone(mtof(ch.root - 24 + (bp === "o" ? 12 : 0)), t, dt * .95, .55, .5, { lp: 900 + 400 * Math.sin(bar / 3), sus: .5, dec: .08 });
      // arpeggio
      if (part !== "intro" || bar % 8 >= 4) tone(mtof(ch.root + 12 + tones[s % 4]), t, dt * .9, part === "break" ? .22 : .16, .125, { sus: .2, dec: .03 });
      // pad: slow pulse on the chord in the break
      if (part === "break" && s === 0) [0, third, 7].forEach(function (iv) { tone(mtof(ch.root + iv), t, dt * 16, .08, .25, { sus: .9, dec: .3, lp: 1400 }); });
      // lead tune
      if (part === "lead" || (part === "full" && bar % 8 >= 4)) {
        var n = tune[bar % 4][s];
        if (n !== null && n !== -1) {
          var len = 1; while (s + len < 16 && tune[bar % 4][s + len] === null && len < 4) len++;
          var nt = ch.root + 12 + (n === 4 && ch.minor ? 3 : n === 9 && ch.minor ? 8 : n);
          if (sec % 2 && s > 8 && n === 12) nt += 2;                       // a small variation the second time round
          tone(mtof(nt), t, dt * len * .95, .2, .25, { vib: len > 1, sus: .6, dec: .12 });
          tone(mtof(nt) * 1.005, t + dt * .5, dt * len * .7, .06, .25, { sus: .5 });   // echo
        }
      }
      step++; nextT += dt;
    }
  }
  function start() {
    if (playing || !on) return;
    if (!setup()) return;
    if (ac.state === "suspended") ac.resume();
    tune = makeTune(TRACKS[track]);
    nextT = ac.currentTime + .1;
    playing = true;
    timer = setInterval(schedule, 25);
  }
  function stop() {
    if (!playing) return;
    playing = false; clearInterval(timer);
    if (master) master.gain.setTargetAtTime(0, ac.currentTime, .03);
  }
  function resume() {   // carry on where it left off
    if (!on || playing) return;
    if (!ac) { start(); return; }
    ac.resume().then(function () { master.gain.setTargetAtTime(.13 * vol, ac.currentTime, .05); nextT = ac.currentTime + .1; playing = true; timer = setInterval(schedule, 25); });
  }
  function next(auto) {
    track = (track + 1) % TRACKS.length; step = 0; tune = makeTune(TRACKS[track]);
    if (ac) nextT = ac.currentTime + .3;
    if (!auto) toast("♫ " + TRACKS[track].name);
  }
  return {
    get on() { return on; },
    get vol() { return vol; },
    setVol: function (v) {
      vol = Math.max(0, Math.min(1, Math.round(v * 10) / 10)); save("musicVol", vol);
      if (master) master.gain.setTargetAtTime(.13 * vol, ac.currentTime, .05);
    },
    name: function () { return TRACKS[track].name; },
    set: function (v) { on = v; save("music", v); if (v) wanted(); else stop(); },
    next: function () { next(false); if (!playing) wanted(); },
    prev: function () {
      { track = (track - 1 + TRACKS.length) % TRACKS.length; step = 0; tune = makeTune(TRACKS[track]); if (ac) nextT = ac.currentTime + .3; toast("♫ " + TRACKS[track].name); }
      if (!playing) wanted();
    },
    stop: stop, resume: resume, start: start,
    poke: function () { if (ac && ac.state === "suspended" && playing) ac.resume(); }
  };
})();

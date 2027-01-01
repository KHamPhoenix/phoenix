/* Arcade sound effects, all made on the spot from tones and noise: there are no recordings. battle.js calls Sfx.play() when
   something happens on screen, with where it happened (0 left, 1 right) so it comes from that side. */
var Sfx = (function () {
  var ac = null, out = null, noise = null, last = {}, busy = 0, hush = false;
  var mode = load("sfx", true), vol = load("vol", .6);
  var GAP = { gun: .07, zap: .07, hit: .09, boom: .09, flame: .12, chest: .14, punch: .09, sword: .1, goo: .2 };    // no quicker than this
  function setup() {
    if (ac) return true;
    var C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    ac = window.AC = window.AC || new C();
    out = ac.createGain(); out.gain.value = vol * .5;
    var c = ac.createDynamicsCompressor(); c.threshold.value = -20; c.ratio.value = 6; out.connect(c); c.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d = noise.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  function side(x) { var g = ac.createGain(); if (ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, x * 1.8 - .9)); g.connect(p); p.connect(out); } else g.connect(out); return g; }
  function env(to, t, len, v, soft) { var g = ac.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + (soft || .004)); g.gain.exponentialRampToValueAtTime(.0006, t + len); g.connect(to); return g; }
  function done(n, t) { busy++; n.onended = function () { busy--; }; n.stop(t); }
  function beep(to, type, from, til, at, len, v, soft) { var t = ac.currentTime + at, o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(from, t); if (til !== from) o.frequency.exponentialRampToValueAtTime(til, t + len); o.connect(env(to, t, len, v, soft)); o.start(t); done(o, t + len + .02); return o; }
  function hiss(to, type, from, til, at, len, v, soft, q) { var t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(); s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q || .8; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(til, t + len); s.connect(f); f.connect(env(to, t, len, v, soft)); s.start(t, Math.random() * .8); done(s, t + len + .02); }
  function r(a, b) { return a + Math.random() * (b - a); }
  var MAKE = {
    boom: function (o, big) { hiss(o, "lowpass", big ? 1800 : 2600, 60, 0, big ? .9 : .4, big ? .5 : .28); beep(o, "sine", big ? 130 : 170, 32, 0, big ? .6 : .25, big ? .5 : .25); },
    gun: function (o) { beep(o, "square", r(620, 760), 160, 0, .06, .05); hiss(o, "highpass", 2500, 1200, 0, .04, .06); },
    zap: function (o) { beep(o, "sawtooth", r(1300, 1700), 220, 0, .16, .07); },
    shell: function (o) { hiss(o, "lowpass", 1400, 120, 0, .28, .35); beep(o, "square", 190, 50, 0, .16, .12); },
    hit: function (o) { beep(o, "square", r(240, 320), 110, 0, .07, .06); },
    laser: function (o) { beep(o, "sawtooth", 2400, 160, 0, .36, .1); beep(o, "square", 2430, 150, .02, .34, .05); },
    rocket: function (o) { hiss(o, "bandpass", 500, 2600, 0, .55, .25, .05, 1.5); },
    liftoff: function (o) { hiss(o, "lowpass", 300, 1500, 0, 2.2, .16, .4); beep(o, "sawtooth", 60, 190, 0, 2.2, .05, .4); },
    flame: function (o) { hiss(o, "bandpass", r(500, 900), 350, 0, .24, .16, .05); },
    fall: function (o) { beep(o, "sine", 1500, 320, 0, .75, .07, .03); },
    jump: function (o) { beep(o, "square", 190, 620, 0, .2, .06); },
    land: function (o) { beep(o, "sine", 140, 42, 0, .2, .35); hiss(o, "lowpass", 700, 120, 0, .12, .14); },
    throw: function (o) { beep(o, "triangle", 300, 980, 0, .3, .1); },
    beam: function (o) { for (var i = 0; i < 9; i++) beep(o, "sine", 420 + i * 70, 620 + i * 90, i * .11, .13, .07); },
    punch: function (o) { hiss(o, "lowpass", r(900, 1400), 180, 0, .09, .3); beep(o, "sine", 170, 70, 0, .08, .2); },
    sword: function (o) { var f = r(2100, 3100); beep(o, "triangle", f, f * .97, 0, .28, .06); beep(o, "square", f * 1.51, f * 1.5, 0, .16, .02); hiss(o, "highpass", 6000, 4000, 0, .05, .1); },
    magic: function (o) { [0, 4, 7, 11, 14].forEach(function (n, i) { beep(o, "triangle", 620 * Math.pow(2, n / 12), 640 * Math.pow(2, n / 12), i * .05, .16, .07); }); },
    goo: function (o) { beep(o, "sine", 520, 130, 0, .2, .12); beep(o, "sine", 180, 420, .18, .12, .08); },
    chest: function (o) { beep(o, "sine", 120, 62, 0, .12, .4); },
    roar: function (o) { var a = beep(o, "sawtooth", 150, 58, 0, .9, .11, .08), l = ac.createOscillator(), g = ac.createGain(); l.frequency.value = 27; g.gain.value = 30; l.connect(g); g.connect(a.frequency); l.start(); l.stop(ac.currentTime + .95); hiss(o, "lowpass", 900, 200, 0, .8, .12, .08); },
    stomp: function (o) { [0, .45, .9].forEach(function (t) { beep(o, "sine", 110, 36, t, .22, .35); hiss(o, "lowpass", 500, 100, t, .12, .14); }); },
    rotor: function (o) { for (var i = 0; i < 16; i++) hiss(o, "lowpass", 420, 120, i * .09, .07, .05 + .12 * Math.sin(Math.PI * i / 16)); },
    jet: function (o) { hiss(o, "bandpass", 2600, 380, 0, 1.3, .24, .25, .9); },
    car: function (o) { beep(o, "sawtooth", 230, 95, 0, 1, .07, .2); hiss(o, "lowpass", 900, 250, 0, 1, .08, .2); },
    truck: function (o) { beep(o, "sawtooth", 62, 105, 0, .9, .13, .1); beep(o, "square", 47, 80, 0, .9, .06, .1); },
    ufo: function (o) { for (var i = 0; i < 8; i++) beep(o, "sine", i % 2 ? 640 : 860, i % 2 ? 860 : 640, i * .14, .15, .05); },
    siren: function (o) { for (var i = 0; i < 6; i++) beep(o, "square", i % 2 ? 560 : 740, i % 2 ? 560 : 740, i * .26, .25, .035, .02); },
    zip: function (o) { beep(o, "triangle", 260, 1700, 0, .3, .1); hiss(o, "highpass", 1500, 5000, 0, .3, .05, .08); },
    twinkle: function (o) { [0, 7, 12, 19].forEach(function (n, i) { beep(o, "sine", 1100 * Math.pow(2, n / 12), 1100 * Math.pow(2, n / 12), i * .09, .22, .04); }); },
    /* the list and its buttons */
    tick: function (o) { beep(o, "square", 880, 700, 0, .035, .05); },
    tab: function (o) { beep(o, "square", 420, 640, 0, .07, .06); },
    back: function (o) { beep(o, "square", 520, 260, 0, .12, .07); },
    fave: function (o) { [0, 5, 12].forEach(function (n, i) { beep(o, "triangle", 660 * Math.pow(2, n / 12), 660 * Math.pow(2, n / 12), i * .07, .18, .14); }); },
    coin: function (o) { hiss(o, "highpass", 5000, 7000, 0, .05, .12); [0, 3, 10, 15].forEach(function (n, i) { beep(o, "square", 590 * Math.pow(2, n / 12), 590 * Math.pow(2, n / 12), .05 + i * .075, i === 3 ? .5 : .1, .08); }); }
  };
  var ALWAYS = { tick: 1, tab: 1, back: 1, fave: 1, coin: 1 };
  return {
    play: function (k, x, big) {
      if (!mode || hush || !MAKE[k] || document.hidden || !setup()) return;
      if (ac.state === "suspended") { ac.resume(); return; }
      var now = ac.currentTime;
      if (now - (last[k] || -9) < (GAP[k] || .05) || (busy > 26 && !ALWAYS[k])) return;
      last[k] = now; MAKE[k](side(x === undefined ? .5 : x), big);
    },
    hush: function (h) { hush = h; },
    get on() { return mode; }, get vol() { return vol; },
    set: function (v) { mode = v; save("sfx", v); },
    setVol: function (v) { vol = Math.max(0, Math.min(1, Math.round(v * 10) / 10)); save("vol", vol); if (out) out.gain.value = vol * .5; Music.setVol(vol); },
    kinds: Object.keys(MAKE), busy: function () { return busy; }
  };
})();

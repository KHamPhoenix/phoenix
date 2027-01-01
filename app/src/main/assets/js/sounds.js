/* Sounds for the pictures, all made here from noise and simple tones, so there are no recordings. The valley has birds, a breeze
   and owls after dark; the city has far-off traffic, the odd car horn and a boat; rain and thunder go with any of them. */
var AMB = (function () {
  var A = null, off = null, R = Math.random, rr = function (a, b) { return a + R() * (b - a); };
  function make(ac, dest) {
    var sr = ac.sampleRate, a = { ac: ac, next: {}, flash: 0 }, buf = function (sec, brown) { var n = Math.floor(sr * sec), b = ac.createBuffer(2, n, sr), c, i, y, d, f; for (c = 0; c < 2; c++) { d = b.getChannelData(c); y = 0; for (i = 0; i < n; i++) { f = R() * 2 - 1; y = brown ? (y + .02 * f) / 1.02 : f; d[i] = brown ? y * 3.5 : f; } for (i = 0; i < 3000; i++) { f = i / 3000; d[i] = d[i] * f + d[n - 3000 + i] * (1 - f); } } return b; };
    a.white = buf(5, false); a.brown = buf(6, true); a.out = ac.createGain(); a.out.gain.value = 0; var cp = ac.createDynamicsCompressor(); a.out.connect(cp); cp.connect(dest);
    var ir = ac.createBuffer(2, Math.floor(sr * 1.8), sr), c, i, d; for (c = 0; c < 2; c++) { d = ir.getChannelData(c); for (i = 0; i < d.length; i++) d[i] = (R() * 2 - 1) * Math.pow(1 - i / d.length, 3.2) * (i < sr * .02 ? .2 : 1); }
    a.far = ac.createConvolver(); a.far.buffer = ir; var fl = ac.createBiquadFilter(), fg = ac.createGain(); fl.type = "lowpass"; fl.frequency.value = 3200; fg.gain.value = .9; a.far.connect(fl); fl.connect(fg); fg.connect(a.out);
    var bed = function (b, lo, hi, rate) { var s = ac.createBufferSource(), x = ac.createBiquadFilter(), y = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; s.loop = true; s.playbackRate.value = rate; x.type = "lowpass"; x.frequency.value = hi; x.Q.value = .4; y.type = "highpass"; y.frequency.value = lo; y.Q.value = .4; g.gain.value = 0; s.connect(x); x.connect(y); y.connect(g); g.connect(a.out); s.start(0, R() * 4); return g.gain; };
    a.wind = bed(a.white, 110, 460, .9); a.leaf = bed(a.white, 1500, 4200, .8); a.hum = bed(a.brown, 45, 260, 1); a.tyre = bed(a.white, 260, 900, .85); a.rain = bed(a.white, 900, 6800, 1.07); a.roof = bed(a.white, 300, 1300, 1.13);
    return a;
  }
  // one sung or sounded note: pitch gliding through a list, soft at both ends, placed left or right, some of it sent far away
  function note(a, t, dur, fs, amp, pan, wet, type, lp) {
    var ac = a.ac, o = ac.createOscillator(), g = ac.createGain(), e = g, i, w = ac.createGain(), up = Math.min(.03, dur * .3); o.type = type || "sine"; o.frequency.setValueAtTime(fs[0], t); for (i = 1; i < fs.length; i++) o.frequency.linearRampToValueAtTime(fs[i], t + dur * i / (fs.length - 1));
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp, t + up); g.gain.setValueAtTime(amp, t + Math.max(up, dur * .55)); g.gain.linearRampToValueAtTime(0, t + dur); o.connect(g);
    if (lp) { var f = ac.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = lp; g.connect(f); e = f; }
    if (ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = pan; e.connect(p); e = p; } var dry = ac.createGain(); dry.gain.value = 1 - wet * .75; e.connect(dry); dry.connect(a.out); w.gain.value = wet; e.connect(w); w.connect(a.far); o.start(t); o.stop(t + dur + .05);
  }
  // a rush of noise: a car going by, a roll of thunder
  function rush(a, t, dur, b, f0, f1, f2, pts, pan0, pan1, wet) {
    var ac = a.ac, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), e = g, i; s.buffer = b; s.loop = true; f.type = "lowpass"; f.frequency.setValueAtTime(f0, t); f.frequency.linearRampToValueAtTime(f1, t + dur * .45); f.frequency.linearRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0, t); for (i = 0; i < pts.length; i++) g.gain.linearRampToValueAtTime(pts[i][1], t + dur * pts[i][0]); g.gain.linearRampToValueAtTime(0, t + dur); s.connect(f); f.connect(g);
    if (ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.setValueAtTime(pan0, t); p.pan.linearRampToValueAtTime(pan1, t + dur); g.connect(p); e = p; } e.connect(a.out); if (wet) { var w = ac.createGain(); w.gain.value = wet; e.connect(w); w.connect(a.far); } s.start(t, R() * 4); s.stop(t + dur + .05);
  }
  var SONG = {
    blackbird: function (a, t, p, v, w) { var n = 4 + Math.floor(R() * 4), i, f = rr(1900, 2500), d; for (i = 0; i < n; i++) { d = rr(.11, .30); f = Math.max(1600, Math.min(3100, f * rr(.78, 1.28))); note(a, t, d, [f * rr(.92, 1.08), f, f * rr(.88, 1.14)], v, p, w); t += d + rr(.02, .11); } for (i = 0; i < 4; i++) { f = rr(3600, 5200); note(a, t, .045, [f, f * 1.15], v * .35, p, w); t += .06; } },
    robin: function (a, t, p, v, w) { var n = 11 + Math.floor(R() * 8), i, f = rr(4600, 5600), d; for (i = 0; i < n; i++) { d = rr(.04, .12); f = Math.max(2700, Math.min(6000, f * rr(.80, 1.18))); note(a, t, d, [f, f * rr(.84, 1.16)], v * .6 * rr(.5, 1), p, w); t += d + rr(.01, .07); } },
    chiff: function (a, t, p, v, w) { var n = 6 + Math.floor(R() * 5), i, h; for (i = 0; i < n; i++) { h = R() < .5; note(a, t, .10, h ? [5400, 4300, 4100] : [4700, 3700, 3500], v * .5, p, w); t += .27; } },
    tit: function (a, t, p, v, w) { var n = 4 + Math.floor(R() * 4), i, f = rr(3300, 3900); for (i = 0; i < n; i++) { note(a, t, .10, [f * 1.38, f * 1.34], v * .5, p, w); note(a, t + .13, .12, [f, f * .98], v * .55, p, w); t += .30; } },
    pigeon: function (a, t, p, v, w) { var k, i, D = [[.24, 0], [.62, .30], [.46, 1.0], [.20, 1.62], [.24, 1.90]], F = [455, 505, 470, 450, 440]; for (k = 0; k < 3; k++) { for (i = 0; i < 5; i++) { note(a, t + D[i][1], D[i][0], [F[i] * .97, F[i], F[i] * .96], v * .72, p, w, "triangle", 640); } t += 2.5; } },
    cuckoo: function (a, t, p, v, w) { var n = 4 + Math.floor(R() * 4), i; for (i = 0; i < n; i++) { note(a, t, .20, [668, 660], v * .9, p, .9); note(a, t + .36, .30, [548, 540], v * .9, p, .9); t += 1.25; } },
    owl: function (a, t, p, v, w) { var i, f = rr(760, 840); note(a, t, .75, [f * .94, f, f * .93], v, p, .9); t += 2.3; note(a, t, .14, [f * .93, f * .95], v * .6, p, .9); t += .34; for (i = 0; i < 15; i++) note(a, t + i * .068, .075, [f * .97, f, f * .96], v * (.45 + .6 * Math.sin(Math.PI * (i + 1) / 16)), p, .9); note(a, t + 1.02, .55, [f, f * .99, f * .9], v * .85, p, .9); },
    cricket: function (a, t, p, v, w) { for (var j = 0; j < 3; j++) for (var i = 0; i < 3; i++) note(a, t + j * .42 + i * .034, .026, [4450, 4480], v * .16, p, .2); },
    horn: function (a, t, p, v, w) { var n = R() < .6 ? 1 : 2, i, f = rr(330, 440), d; for (i = 0; i < n; i++) { d = n > 1 ? .14 : rr(.2, .55); note(a, t, d, [f, f], v * .5, p, .8, "square", 950); note(a, t, d, [f * 1.26, f * 1.26], v * .4, p, .8, "square", 950); t += d + .12; } },
    boat: function (a, t, p, v, w) { [98, 123.5, 147].forEach(function (f, i) { note(a, t, 2.5, [f * .985, f, f, f * .99], v * (1.1 - i * .2), p, .8, "sawtooth", 430); }); }
  };
  // what there is to hear: looked at four times a second
  function mix(s) {
    if (!A) return; var a = A, t = a.ac.currentTime, set = function (k, v, c) { a[k].setTargetAtTime(v, t, c || .8); }, wet = s.kind === "rain" || s.kind === "storm", storm = s.kind === "storm", snow = s.kind === "snow", gust = .55 + .45 * Math.sin(t * .31) * Math.sin(t * .117 + 1), v = s.place === "valley", city = s.place === "city";
    set("wind", (v ? .055 : city ? .016 : 0) * gust * (storm ? 2.6 : snow ? 1.3 : 1) + (storm ? .02 * gust : 0)); set("leaf", v ? .0085 * gust * (s.season > 2 && s.season < 10 ? 1 : .35) * (storm ? 2 : 1) : 0);
    var busy = s.hour < 6 ? .4 : s.hour < 7 || s.hour > 20 ? .7 : 1; set("hum", city ? .135 * busy * (snow ? .7 : 1) * (.85 + .15 * Math.sin(t * .23)) : 0); set("tyre", city ? .013 * busy * (wet ? 1.7 : 1) * (.8 + .2 * Math.sin(t * .41)) : 0);
    set("rain", storm ? .062 : wet ? .046 : 0, 1.5); set("roof", storm ? .046 : wet ? .032 : 0, 1.5);
    if (s.flash > .85 && a.flash < .5) { var q = t + rr(.5, 2.6), D = rr(4.5, 7); rush(a, q, D, a.brown, 420, 190, 70, [[.03, .7], [.09, .3], [.18, .6], [.32, .28], [.5, .34], [.75, .12]], rr(-.5, .5), 0, .5); } a.flash = s.flash;
    var due = function (k, lo, hi, go) { if (a.next[k] === undefined) a.next[k] = t + (s.demo ? lo * .1 : rr(.2, 1) * lo); if (t >= a.next[k]) { a.next[k] = t + rr(lo, hi); go(t + .06); } }, pan = rr(-.8, .8), near = R(), vol = .028 + .058 * near * near, w = .75 - .45 * near;
    if (v && !storm && !snow) {
      var m = s.season, spring = m > 2.3 && m < 7, dim = s.light < .45, slow = (wet ? 3 : 1) * (m < 2.3 || m > 10.5 ? 3.2 : m > 8 ? 2.1 : m >= 7 ? 1.5 : 1) * (s.hour < 9 && s.light > .15 ? .6 : 1) * (s.demo ? .4 : 1);
      if (s.light > .15) due("bird", 2.2 * slow, 7 * slow, function (q) { var pick = spring ? ["blackbird", "blackbird", "robin", "chiff", "tit", "pigeon"] : m >= 7 && m < 8.5 ? ["blackbird", "robin", "pigeon", "pigeon", "tit"] : ["robin", "robin", "tit", "pigeon"]; if (m > 4.3 && m < 6.7 && R() < .10) pick = ["cuckoo"]; var k = pick[Math.floor(R() * pick.length)]; SONG[k](a, q, pan, vol, w); });
      if (dim && !wet) due("owl", s.demo ? 20 : 35, 95, function (q) { SONG.owl(a, q, pan, .050, .9); });
      if (dim && !wet && m > 6.8 && m < 9.3) due("cricket", 1.4, 2.8, function (q) { SONG.cricket(a, q, -.35, .055, .2); if (R() < .6) SONG.cricket(a, q + rr(.4, .9), .5, .035, .2); });
    }
    if (city) {
      due("car", 3 / busy, 9 / busy, function (q) { var d = rr(3.2, 5.5), l = R() < .5 ? -1 : 1, g = rr(.014, .034) * (wet ? 1.5 : 1); rush(a, q, d, a.white, 260, rr(700, 1200), 240, [[.25, g * .3], [.48, g], [.6, g * .6], [.85, g * .15]], -.7 * l, .7 * l, .3); });
      if (s.hour > 6) due("horn", s.demo ? 40 : 30, 110, function (q) { SONG.horn(a, q, pan, rr(.022, .045), .8); });
      due("boat", s.demo ? 75 : 170, 420, function (q) { SONG.boat(a, q, .3, .085, .8); });
    }
    if (wet) due("drip", .10, .34, function (q) { var f = rr(1500, 3400); note(a, q, .018, [f, f * .7], rr(.008, .024), pan, .15); });
  }
  function start(ac, dest) { A = make(ac, dest); return A; }
  function run(on, vol, s) {
    if (!on) { if (A && !off) { var b = A; b.out.gain.cancelScheduledValues(b.ac.currentTime); b.out.gain.setTargetAtTime(0, b.ac.currentTime, .35); off = setTimeout(function () { try { var z = b.ac.close(); if (z && z.catch) z.catch(function () {}); } catch (e) {} if (A === b) A = null; off = null; }, 2200); } return; }
    if (off) { clearTimeout(off); off = null; }
    if (!A) { try { var AC = window.AudioContext || window.webkitAudioContext, ac = new AC(); start(ac, ac.destination); } catch (e) { A = null; return; } }
    try { if (A.ac.state === "suspended") { var z = A.ac.resume(); if (z && z.catch) z.catch(function () {}); } } catch (e) {}
    A.out.gain.setTargetAtTime(vol, A.ac.currentTime, .7); mix(s);
  }
  return { run: run, start: start, mix: mix, songs: SONG, on: function () { return !!A && !off; } };
})();

/* When the sounds play: with a scene showing, on the home screen or only the screensaver. Never at night, over anything else that is
   playing, or while the Portal is doing something else. Off until somebody turns them on. */
var SND = (function () {
  var now = "", until = 0, last = 0, eng = null;
  function ours() { return !!now || Date.now() - last < 4000; }      // they take a moment to fade, and Android counts them as music too
  function busy() {
    if (document.hidden || radio.on || jb.active && !jbAudio.paused || tm.ringing || saver.on && $("standby").classList.contains("scene")) return true;
    return !!Native && (!Native.inFront() || !ours() && !!Native.soundOn && Native.soundOn());
  }
  function tick() {
    var t = Date.now(), h = new Date(t).getHours(), want = S.sceneSound > 0 && S.scene !== "plain" && (t < until || (standby.on || S.soundHome) && h >= 7 && h < 22), on, k, e = S.scene === "coast" ? COAST : null, d, c;
    if (!want && !now) return;
    on = want && !!VL.layout() && !busy(); k = on ? S.scene + S.sceneSound : ""; if (now) last = t;
    if (k !== now || e !== eng) { if (eng && eng !== e) eng.sound(false); now = k; eng = e; if (e) e.sound(on, [0, .34, .8, 1.7][S.sceneSound]); }
    d = new Date(t); c = on ? skyClock(t) : null;
    AMB.run(on, [0, .55, 1.3, 2.7][S.sceneSound], on ? { place: S.scene, kind: sky.kind, light: c.light, hour: h + d.getMinutes() / 60, season: sceneMonth(d) + 1, flash: sky.flash || 0, demo: t < until } : null);
  }
  setInterval(tick, 250);
  return { ours: ours, now: function () { return now; }, set: function (n) { S.sceneSound = n; save(); until = n ? Date.now() + 14000 : 0; tick(); } };
})();
function soundPicker() {
  if (S.scene === "plain") return "";
  function row(k, all, now) { return '<div class=pick>' + all.map(function (o) { return '<button data-' + k + '="' + o[0] + '" class="' + (now === o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("") + "</div>"; }
  return "<h3>Sounds</h3><p class=dim>" + { valley: "Birds and a breeze, with owls after dark", city: "Far-off traffic, and a boat now and then", coast: "Waves rolling in" }[S.scene] + ". Rain and thunder when the weather brings them. Quiet from 10 at night until 7, and while anything else is playing.</p>" +
    row("snd", [[0, "Off"], [1, "Quiet"], [2, "Medium"], [3, "Louder"]], S.sceneSound) + (S.sceneSound ? row("sndat", [[1, "Home screen and screensaver"], [0, "Screensaver only"]], S.soundHome ? 1 : 0) : "");
}

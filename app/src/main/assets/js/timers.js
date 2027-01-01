/* ---- timers ----
   Four that run on their own, side by side, One soft chime for all of
   them. The dials are drawn like the weather sky and only animate while the timer screen is open. Running timers are
   remembered, so they carry on if the home screen restarts. */
var TM_COL = ["245,181,68", "92,200,194", "244,124,150", "167,139,250"];
var TM_NAMES = ["Oven", "Hob", "Pasta", "Rice", "Eggs", "Veg", "Meat", "Chips", "Pizza", "Cake", "Bread", "Tea"];
var TM_PRESETS = [1, 2, 3, 5, 10, 15, 20, 30, 45, 60];
var TMS = [5, 10, 15, 20].map(function (m, i) {
  return { i: i, total: m * 60000, left: m * 60000, running: false, endAt: 0, ringing: false, rings: 0, label: "", bubbles: [], sparks: [], rgb: TM_COL[i].split(",").map(Number) };
});
var tm = { sel: 0, t: 0, last: 0, on: false, audio: null, chimeTimer: null, rings: 0,
  get ringing() { return TMS.some(function (x) { return x.ringing; }); },
  get running() { return TMS.some(function (x) { return x.running; }); } };
function tmLeft(x) { return x.running ? Math.max(0, x.endAt - Date.now()) : x.left; }
function tmMs() { var m = Infinity; TMS.forEach(function (x) { if (x.running) m = Math.min(m, tmLeft(x)); }); return m; }   // the next one to finish
function tmIdle(x) { return !x.running && !x.ringing && x.left === x.total; }
function tmName(x) { return x.label || "Timer " + (x.i + 1); }
function tmSave() { try { localStorage.setItem("timers", JSON.stringify(TMS.map(function (x) { return { total: x.total, left: x.left, running: x.running, endAt: x.endAt, label: x.label }; }))); } catch (e) {} keepAlive(); }
(function () {
  try {
    (JSON.parse(localStorage.getItem("timers") || "[]") || []).forEach(function (o, i) {
      var x = TMS[i]; if (!x || !o || !(o.total >= 60000)) return;
      x.total = o.total; x.left = o.left > 0 ? Math.min(o.left, o.total) : o.total; x.label = o.label || "";
      if (o.running && o.endAt > Date.now() - 10 * 60000) { x.running = true; x.endAt = o.endAt; } else if (o.running) x.left = x.total;
    });
  } catch (e) {}
})();
function tmClock(ms) {
  var s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  s = s % 60;
  return (h ? h + ":" + pad(m) : m) + ":" + pad(s);
}
function tmWords(ms) {
  var mins = Math.round(ms / 60000), h = Math.floor(mins / 60), m = mins % 60;
  if (!h) return m + (m === 1 ? " minute" : " minutes");
  var out = h + (h === 1 ? " hour" : " hours");
  return m ? out + " " + m + (m === 1 ? " minute" : " minutes") : out;
}
/* a soft three-note chime, nothing piercing */
function tmChime() {
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!tm.audio) tm.audio = new AC();
    var ac = tm.audio;
    if (ac.state === "suspended" && ac.resume) ac.resume();
    var notes = [523.25, 659.25, 783.99, 1046.5], louder = Math.min(1, 0.55 + tm.rings * 0.12);
    for (var i = 0; i < notes.length; i++) {
      var at = ac.currentTime + i * 0.26, o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine";
      o.frequency.value = notes[i];
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.16 * louder, at + 0.09);   // slow in, so it never stabs
      g.gain.exponentialRampToValueAtTime(0.0001, at + 1.7);
      o.connect(g); g.connect(ac.destination);
      o.start(at); o.stop(at + 1.8);
    }
  } catch (e) {}
}
function tmStartRinging(x) {
  wake(); if (Native) Native.comeBack();
  audio.volume = 0.15;                     // the radio steps back while it chimes
  x.running = false; x.left = 0; x.ringing = true; x.rings = 0; x.sparks = [];
  for (var i = 0; i < 26; i++) x.sparks.push({ a: rnd() * 6.3, r: 60 + rnd() * 40, v: 70 + rnd() * 110, s: 2 + rnd() * 3, life: 1 });
  openTimer();
  tm.rings = 0; tmChime(); tm.rings++; x.rings++;
  clearInterval(tm.chimeTimer);
  tm.chimeTimer = setInterval(function () {
    TMS.forEach(function (y) { if (y.ringing && ++y.rings > 20) tmHush(y); });
    if (!tm.ringing) { clearInterval(tm.chimeTimer); tm.chimeTimer = null; return; }
    tmChime(); tm.rings++;
  }, 3200);
  tmSave(); tmPaint();
}
function tmHush(x) {   // stop this one's chime and put it back to its full time
  x.ringing = false; x.left = x.total;
  if (!tm.ringing) { clearInterval(tm.chimeTimer); tm.chimeTimer = null; audio.volume = 1; }
  tmSave(); tmPaint();
}
function tmSilence() { TMS.forEach(function (x) { if (x.ringing) tmHush(x); }); }
function tmToggle(x) {
  if (x.ringing) { tmHush(x); return; }
  if (x.running) { x.left = tmLeft(x); x.running = false; }
  else { if (x.left <= 0) x.left = x.total; x.endAt = Date.now() + x.left; x.running = true; tmChimeWake(); }
  tmSave(); tmPaint();
}
/* browsers only allow sound after a tap, so the audio is woken when you press Start */
function tmChimeWake() {
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!tm.audio) tm.audio = new AC();
    if (tm.audio.state === "suspended" && tm.audio.resume) tm.audio.resume();
  } catch (e) {}
}
function tmReset(x) { x = x || TMS[0]; x.ringing = false; x.running = false; x.left = x.total; tmHush(x); }
function tmPut(x, minutes, startIt) {   // a fresh time on this timer
  x.ringing = false; x.running = false;
  x.total = x.left = Math.max(60000, Math.min(24 * 3600000, Math.round(minutes * 60000)));
  if (!tm.ringing) { clearInterval(tm.chimeTimer); tm.chimeTimer = null; }
  if (startIt) tmToggle(x); else { tmSave(); tmPaint(); }
}
function tmAdjust(x, minutes) {   // a bit more or less, even while it is counting
  if (x.ringing) { if (minutes < 0) return; tmPut(x, minutes, true); return; }   // "give it another five"
  if (tmIdle(x)) { tmPut(x, Math.max(1, Math.round(x.total / 60000) + minutes), false); return; }
  var left = tmLeft(x) + minutes * 60000; if (left < 1000) return;
  left = Math.min(left, 24 * 3600000); x.left = left; if (x.running) x.endAt = Date.now() + left; x.total = Math.max(left, x.total);
  tmSave(); tmPaint();
}
function tmFree() { for (var i = 0; i < 4; i++) if (tmIdle(TMS[i])) return TMS[i]; return null; }
function tmSet(minutes, startIt, label) { var x = tmFree() || TMS[0]; x.label = label || ""; tmPut(x, minutes, startIt); return x; }
/* ---- what the screen says ---- */
var tmEls = [];
(function () {
  $("tmGrid").innerHTML = TMS.map(function (x) {
    return '<div class="tmC idle" data-i="' + x.i + '" style="--c:' + TM_COL[x.i] + '"><button type="button" class="nm"></button>' +
      '<button type="button" class="dl"><canvas width="264" height="264" aria-hidden="true"></canvas><div class="tt"></div><div class="ts"></div></button>' +
      '<div class="rw"><button type="button" data-by="-1">\u22121</button><button type="button" data-by="1">+1</button><button type="button" data-by="5">+5</button></div>' +
      '<button type="button" class="go"></button><button type="button" class="rs">Reset</button></div>';
  }).join("");
  Array.prototype.forEach.call(document.querySelectorAll("#tmGrid .tmC"), function (c, i) {
    var x = TMS[i], q = function (k) { return c.querySelector(k); };
    tmEls.push({ c: c, nm: q(".nm"), tt: q(".tt"), ts: q(".ts"), go: q(".go"), ctx: q("canvas").getContext("2d") });
    function big() { if (x.ringing) { tmHush(x); return; } tm.sel = i; $("timerScreen").classList.add("big"); $("timerScreen").style.setProperty("--c", TM_COL[i]); tmBuilt = ""; tmPaint(); }
    q(".nm").addEventListener("click", big); q(".dl").addEventListener("click", big);
    q(".go").addEventListener("click", function () { tmToggle(x); }); q(".rs").addEventListener("click", function () { tmReset(x); });
    Array.prototype.forEach.call(c.querySelectorAll("[data-by]"), function (b) { b.addEventListener("click", function () { tmAdjust(x, +this.getAttribute("data-by")); }); });
  });
})();
function tmText(e, t) { if (e.textContent !== t) e.textContent = t; }
var tmBuilt = "";
function tmPaint() {
  tmChipPaint();
  if (!$("timerScreen").classList.contains("open")) return;
  tmEls.forEach(function (e, i) {
    var x = TMS[i], ms = tmLeft(x), cls = "tmC " + (x.ringing ? "ring" : x.running ? "run" : tmIdle(x) ? "idle" : "held"), clock = tmClock(ms);
    if (e.c.className !== cls) e.c.className = cls;
    tmText(e.nm, tmName(x)); tmText(e.tt, x.ringing ? "Time's up" : clock);
    e.tt.className = "tt" + (x.ringing ? " done" : clock.length > 5 ? " lng" : "");
    tmText(e.ts, x.ringing ? "Tap to stop" : x.running ? "ready at " + tmAt(x.endAt) : tmIdle(x) ? "Tap to change" : "Paused");
    tmText(e.go, x.ringing ? "Stop" : x.running ? "Pause" : tmIdle(x) ? "Start" : "Carry on");
  });
  tmText($("tmTitle"), $("timerScreen").classList.contains("big") ? tmName(TMS[tm.sel]) : "Timers");
  if (!$("timerScreen").classList.contains("big")) return;
  var x = TMS[tm.sel], ms = tmLeft(x);
  tmText($("tmTime"), x.ringing ? "Time's up" : tmClock(ms)); $("tmTime").className = x.ringing ? "done" : "";
  tmText($("tmSub"), x.ringing ? "Tap Stop to end the chime" : x.running ? "Ready at " + tmAt(x.endAt) : tmIdle(x) ? "Set for " + tmWords(x.total) : "Paused");
  tmText($("tmStart"), x.ringing ? "Stop" : x.running ? "Pause" : tmIdle(x) ? "Start" : "Carry on");
  var key = [x.i, x.label, tmIdle(x) ? x.total : 0].join("|"); if (key === tmBuilt) return; tmBuilt = key;   // the buttons are only rebuilt when something changed
  $("tmNames").innerHTML = TM_NAMES.map(function (n) { return '<button type="button" class="' + (x.label === n ? "on" : "") + '">' + n + "</button>"; }).join("");
  $("tmPresets").innerHTML = TM_PRESETS.map(function (m) { return '<button type="button" class="tmP' + (tmIdle(x) && x.total === m * 60000 ? " on" : "") + '" data-m="' + m + '">' + (m === 60 ? "1 hour" : m + " min") + "</button>"; }).join("");
}
function tmAt(t) { var d = new Date(t); return clockText(d); }
function tmChipPaint() {
  var ring = TMS.filter(function (x) { return x.ringing; }), run = TMS.filter(function (x) { return x.running; }).sort(function (a, b) { return a.endAt - b.endAt; }),
    held = TMS.filter(function (x) { return !x.running && !tmIdle(x); }), text = "Timer", cls = "", dots = "";
  if (ring.length) { text = (ring[0].label ? ring[0].label + ": time's up" : "Time's up"); cls = "ring"; }
  else if (run.length) { text = (run[0].label ? run[0].label + " " : "") + tmClock(tmLeft(run[0])); cls = "live"; if (run.length > 1) dots = run.map(function (x) { return '<i style="background:rgb(' + TM_COL[x.i] + ')"></i>'; }).join(""); }
  else if (held.length) text = tmClock(held[0].left) + " paused";
  tmText($("timerChipText"), text); if ($("timerChip").className !== cls) $("timerChip").className = cls;
  if (tm.dots !== dots) { tm.dots = dots; var o = $("timerChip").querySelectorAll("i"); for (var i = 0; i < o.length; i++) o[i].remove(); $("timerChip").insertAdjacentHTML("beforeend", dots); }
}
function tmTick() {
  TMS.forEach(function (x) { if (x.running && tmLeft(x) <= 0) tmStartRinging(x); });
  if (tm.running || tm.ringing) tmPaint();
}
/* ---- the dial, any size: everything is worked out for 520 across and scaled ---- */
function tmDraw(ctx, size, x, dt) {
  var W = 520, cx = 260, cy = 260, R = 206, k = size / 520, small = size < 400, ms = tmLeft(x), part = x.total > 0 ? Math.max(0, Math.min(1, ms / x.total)) : 0, i;
  ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, W, W);
  var near = x.running && (part < 0.15 || ms < 60000), warm = x.ringing ? [245, 120, 90] : near ? mix(x.rgb, [245, 130, 80], 0.45 + 0.25 * Math.sin(tm.t * 4)) : x.rgb;
  var pulse = x.ringing ? 0.5 + 0.5 * Math.abs(Math.sin(tm.t * 3)) : (x.running ? 0.5 + 0.2 * Math.sin(tm.t * 1.6 + x.i) : 0.35);
  var glow = ctx.createRadialGradient(cx, cy, 20, cx, cy, 256);
  glow.addColorStop(0, rgba(warm, 0.2 * pulse)); glow.addColorStop(1, rgba(warm, 0));
  ctx.fillStyle = glow; ctx.fillRect(0, 0, W, W);
  // bubbles drifting up inside the dial, livelier as the time runs down
  if (!x.bubbles.length) for (i = 0; i < 20; i++) x.bubbles.push({ a: rnd() * 6.3, r: rnd() * (R - 40), y: rnd() * 2 * R, s: 2 + rnd() * 5, v: 10 + rnd() * 26, p: rnd() * 6.3 });
  var hurry = x.running ? (1 + (1 - part) * 1.8) : 0.35;
  for (i = 0; i < (small ? 14 : 20); i++) {
    var b = x.bubbles[i]; b.y -= b.v * hurry * dt; if (b.y < -20) { b.y = 2 * R + 20; b.a = rnd() * 6.3; }
    var bx = cx + Math.cos(b.a) * (b.r * 0.78) + Math.sin(tm.t * 0.8 + b.p) * 10, by = cy - R + b.y;
    if ((bx - cx) * (bx - cx) + (by - cy) * (by - cy) >= (R - 44) * (R - 44)) continue;
    ctx.fillStyle = rgba(warm, 0.1 + 0.16 * (1 - part)); ctx.beginPath(); ctx.arc(bx, by, b.s * (small ? 1.5 : 1), 0, 2 * Math.PI); ctx.fill();
  }
  // the ring of ticks
  for (i = 0; i < 60; i++) {
    var ang = -Math.PI / 2 + i * Math.PI / 30, five = i % 5 === 0, len = five ? 20 : 12; if (small && !five && i % 5 !== 0 && i % 2) continue;
    ctx.strokeStyle = (i / 60) > part ? "rgba(140,150,168,0.22)" : rgba(warm, 0.75); ctx.lineWidth = (five ? 3.4 : 2) * (small ? 1.5 : 1);
    ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * (R - len), cy + Math.sin(ang) * (R - len)); ctx.lineTo(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R); ctx.stroke();
  }
  // the arc of time left
  var lw = small ? 17 : 12, ar = R - (small ? 38 : 34);
  ctx.lineCap = "round"; ctx.strokeStyle = "rgba(140,150,168,0.16)"; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(cx, cy, ar, 0, 2 * Math.PI); ctx.stroke();
  if (part > 0) {
    var head = -Math.PI / 2 + part * 2 * Math.PI;
    ctx.strokeStyle = rgba(warm, 0.95); ctx.beginPath(); ctx.arc(cx, cy, ar, -Math.PI / 2, head); ctx.stroke();
    if (x.running) { ctx.fillStyle = "rgba(255,255,255,.92)"; ctx.beginPath(); ctx.arc(cx + Math.cos(head) * ar, cy + Math.sin(head) * ar, lw * 0.3, 0, 2 * Math.PI); ctx.fill(); }
  }
  if (x.ringing) {   // a last flourish when it finishes
    for (i = x.sparks.length - 1; i >= 0; i--) {
      var q = x.sparks[i]; q.r += q.v * dt; q.life -= dt * 0.55; if (q.life <= 0) { x.sparks.splice(i, 1); continue; }
      ctx.fillStyle = rgba(warm, Math.max(0, q.life) * 0.8); ctx.beginPath(); ctx.arc(cx + Math.cos(q.a) * q.r, cy + Math.sin(q.a) * q.r, q.s * (small ? 1.6 : 1), 0, 2 * Math.PI); ctx.fill();
    }
    if (!x.sparks.length) for (i = 0; i < 18; i++) x.sparks.push({ a: rnd() * 6.3, r: 70, v: 80 + rnd() * 90, s: 2 + rnd() * 3, life: 1 });
  }
}
function tmFrame(ts) {
  if (!tm.on) return;
  window.requestAnimationFrame(tmFrame);
  if (ts - tm.last < 45) return;
  var dt = Math.min(0.25, (ts - tm.last) / 1000); tm.last = ts; tm.t += dt;
  try {
    if ($("timerScreen").classList.contains("big")) tmDraw(tm.ctx || (tm.ctx = $("tmCanvas").getContext("2d")), 520, TMS[tm.sel], dt);
    else tmEls.forEach(function (e, i) { tmDraw(e.ctx, 264, TMS[i], dt); });
  } catch (e) {}
}
function tmOverview() { $("timerScreen").classList.remove("big"); tmPaint(); }
function openTimer() {
  openScreen("timerScreen"); $("timerScreen").classList.remove("big"); tmBuilt = ""; tmPaint();
  if (!tm.on) { tm.on = true; tm.last = 0; requestAnimationFrame(tmFrame); }
}
onClose.timerScreen = function () { tm.on = false; $("timerScreen").classList.remove("big"); };
$("timerChip").addEventListener("click", function () { openTimer(); });
$("tmAll").addEventListener("click", tmOverview);
$("tmStart").addEventListener("click", function () { var x = TMS[tm.sel], go = !x.running && !x.ringing; tmToggle(x); if (go) setTimeout(tmOverview, 900); });
$("tmReset").addEventListener("click", function () { tmReset(TMS[tm.sel]); });
$("tmNames").addEventListener("click", function (e) { var b = e.target; if (b.tagName !== "BUTTON") return; var x = TMS[tm.sel]; x.label = x.label === b.textContent ? "" : b.textContent; tmSave(); tmPaint(); });
$("tmPresets").addEventListener("click", function (e) { var b = e.target.closest("[data-m]"); if (b) tmPut(TMS[tm.sel], +b.getAttribute("data-m"), false); });
$("tmAdjust").addEventListener("click", function (e) { var b = e.target.closest("[data-by]"); if (b) tmAdjust(TMS[tm.sel], +b.getAttribute("data-by")); });
setInterval(tmTick, 250);
/* Android may put a hidden app to sleep: this asks it not to while something is running. */
function keepAlive() { if (Native) Native.keepAlive(radio.on || tm.running || tm.ringing || stick.on && stick.state !== "none"); }

/* Controllers. Android gives most of them the same button numbers, so that is the starting point. What changes is what is
   printed on them, and now and then the numbers are mixed up: then the owner presses each button once and it is remembered. */
var KEYS = { 19: "up", 20: "down", 21: "left", 22: "right", 23: "a", 66: "a", 96: "a", 97: "b", 4: "b", 111: "b", 99: "x", 100: "y", 102: "lb", 103: "rb", 104: "lt", 105: "rt", 108: "start", 82: "start", 109: "select" };
function svg(p, c) { return '<svg class="pb" viewBox="0 0 24 24" style="--b:' + c + '"><circle cx="12" cy="12" r="11"/>' + p + "</svg>"; }
function letter(l, c) { return '<i class="pb" style="--b:' + c + '">' + l + "</i>"; }
function spot(n) { return svg([[12, 17.5], [17.5, 12], [6.5, 12], [12, 6.5]].map(function (q, i) { return '<circle class="' + (i === n ? "dot on" : "dot") + '" cx="' + q[0] + '" cy="' + q[1] + '" r="' + (i === n ? 3 : 1.7) + '"/>'; }).join(""), "#3A2A66"); }
var KINDS = {
  xbox: { n: "Xbox controller", a: letter("A", "#5FD068"), b: letter("B", "#F0524F"), x: letter("X", "#3D8BFF"), y: letter("Y", "#F5C12E"), start: "Menu", both: "View and Menu" },
  ps: { n: "PlayStation controller", a: svg('<path d="M8 8l8 8M16 8l-8 8"/>', "#4D7BD6"), b: svg('<circle class="ln" cx="12" cy="12" r="4.600"/>', "#D9534F"), x: svg('<rect x="7.800" y="7.800" width="8.400" height="8.400"/>', "#C264A6"), y: svg('<path d="M12 7l5 8.600H7z"/>', "#2FA88A"), start: "Options", both: "Share (or Create) and Options" },
  bitdo: { n: "8BitDo controller", a: spot(0), b: spot(1), x: spot(2), y: spot(3), start: "Start", both: "Select and Start" },
  switch: { n: "Nintendo controller", a: spot(0), b: spot(1), x: spot(2), y: spot(3), start: "+", both: "\u2212 and +" },
  other: { n: "Controller", a: spot(0), b: spot(1), x: spot(2), y: spot(3), start: "Start", both: "Select and Start" }
};
var pads = [], lastPad = null, learned = load("pads", {}), learning = null;
function kindOf(p) {
  var n = (p.name || "").toLowerCase();
  return p.vid === 0x2dc8 || /8bitdo/.test(n) ? "bitdo" : p.vid === 0x45e || /xbox/.test(n) ? "xbox" : p.vid === 0x54c || /dualshock|dualsense|playstation/.test(n) ? "ps" : p.vid === 0x57e || /nintendo|joy-con|pro controller/.test(n) ? "switch" : "other";
}
function padKey(p) { return p.vid + ":" + p.pid + ":" + p.name; }
function padNow() { return lastPad || pads[0] || null; }
function look() { var p = padNow(); return KINDS[p ? kindOf(p) : "other"]; }
function onPads() {
  var was = pads.length, old = pads.map(function (p) { return p.id; });
  try { pads = N ? JSON.parse(N.pads()) : []; } catch (e) { pads = []; }
  if (lastPad && !pads.some(function (p) { return p.id === lastPad.id; })) lastPad = null;
  if (ready && pads.length > was) { var q = pads.filter(function (p) { return old.indexOf(p.id) < 0; })[0]; if (q) { toast(KINDS[kindOf(q)].n + " connected"); Sfx.play("fave"); } }
  if (ready && pads.length < was) toast("Controller disconnected");
  paintPad(); paintHints(); if (guideAt === "pads") openGuide("pads");
}
function paintPad() {
  var p = padNow(); $("pad").className = p ? "on" : "";
  $("pad").innerHTML = '<svg viewBox="0 0 24 24"><path d="M7 7h10a5 5 0 0 1 4.800 6.300l-.9 3.200a2.500 2.500 0 0 1-4.300 1L15 15.500H9l-1.600 2a2.500 2.500 0 0 1-4.300-1l-.9-3.200A5 5 0 0 1 7 7z"/><path d="M7 10v3M5.500 11.500h3M15.500 10.500h.01M17.500 12.500h.01"/></svg>' + (p ? KINDS[kindOf(p)].n + (pads.length > 1 ? " +" + (pads.length - 1) : "") : "No controller");
}
/* every press from Android arrives here: the button's number, the controller's number, and whether it is being held */
function onKey(code, id, held) {
  var p = pads.filter(function (q) { return q.id === id; })[0];
  if (p && (!lastPad || lastPad.id !== id)) { lastPad = p; paintPad(); paintHints(); }
  if (learning) { if (!held) learnKey(code, p); return; }
  var k = p && learned[padKey(p)] && learned[padKey(p)][code] || KEYS[code];
  if (!p && !KEYS[code]) return;
  if (k) onPad(k, held);
}
var LEARN = [["a", "Play", "the bottom button of the four"], ["b", "Back", "the right button of the four"], ["x", "Favourite", "the left button of the four"], ["start", "Menu", "the Menu, Start, Options or + button"]];
function startLearning() {
  if (!pads.length) { toast("Connect a controller first"); return; }
  learning = { i: 0, map: {}, pad: null }; paintLearning();
}
function paintLearning() {
  var s = LEARN[learning.i];
  $("guideBox").innerHTML = "<h2>SET UP THE BUTTONS</h2><p>For when the buttons do the wrong thing in this list. Press each one on the controller as it's asked for.</p>" +
    '<div class="ask"><small>' + (learning.i + 1) + " of " + LEARN.length + "</small><b>" + s[1] + "</b><span>Press " + s[2] + "</span></div>" +
    '<div class="gb"><button data-g="pads">Cancel</button></div>';
  $("guide").className = "on"; guideAt = "learn";
}
function learnKey(code, p) {
  if (!p || (learning.pad && learning.pad.id !== p.id)) return;
  if (code >= 19 && code <= 22) return;                 // the direction pad looks after itself
  if (learning.map[code]) { toast("That one's been used already"); return; }
  learning.pad = p; learning.map[code] = LEARN[learning.i][0]; Sfx.play("tab"); learning.i++;
  if (learning.i < LEARN.length) { paintLearning(); return; }
  learned[padKey(p)] = learning.map; save("pads", learned); learning = null; openGuide("pads"); toast("Buttons saved for this controller"); Sfx.play("fave");
}

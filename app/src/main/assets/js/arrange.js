/* Making the home screen your own: hold a button to move, hide or bring back buttons, choose which boxes show,
   how much of the screen the scene fills, and how the calendar looks. */
var arr = { on: false, drag: null, hold: 0, xy: null, moved: false, entered: false };
var LAYS = [["wl", "Weather, then calendar"], ["cl", "Calendar, then weather"], ["w", "Weather only"], ["c", "Calendar only"]];
var SPREADS = [["whole", "Whole screen"], ["wide", "Behind the two boxes"], ["box", "Weather box only"]];
var CAL_STYLES = [["classic", "Classic"], ["sky", "Frosted sky"], ["plan", "Wall planner"], ["today", "Big today"]];
function applyLook() {
  var b = document.body, m = new Date().getMonth();
  LAYS.forEach(function (l) { b.classList.toggle("lay-" + l[0], S.top === l[0]); });
  CAL_STYLES.forEach(function (c) { b.classList.toggle("cs-" + c[0], S.calStyle === c[0]); });
  var south = S.lat < 0, now = m === 11 || m < 2 ? "w" : m < 5 ? "sp" : m < 8 ? "su" : "au"; if (south) now = { w: "su", sp: "au", su: "w", au: "sp" }[now];
  b.classList.toggle("full", S.boxes === "full");
  if (!S.calSeasons) now = "w";
  ["w", "sp", "su", "au"].forEach(function (s) { b.classList.toggle("sn-" + s, s === now); });
  $("calendar").setAttribute("data-day", new Date().getDate());
}
function relook() { save(); applyLook(); VL.changed(); renderUpcoming(); setTimeout(renderUpcoming, 120); paintBar(); }
function paintBar() {
  $("arBar").innerHTML = "<div>Arrange the home screen<small>Drag to move. Tap \u2212 to hide, + to bring back.</small></div>" +
    LAYS.map(function (l) { return '<button class="arL' + (S.top === l[0] ? " on" : "") + '" data-lay="' + l[0] + '" aria-label="' + l[1] + '">' + l[0].split("").map(function (c) { return c === "l" ? "" : '<i class="' + c + '"></i>'; }).join("") + (l[0] === "wl" ? '<i class="c"></i>' : l[0] === "cl" ? '<i class="w"></i>' : "") + "</button>"; }).join("") +
    (S.scene !== "plain" && S.spread !== "box" ? '<button class="pill' + (S.boxes === "full" ? " on" : "") + '" id="arFull">Full width</button>' : "") + '<button class="pill" data-go="scene">Background</button><button class="pill" data-go="calstyle">Calendar style</button><button id="arDone">Done</button>';
}
function available(t) { return t.b ? t.b === "jukebox" ? stick.on : t.b === "food" ? extras.recipes || extras.calories : t.b === "arcade" ? extras.arcade : t.b !== "games" || inGroup("games").length > 0 : t.u || installed(t.p); }
function offTiles() {                 // hidden here before, or built in and not on the home screen
  var out = S.off.slice(); apps.forEach(function (a) { if (S.recent.indexOf(a.p) >= 0 && !out.some(function (o) { return same(o, a); })) out.push({ p: a.p, n: a.n }); });
  BUILT.forEach(function (t) { if (!out.some(function (o) { return same(o, t); })) out.push({ b: t.b }); });
  return out.filter(function (t) { return pinnedAt(t) < 0 && available(t); });
}
var paintTilesPlain = paintTiles;
paintTiles = function () { paintTilesPlain(); if (arr.on) arrTiles(); };
function arrTiles() {
  var box = $("tiles"), last = $("allApps"), off = offTiles();
  off.forEach(function (t, i) { var b = document.createElement("button"); b.className = "off"; b.dataset.off = i; b.setAttribute("data-art", artFor(t)); b.style.setProperty("--vc", "#" + artFor(t).split("|")[1]); b.innerHTML = appIcon(t) + "<b>" + esc(t.b ? builtin(t.b).n : t.n) + "</b>"; box.insertBefore(b, last); });
  [].forEach.call(box.querySelectorAll("[data-t],.off"), function (b) { var s = document.createElement("span"); s.className = "arB"; s.textContent = b.className === "off" ? "+" : "\u2212"; b.appendChild(s); });
  var n = box.children.length; box.classList.toggle("slim", n > 8); box.classList.toggle("many", n > 12 && n < 17); box.classList.toggle("rows", n > 16); box.style.setProperty("--n", Math.ceil(n / 2));
  [].forEach.call(box.querySelectorAll("canvas.art"), function (c) { c.remove(); }); startArt("home", box);
}
function arrStart() { if (arr.on) return; closeScreens(); arr.on = true; document.body.classList.add("editing"); paintBar(); paintTiles(); }
function arrEnd() { if (!arr.on) return; arr.on = false; arr.drag = null; document.body.classList.remove("editing"); paintTiles(); toast("Home screen saved"); setTimeout(askNew, 2500); }
function arrKeep() {                  // the order on the screen becomes the order that is saved
  var was = S.tiles, seen = [].map.call($("tiles").querySelectorAll("[data-t]"), function (b) { return was[+b.getAttribute("data-t")]; });
  S.tiles = seen.concat(was.filter(function (t) { return seen.indexOf(t) < 0; })); save();
}
(function () {
  var box = $("tiles");
  function stop() { clearTimeout(arr.hold); arr.hold = 0; }
  box.addEventListener("pointerdown", function (e) {
    var b = e.target.closest("button"); if (!b) return; arr.xy = [e.clientX, e.clientY]; arr.moved = false; arr.entered = false;
    if (!arr.on) { stop(); arr.hold = setTimeout(function () { arr.hold = 0; arr.entered = true; arrStart(); }, 700); return; }
    if (e.target.closest(".arB") || !b.hasAttribute("data-t")) return;
    arr.drag = b; try { box.setPointerCapture(e.pointerId); } catch (x) {}
  });
  box.addEventListener("pointermove", function (e) {
    if (!arr.xy) return; var far = Math.abs(e.clientX - arr.xy[0]) + Math.abs(e.clientY - arr.xy[1]);
    if (arr.hold && far > 14) stop();
    if (!arr.drag || !arr.moved && far < 12) return;
    arr.moved = true; arr.drag.classList.add("drag");
    var all = [].slice.call(box.querySelectorAll("[data-t]"));
    for (var i = 0; i < all.length; i++) { var o = all[i], r = o.getBoundingClientRect(); if (o !== arr.drag && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { box.insertBefore(arr.drag, all.indexOf(arr.drag) > i ? o : o.nextSibling); break; } }
  });
  function up() { stop(); if (arr.drag) { arr.drag.classList.remove("drag"); if (arr.moved) { arrKeep(); paintTiles(); } arr.drag = null; setTimeout(function () { arr.moved = false; }, 60); } }
  box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
  box.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  box.addEventListener("click", function (e) {
    if (arr.entered) { arr.entered = false; e.stopImmediatePropagation(); return; }
    if (!arr.on) return; e.stopImmediatePropagation();
    if (arr.moved) { arr.moved = false; return; }
    var b = e.target.closest("button"), t; if (!b) return;
    if (b.className === "off") {
      t = offTiles()[+b.dataset.off]; if (S.tiles.length >= 13) { toast("The home screen holds thirteen buttons. Hide one first."); return; }
      S.off = S.off.filter(function (o) { return !same(o, t); }); S.tiles.push(t);
    } else if (b.hasAttribute("data-t") && e.target.closest(".arB")) { t = S.tiles.splice(+b.getAttribute("data-t"), 1)[0]; S.off.push(t); } else return;
    save(); paintTiles();
  }, true);
  $("arBar").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.id === "arDone") arrEnd(); else if (b.id === "arFull") { S.boxes = S.boxes === "full" ? "side" : "full"; relook(); paintWeather(); } else if (b.dataset.lay) { S.top = b.dataset.lay; relook(); paintWeather(); } else if (b.dataset.go) { arrEnd(); openSetup(b.dataset.go, false); }
  });
})();
function spreadPicker() {
  return S.scene === "plain" ? "" : "<h3>How much of the screen it fills</h3><div class=pick>" + SPREADS.map(function (s) { return '<button data-spread="' + s[0] + '" class="' + (S.spread === s[0] ? "on" : "") + '">' + s[1] + "</button>"; }).join("") + "</div><p class=dim>With the screen on its end, the scene stays in the weather box.</p>";
}
function boxPicker() {
  return S.scene === "plain" || S.spread === "box" ? "" : "<h3>Weather and calendar</h3><div class=pick>" + [["side", "To one side, with the picture clear"], ["full", "Full width"]].map(function (s) { return '<button data-boxes="' + s[0] + '" class="' + (S.boxes === s[0] ? "on" : "") + '">' + s[1] + "</button>"; }).join("") + "</div>";
}
function calStylePage() {
  return "<p>Changes the calendar on the home screen and the month view together.</p><div class=csPick>" + CAL_STYLES.map(function (c) { return '<button data-cal="' + c[0] + '" class="' + (S.calStyle === c[0] ? "on" : "") + '"><span class="csT t-' + c[0] + '"><u>' + (c[0] === "today" ? new Date().getDate() : "Coming up") + "</u><i></i><i></i><i></i></span><b>" + c[1] + "</b></button>"; }).join("") +
    '</div><div class=pick><button data-calsea="1" class="' + (S.calSeasons ? "on" : "") + '">Change with the seasons: ' + (S.calSeasons ? "on" : "off") + "</button></div>";
}
function lookTap(b) {
  if (b.dataset.boxes) { S.boxes = b.dataset.boxes; paintWeather(); } else if (b.dataset.spread) S.spread = b.dataset.spread; else if (b.dataset.cal) S.calStyle = b.dataset.cal; else if (b.dataset.calsea) S.calSeasons = !S.calSeasons; else return false;
  relook(); paintSetup(); return true;
}

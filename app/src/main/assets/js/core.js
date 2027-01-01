/* Settings, small helpers, and the link to the Android side. */
function $(id) { return document.getElementById(id); }

var DEFAULTS = {
  done: false,            // first-start setup finished
  name: "", place: "", lat: null, lon: null, country: "", region: "",
  fahrenheit: false, mph: false, h24: true, sunday: false,
  calendars: [],          // { name, url, colour }
  tiles: [{ b: "radio" }, { b: "music" }, { b: "video" }, { b: "browser" }, { b: "games" }],   // { b: built in }, { p: package, n: name } or { u: address, n: name }
  looks: {},              // buttons whose picture, colour or icon has been changed
  style: "classic",       // classic, neon or glass buttons
  groups: {},             // changes to what shows under Music, Video and Games
  stations: [], station: 0,
  occasionsOff: [],
  scene: "valley",        // valley, city, coast or plain
  sceneSound: 0, soundHome: true,   // its sounds: off, quiet, medium or louder, and whether on the home screen as well as the screensaver
  spread: "whole",        // how much the scene fills: whole, wide or box
  boxes: "side",          // the weather and calendar boxes: side leaves the picture clear on the right, full goes right across
  news: [], newsOwn: [], newsMove: "scroll",
  closeApps: true, keepOpen: [],
  top: "wl", off: [],     // which boxes show, and buttons that have been hidden
  calStyle: "classic", calSeasons: true,
  seenApps: null, recent: [],   // so a new app can be noticed, and offered while arranging
  standbyMinutes: 5, nightDim: true,
  saver: true, saverSound: false   // the festive screensavers, and their music
};
var S = (function () {
  var s = {}, saved = {};
  try { saved = JSON.parse(localStorage.getItem("settings")) || {}; } catch (e) {}
  for (var k in DEFAULTS) s[k] = saved[k] !== undefined ? saved[k] : JSON.parse(JSON.stringify(DEFAULTS[k]));
  if (saved.tiles && !saved.groups) s.tiles = JSON.parse(JSON.stringify(DEFAULTS.tiles)).concat(saved.tiles).slice(0, 13);   // from before there were built-in buttons
  return s;
})();
function save() { try { localStorage.setItem("settings", JSON.stringify(S)); } catch (e) { toast("Couldn't save that"); } }

var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
var COLOURS = ["#F5B544", "#5CC8C2", "#C792EA", "#F28B82", "#8AB4F8", "#A8D672"];
function pad(n) { return (n < 10 ? "0" : "") + n; }
function esc(s) { return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;"); }
function startOfDay(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours(), d.getMinutes()); }
function clockText(d) {
  if (S.h24) return pad(d.getHours()) + ":" + pad(d.getMinutes());
  return (d.getHours() % 12 || 12) + ":" + pad(d.getMinutes()) + (d.getHours() < 12 ? " am" : " pm");
}
function dateText(d) {   // month first where people expect it
  return DAYS[d.getDay()] + (S.country === "US" ? ", " + MONTHS[d.getMonth()] + " " + d.getDate() : " " + d.getDate() + " " + MONTHS[d.getMonth()]);
}

var toastTimer = 0;
function toast(msg) {
  $("toast").textContent = msg; $("toast").className = "show";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { $("toast").className = ""; }, 3500);
}

/* ---- full screens: one open at a time, closed by their X, the Back button or Home ---- */
var onClose = {};
function openScreen(id) { closeScreens(); $(id).classList.add("open"); }
function closeScreens() {
  var all = document.querySelectorAll(".screen.open");
  for (var i = 0; i < all.length; i++) { all[i].classList.remove("open"); if (onClose[all[i].id]) onClose[all[i].id](); }
  return all.length > 0;
}
document.addEventListener("click", function (e) { if (e.target.closest && e.target.closest("[data-close]")) closeScreens(); });

/* ---- the Android side. In an ordinary browser window.Native is missing and everything still opens, for testing ---- */
var Native = window.Native || null, waiting = {}, nextId = 1;
window.onNative = function (id, body) { var cb = waiting[id]; delete waiting[id]; if (cb) cb(body); };
function ask(method, url, cb) {
  var id = "r" + (nextId++);
  waiting[id] = cb;
  Native[method](id, url);
}
function httpGet(url, cb) {
  if (Native) { ask("httpGet", url, cb); return; }
  fetch(url).then(function (r) { return r.ok ? r.text() : null; }).then(cb, function () { cb(null); });
}
function getJson(url, cb) {
  httpGet(url, function (t) { var j = null; try { j = JSON.parse(t); } catch (e) {} cb(j); });
}

/* ---- the layout is drawn 800 high (1280 when upright) and scaled to the screen, so one page suits every size ---- */
function fit() {
  var w = innerWidth, h = innerHeight, tall = h > w * 1.08, st = $("stage");
  var W = tall ? 800 : Math.max(1180, Math.round(800 * w / h)), H = tall ? Math.round(800 * h / w) : 800, k = Math.min(w / W, h / H);
  st.className = tall ? "tall" : "";
  st.style.width = W + "px"; st.style.height = H + "px"; st.style.transform = "scale(" + k + ")";
  st.style.left = (w - W * k) / 2 + "px"; st.style.top = (h - H * k) / 2 + "px";
  if (window.sizeSky) sizeSky();
}
addEventListener("resize", function () { fit(); setTimeout(fit, 600); });

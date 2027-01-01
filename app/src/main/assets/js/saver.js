/* The festive screensavers: painted scenes that take over from the living sky around a seasonal day.
   Each is drawn by saver/index.html. Switching a day off in Settings also switches its scenes off. */
var SCENERY = [
  { id: "newyear", n: "New Year", occ: "newyear" },
  { id: "valentine", n: "Valentine's Day", occ: "valentine" },
  { id: "easter", n: "Easter", occ: "easter" },
  { id: "july4", n: "4th of July", occ: "july4" },
  { id: "halloween", n: "Halloween", occ: "halloween" },
  { id: "bonfire", n: "Bonfire Night", occ: "bonfire" },
  { id: "thanksgiving", n: "Thanksgiving", occ: "thanksgiving" },
  { id: "card", n: "Christmas card", occ: "christmas" },
  { id: "fireside", n: "Fireside", occ: "christmas" },
  { id: "village", n: "Village", occ: "christmas" },
  { id: "aurora", n: "Northern lights", occ: "christmas" },
  { id: "baubles", n: "Baubles", occ: "christmas" }
];
var saver = { on: false, list: [], at: 0, timer: 0, fade: 0, preview: "", night: false };
function sceneryHere() {
  var here = occasionsHere().map(function (o) { return o.id; });
  return SCENERY.filter(function (s) { return here.indexOf(s.occ) >= 0; });
}
/* Scenes start earlier than the decorations on the home screen, so there is time to enjoy them. */
function saverSeason(d) {
  var n = (d.getMonth() + 1) * 100 + d.getDate(), east, thanks;
  if (n === 1231 || n === 101) return "newyear";
  if (n >= 1201 || n <= 106) return "christmas";
  if (n >= 207 && n <= 214) return "valentine";
  if (n >= 701 && n <= 704 && S.country === "US") return "july4";
  thanks = thanksgivingDay(d.getFullYear());
  if (thanks) { thanks = Math.round((thanks - startOfDay(d)) / 86400000); if (thanks >= 0 && thanks <= 7) return "thanksgiving"; }
  if (n >= 1017 && n <= 1031) return "halloween";
  if (n >= 1101 && n <= 1105 && S.country === "GB") return "bonfire";
  east = Math.round((startOfDay(d) - easterSunday(d.getFullYear())) / 86400000);
  return east >= -14 && east <= 1 ? "easter" : "";
}
function saverToday() {
  var occ = saverSeason(new Date());
  if (!S.saver || !occ || S.occasionsOff.indexOf(occ) >= 0) return [];
  return sceneryHere().filter(function (s) { return s.occ === occ; }).map(function (s) { return s.id; });
}
function saverStart(only) {
  saver.list = only ? [only] : saverToday(); saver.preview = only || "";
  if (!saver.list.length) return false;
  saver.on = true; saver.at = Math.floor(Math.random() * saver.list.length);
  saverShow();
  clearInterval(saver.timer);
  if (saver.list.length > 1) saver.timer = setInterval(function () { saver.at = (saver.at + 1) % saver.list.length; saverShow(); }, 60000);
  return true;
}
function saverSound() {        // never over the radio, and not at night unless it is being tried out
  var h = new Date().getHours();
  return S.saverSound && !radio.on && !jb.active && (saver.preview || saver.night || (h >= 7 && h < 22));
}
function saverShow() {
  var id = saver.list[saver.at], f = $("sbScene"), loud = saverSound(), own = /card|fireside|village|aurora|baubles/.test(id) ? "village" : id;
  $("sbMusic").className = (loud ? "" : "muted") + (radio.on || jb.active ? " gone" : "");      // nothing to offer while something else is playing
  var tune = loud ? "saver/index.html?tune=only&scene=" + own : "about:blank";
  if ($("sbTune").getAttribute("src") !== tune) $("sbTune").setAttribute("src", tune);
  f.style.opacity = 0; clearTimeout(saver.fade);
  saver.fade = setTimeout(function () {
    f.setAttribute("src", "saver/index.html?tune=0&scene=" + id + (loud ? "" : "&sound=0"));
    saver.fade = setTimeout(function () { f.style.opacity = 1; }, 900);
  }, f.getAttribute("src") === "about:blank" ? 0 : 700);
}
/* The living sky stays up until a scene has really arrived, so a scene that won't load never leaves a black screen. */
$("sbScene").addEventListener("load", function () {
  var src = $("sbScene").getAttribute("src"); if (!saver.on || src === "about:blank") return;
  try { if (!$("sbScene").contentWindow.location.href || /^about:/.test($("sbScene").contentWindow.location.href)) return; } catch (e) {}   // a page may not look inside a file:// frame: that is fine
  $("standby").classList.add("scene");
});
/* The button on the screensaver itself. Turning it on by hand counts at night too, until the screensaver ends. */
$("sbMusic").onclick = function () {
  var on = !saverSound(); saver.night = on; if (on || saver.preview || new Date().getHours() >= 7 && new Date().getHours() < 22) { S.saverSound = on; save(); }
  if (on) { saverShow(); } else { $("sbMusic").className = "muted"; $("sbTune").setAttribute("src", "about:blank"); try { $("sbScene").contentWindow.postMessage("music off", "*"); } catch (e) {} }
  $("sbMusic").classList.add("lit"); clearTimeout(saver.lit); saver.lit = setTimeout(function () { $("sbMusic").classList.remove("lit"); }, 3000);
};
function saverStop() {
  if (!saver.on) return;
  saver.on = false; saver.preview = ""; saver.night = false; clearInterval(saver.timer); clearTimeout(saver.fade);
  $("standby").classList.remove("scene"); $("sbScene").style.opacity = 0;
  saverEnd($("sbScene")); saverEnd($("sbTune"));
}
/* The scene is told to let go of its pictures and sound before its page is taken away, so nothing is left behind to slow the home screen. */
function saverEnd(f) { try { f.contentWindow.postMessage("stop", "*"); } catch (e) {} setTimeout(function () { if (!saver.on) f.setAttribute("src", "about:blank"); }, 60); }
function saverPage() {
  return "<p>Around these days a painted scene takes over when the screen has been left alone. The rest of the year you get the living sky. Tap a picture to see it now. There is a music button on the screensaver too.</p><div class=pick>" +
    '<button id="svOn" class="' + (S.saver ? "on" : "") + '">Festive screensavers ' + (S.saver ? "on" : "off") + '</button><button id="svSound" class="' + (S.saverSound ? "on" : "") + '">Music and sounds ' + (S.saverSound ? "on" : "off") + "</button></div>" +
    "<div class=svGrid>" + sceneryHere().map(function (s) {
      return '<button data-saver="' + s.id + '" class="' + (S.saver && S.occasionsOff.indexOf(s.occ) < 0 ? "" : "off") + '"><img alt="" src="saver/' + s.id + '.webp"><b>' + s.n + "</b></button>"; }).join("") + "</div>" +
    "<p class=dim>To leave one out, turn its day off under Seasonal days.</p>";
}
function saverTap(e) {
  var b = e.target.closest("button"); if (!b) return;
  if (b.id === "svOn") S.saver = !S.saver; else if (b.id === "svSound") S.saverSound = !S.saverSound;
  else { if (b.dataset.saver) setTimeout(function () { enterStandby(b.dataset.saver); }, 150); return; }
  save(); paintSetup();
}

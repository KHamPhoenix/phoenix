/* Puts it all together: the clock, standby, and starting up. */
var standby = { on: false, touched: Date.now() };
function tick() {
  var n = new Date(), f = festiveNow();
  $("clock").textContent = $("sbClock").textContent = clockText(n);
  $("date").textContent = dateText(n) + (f ? "  " + f.badge : ""); $("sbDate").textContent = dateText(n);
}
/* After a few quiet minutes: a big clock over the living sky, dimmed at night. */
/* Something is going on, so the screensaver waits: music of any kind, a timer, or another app or website on the screen. */
function inUse() {
  return radio.on || jb.active && (!jbAudio.paused || !!jb.waiting) || tm.running || tm.ringing || arr.on || !!Native && (!Native.inFront() || !SND.ours() && !!Native.soundOn && Native.soundOn());
}
function enterStandby(scene) {
  arrEnd(); closeScreens(); standby.on = true; saverStart(scene); $("standby").appendChild($("skyCanvas")); $("standby").classList.add("on"); skyHi(true); $("skyCanvas").style.cssText = ""; dim();
}
function wake() {
  standby.touched = Date.now();
  if (!standby.on) return;
  if (saver.preview) setTimeout(function () { if (!standby.on) openSetup("saver"); }, 400);   // back to the page it was tried from
  saverStop(); standby.on = false; $("standby").classList.remove("on"); $("weather").insertBefore($("skyCanvas"), $("weather").firstChild); skyHi(false); dim();
}
function dim() { if (Native) Native.brightness(standby.on && !saver.preview && S.nightDim && (new Date().getHours() >= 22 || new Date().getHours() < 7) ? 0.08 : -1); }
/* The tap that ends the screensaver does nothing else: the rest of that tap is kept from whatever is underneath it. */
["pointerup", "mousedown", "mouseup", "touchend", "click", "contextmenu"].forEach(function (k) { addEventListener(k, function (e) { if (standby.eat) { e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault(); } }, { capture: true, passive: false }); });
["pointerdown", "keydown"].forEach(function (k) { addEventListener(k, function (e) { standby.eat = k === "pointerdown" && standby.on && !(e.target.closest && e.target.closest("#sbMusic")); if (standby.on && e.target.closest && e.target.closest("#sbMusic")) return; if (standby.on) { e.stopPropagation(); e.preventDefault(); } wake(); }, true); });
window.onBack = function () { if (tm.ringing) tmSilence(); else if (standby.on) wake(); else if (arr.on) arrEnd(); else if ($("timerScreen").classList.contains("big")) tmOverview(); else if (!fdBack()) closeScreens(); };
window.onHome = function () { wake(); arrEnd(); closeScreens(); loadApps(); paintTiles(); newApps(); };
function refreshAll() { tick(); paintWeather(); loadWeather(); loadApps(); paintTiles(); loadCalendars(); renderUpcoming(); paintRadio(); }
function checkUpdates() {
  if (!APP.updates || !Native) return;
  getJson(APP.updates, function (j) { if (j && j.tag_name && j.tag_name.replace(/^v/, "") !== Native.version()) $("stNew").textContent = "Version " + j.tag_name.replace(/^v/, "") + " is available. Run the installer again to get it."; });
}
document.title = APP.name;
[].forEach.call(document.querySelectorAll(".appName"), function (e) { e.textContent = APP.name; });
$("ver").textContent = Native ? Native.version() : "test";
applyLook(); setInterval(applyLook, 900000); if (APP.site) $("abSite").innerHTML = "<b>Get it only from " + esc(APP.site) + "</b><br>Free to use at home. Please share that link with friends, not copies of the files."; if (APP.tips) { var tipQ = qrcode(0, "M"); tipQ.addData("https://" + APP.tips); tipQ.make(); $("abTips").innerHTML = tipQ.createSvgTag({ cellSize: 4, margin: 8, scalable: true }) + "<p><b>Like it? You can buy KHam a coffee</b><br>Scan this with your phone, or go to " + esc(APP.tips) + ". There's no need to: everything in " + APP.name + " is free and stays that way.</p>"; } fit(); wireRadio(); wireApps(); wireSetup();
$("weather").onclick = openForecast; $("calendar").onclick = openMonth;
$("mPrev").onclick = function () { month.shift--; renderMonth(); };
$("mNext").onclick = function () { month.shift++; renderMonth(); };
onStick(); onExtras(); refreshAll(); startSky(); startFestive(); requestAnimationFrame(artFrame); checkUpdates(); newApps();
if (S.country && !S.stations.length) startStations();
setInterval(tick, 1000);
setInterval(function () { askNew(); renderUpcoming(); paintWeather(); if (standby.on) dim(); else if (inUse()) standby.touched = Date.now(); else if (S.done && Date.now() - standby.touched > S.standbyMinutes * 60000) enterStandby(); }, 30000);
setInterval(loadWeather, 900000); setInterval(loadCalendars, 1200000); setInterval(checkUpdates, 86400000);
if (!S.done) openSetup("hello", true);

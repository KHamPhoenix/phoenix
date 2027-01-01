/* When an app has just been put on, ask where it should go. Each app is asked about once. */
var fresh = { list: [], now: null, toArrange: false };
var PLACES = [["home", "Home screen", "With its own moving picture", "squares"], ["video", "Video", "With the films and TV", "video"], ["music", "Music", "With the music apps", "music"], ["games", "Games", "With the games", "games"], ["none", "Just All apps", "You can move it later", ""]];
function newApps() {                  // compares what is installed with what was there last time
  if (!apps.length) return;
  var ids = apps.map(function (a) { return a.p; });
  if (!S.seenApps) { S.seenApps = ids; save(); return; }        // the first look: everything here already is left as it is
  fresh.list = fresh.list.filter(function (a) { return ids.indexOf(a.p) >= 0; });
  apps.forEach(function (a) {
    if (S.seenApps.indexOf(a.p) >= 0) return;
    if (/^com\.facebook\./.test(a.p)) return;          // one of the Portal's own, put back
    if (!(extras.arcade && /^com\.retroarch/.test(a.p))) { fresh.list.push({ p: a.p, n: a.n }); S.recent = [a.p].concat(S.recent).slice(0, 6); }
  });
  var seen = ids.slice().sort().join(); if (seen !== S.seenApps.slice().sort().join()) { S.seenApps = ids; save(); }
  if (fresh.now && ids.indexOf(fresh.now.p) < 0) { fresh.now = null; closeScreens(); }
  askNew();
}
function askNew() {                   // never over something else: it waits for the home screen to be showing
  if (fresh.now || !fresh.list.length || !S.done || standby.on || arr.on || tm.ringing || document.querySelector(".screen.open") || (Native && !Native.inFront())) return;
  fresh.now = fresh.list.shift(); openScreen("newApp"); paintNew();
}
function placesFor(t) { return ["video", "music", "games"].filter(function (k) { return inGroup(k).some(function (x) { return same(x, t); }); }); }
function paintNew() {
  var t = fresh.now, left = fresh.list.length, has = placesFor(t), where = has.map(function (k) { return builtin(k).n; }).join(" and ");
  $("naTitle").textContent = t.n + " is ready";
  $("naWhat").innerHTML = appIcon(t) + "<span>" + (has.length ? "It's in <b>" + where + "</b> already. Would you like it anywhere else?" : "Where would you like it?") + "</span>";
  $("naGrid").innerHTML = PLACES.filter(function (p) { return has.indexOf(p[0]) < 0; }).map(function (p) {
    return '<button data-v="' + p[0] + '">' + (p[3] && LINE[p[3]] ? '<svg viewBox="0 0 24 24" aria-hidden="true">' + LINE[p[3]] + "</svg>" : p[0] === "home" ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11l9-7 9 7M5 10v10h5v-6h4v6h5V10"/></svg>' : '<span class="icon dots">' + new Array(10).join("<i></i>") + "</span>") +
      "<b>" + (p[0] === "none" && has.length ? "No, leave it there" : p[1]) + "</b><small>" + (p[0] === "none" && has.length ? "It's in All apps too" : p[2]) + "</small></button>"; }).join("");
  $("naMore").innerHTML = left ? "<span>" + left + (left === 1 ? " more app" : " more apps") + ' to go</span><button class="pill" data-v="rest">Leave them all in All apps</button>' : "";
}
function placeNew(v) {
  var t = fresh.now; fresh.now = null;
  if (v === "rest") { fresh.list = []; closeScreens(); return; }
  if (v === "home") {
    if (pinnedAt(t) < 0) {
      if (S.tiles.length >= 13) { closeScreens(); arrStart(); toast("The home screen is full. Hide a button, then tap the plus on " + t.n + "."); return; }
      togglePin(t);
    }
    fresh.toArrange = true; openLook(t); return;          // its picture first, then where it goes in the line
  }
  if (v !== "none") {
    var own = S.groups[v] = S.groups[v] || { add: [], hide: [] };
    own.hide = own.hide.filter(function (x) { return x !== t.p; }); if (own.add.indexOf(t.p) < 0) own.add.push(t.p);
    if (pinnedAt({ b: v }) < 0 && S.tiles.length < 13) S.tiles.push({ b: v });
    save(); paintTiles(); toast(t.n + " is in " + builtin(v).n);
  }
  closeScreens(); setTimeout(askNew, 400);
}
$("naGrid").onclick = $("naMore").onclick = function (e) { var b = e.target.closest("[data-v]"); if (b) placeNew(b.getAttribute("data-v")); };
onClose.newApp = function () { if (fresh.now) { fresh.now = null; setTimeout(askNew, 400); } };     // Close or Back: it stays in All apps
onClose.look = (function (was) { return function () { was(); setTimeout(function () { if (!document.querySelector(".screen.open")) fresh.toArrange = false; }, 50); }; })(onClose.look);
window.onAppsChanged = function () {
  loadApps(); paintTiles();
  if ($("appsScreen").classList.contains("open")) paintApps(); if ($("group").classList.contains("open")) paintGroup();
  newApps();
};

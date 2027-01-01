/* The picture buttons along the bottom, the Music, Video and Games screens, and the list of everything installed. */
var apps = [];
var LINE = {
  radio: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M7 8 17 3"/><circle cx="8.5" cy="14" r="2.5"/><path d="M14.5 12.5h3.5M14.5 15.5h3.5"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  video: '<rect x="2.5" y="5" width="19" height="13" rx="2.5"/><path d="m10 8.8 5 2.7-5 2.7zM8 21h8"/>',
  browser: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.8 3 2.8 15 0 18M12 3c-2.8 3-2.8 15 0 18"/>',
  games: '<rect x="2" y="7" width="20" height="11" rx="5.5"/><path d="M7 12.5h4M9 10.5v4"/><circle cx="15.5" cy="11.5" r="1"/><circle cx="18" cy="13.5" r="1"/>',
  phone: '<path d="M6 3h3l2 5-2.5 1.8a12 12 0 0 0 5.7 5.7L16 13l5 2v3a3 3 0 0 1-3 3A15 15 0 0 1 3 6a3 3 0 0 1 3-3z"/>',
  chat: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8 9.5h8M8 12.5h5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3.5 7 8.500 6 8.500-6"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.500"/>',
  photo: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.500" cy="9.500" r="1.800"/><path d="m4 18 5.500-5 3 2.500 3.500-4 4.500 5"/>',
  book: '<path d="M12 6c-2-1.600-5-2-8-1.700V18c3-.3 6 .1 8 1.700 2-1.600 5-2 8-1.700V4.300C17 4 14 4.400 12 6zM12 6v13.500"/>',
  news: '<rect x="3.500" y="4" width="17" height="16" rx="2"/><path d="M7 8h10M7 12h4.500M7 16h4.500M14.500 12h2.500v4h-2.500z"/>',
  map: '<path d="M12 21s7-6.200 7-11a7 7 0 0 0-14 0c0 4.800 7 11 7 11z"/><circle cx="12" cy="10" r="2.500"/>',
  cart: '<path d="M3 4h2.500l2.200 11h9.800L20 7.500H6.500"/><circle cx="9" cy="19" r="1.400"/><circle cx="16.500" cy="19" r="1.400"/>',
  house: '<path d="m3.500 11.500 8.500-7.500 8.500 7.500M6 10v10h12V10M10 20v-6h4v6"/>',
  heart: '<path d="M12 20S4 15 4 9.300A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.300C20 15 12 20 12 20z"/>',
  star: '<path d="m12 3.500 2.600 5.500 6 .8-4.400 4.200 1.100 6-5.300-3-5.300 3 1.100-6L3.400 9.800l6-.8z"/>',
  food: '<path d="M5 11h14a7 7 0 0 1-14 0zM3.500 20.500h17M9 3.500c-1 1.200 1 2.300 0 3.500M13 3.500c-1 1.200 1 2.300 0 3.500"/>',
  arcade: '<path d="M6 21V9l1.500-6h9L18 9v12z"/><path d="M8.500 6h7v4.500h-7zM6 13h12M9 13v-1.500M9 16.500h1.500M13.500 16.500H15"/>',
  jukebox: '<path d="M5 21V10a7 7 0 0 1 14 0v11z"/><path d="M8.5 21v-9a3.500 3.500 0 0 1 7 0v9"/><circle cx="12" cy="13.500" r="1.500"/><path d="M3.500 21h17"/>',
  tools: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100"/>'
};
var BUILT = [{ b: "radio", n: "Radio", art: "radio|F5B544" }, { b: "music", n: "Music", art: "bars|22D3EE" }, { b: "video", n: "Video", art: "film|FB923C" }, { b: "browser", n: "Browser", art: "globe|34D399" }, { b: "games", n: "Games", art: "grid|FF2E97" }, { b: "jukebox", n: "Jukebox", art: "record|FF8A3D" }, { b: "food", n: "Food", art: "bubbles|4ADE80" }, { b: "arcade", n: "Arcade", art: "pixels|FF2E97" }];
var PLAIN = ["aurora", "squares", "bounce", "waves", "rays", "blocks", "scan", "rings"];
function loadApps() {
  if (Native) { try { apps = JSON.parse(Native.apps()); } catch (e) { apps = []; } }
  else apps = [["com.netflix.mediaclient", "Netflix"], ["com.spotify.music", "Spotify"], ["com.retroarch", "RetroArch"], ["bbc.iplayer.android", "BBC iPlayer"], ["test.calls", "Calls"], ["test.camera", "Camera"], ["test.photos", "Photos"], ["test.settings", "Settings"]].map(function (a) { return { p: a[0], n: a[1] }; });
  apps.sort(function (a, b) { return a.n.localeCompare(b.n); });
  tidyRules();
}
function host(u) { return u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/.*$/, ""); }
function idOf(t) { return t.b || t.p || t.u; }
function hash(t) { return Math.abs((t.p || t.u || t.n).split("").reduce(function (h, c) { return h * 31 + c.charCodeAt(0) | 0; }, 7)); }
function artFor(t) {
  var own = S.looks[idOf(t)]; if (own && own.art) return own.art;
  if (t.b) return builtin(t.b).art;
  for (var k in KNOWN) if (KNOWN[k][t.p]) return KNOWN[k][t.p];
  if (t.u) {
    var all = SITES.video.concat(SITES.music), hit = all.filter(function (s) { return s.u === t.u; })[0] || all.filter(function (s) { return host(s.u) === host(t.u); })[0];
    if (hit) return hit.art;
  }
  return PLAIN[hash(t) % PLAIN.length] + "|" + COLOURS[hash(t) % COLOURS.length].slice(1);
}
function appIcon(t) {
  var sym = (S.looks[idOf(t)] || {}).sym || t.b;
  if (sym && LINE[sym]) return '<svg viewBox="0 0 24 24" aria-hidden="true">' + LINE[sym] + "</svg>";
  return '<span class="icon" style="background:' + COLOURS[hash(t) % COLOURS.length] + '">' + esc(t.n.slice(0, 1).toUpperCase()) + (t.p && Native ? '<img alt="" src="https://icon.local/' + encodeURIComponent(t.p) + '" onerror="this.remove()">' : "") + "</span>";
}
function builtin(b) { return BUILT.filter(function (x) { return x.b === b; })[0]; }
function same(a, b) { return a.b ? a.b === b.b : a.p ? a.p === b.p : !!a.u && a.u === b.u; }
function pinnedAt(t) { for (var i = 0; i < S.tiles.length; i++) if (same(t, S.tiles[i])) return i; return -1; }
function togglePin(t) {
  var i = pinnedAt(t);
  if (i >= 0) S.tiles.splice(i, 1);
  else if (S.tiles.length >= 13) { toast("The home screen holds thirteen buttons. Take one off first."); return; }
  else S.tiles.push(t.b ? { b: t.b } : t.p ? { p: t.p, n: t.n } : { u: t.u, n: t.n });
  save(); paintTiles();
}
function installed(p) { return apps.some(function (a) { return a.p === p; }); }
function paintTiles() {
  var list = S.tiles.filter(function (t) { return t.b ? t.b === "jukebox" ? stick.on : t.b === "food" ? extras.recipes || extras.calories : t.b === "arcade" ? extras.arcade : t.b !== "games" || inGroup("games").length : t.u || installed(t.p); });
  $("tiles").innerHTML = list.map(function (t) { return '<button data-t="' + S.tiles.indexOf(t) + '"' + (t.b ? ' data-b="' + t.b + '"' : "") + ' data-art="' + artFor(t) + '" style="--vc:#' + artFor(t).split("|")[1] + '">' + appIcon(t) + "<b>" + esc(t.b ? builtin(t.b).n : t.n) + "</b></button>"; }).join("") +
    '<button id="allApps" data-art="squares|818CF8" style="--vc:#818CF8"><span class="icon dots">' + new Array(10).join("<i></i>") + "</span><b>All apps</b></button>";
  $("tiles").className = (list.length > 11 ? "slim many " : list.length > 7 ? "slim " : "") + "st-" + S.style; $("tiles").style.setProperty("--n", Math.ceil((list.length + 1) / 2));
  startArt("home", $("tiles")); paintNow();
  if ($("events").firstChild) renderUpcoming();      // the calendar box may have changed height
}
function openTile(t) {
  if (t.b === "radio") openRadio(); else if (t.b === "jukebox") openJukebox(); else if (t.b === "food") openFood(); else if (t.b === "arcade") openArcade(); else if (t.b === "browser") goTo("https://www.google.com/"); else if (t.b) openGroup(t.b);
  else if (t.u) { if ((radio.on || jb.active) && ["video", "music"].some(function (k) { return SITES[k].some(function (s) { return s.u === t.u; }); })) { jbQuiet(); if (radio.on) stopRadio(); } goTo(t.u); }
  else {
    if (KNOWN.video[t.p] || KNOWN.music[t.p]) { jbQuiet(); if (radio.on) stopRadio(); }    // don't talk over it
    if (!Native) { toast("Apps only open on the device"); return; }
    opening(t.n); setTimeout(function () { if (!Native.openApp(t.p)) { openedNow(); toast("Couldn't open " + t.n); } }, 60);
  }
}
function goTo(u) { if (Native) Native.openUrl(u); else window.open(u); }
/* ---- the Music, Video and Games screens ---- */
/* A website steps aside as soon as the real app for the same service is installed. */
function sitesFor(kind) { return SITES[kind].filter(function (s) { return !s.p.some(installed); }).map(function (s) { return { u: s.u, n: s.n, art: s.art }; }); }
var group = { kind: "video", edit: false };
function inGroup(kind) {          // RetroArch belongs to the Arcade when that is on, so it doesn't bring up a Games button as well
  var own = S.groups[kind] || { add: [], hide: [] };
  return apps.filter(function (a) { return KNOWN[kind][a.p] && !(extras.arcade && /^com\.retroarch/.test(a.p)) || own.add.indexOf(a.p) >= 0; }).concat(sitesFor(kind)).filter(function (t) { return own.hide.indexOf(t.p || t.u) < 0; });
}
function openGroup(kind) { group.kind = kind; group.edit = false; loadApps(); openScreen("group"); $("stage").classList.add("grouped"); paintGroup(); }
onClose.group = function () { $("stage").classList.remove("grouped"); arts.group = []; };
function paintGroup() {
  var list = inGroup(group.kind), all = sitesFor(group.kind).concat(apps), n = list.length, tall = $("stage").className.indexOf("tall") >= 0;
  $("gpTitle").textContent = group.edit ? "Choose what shows under " + builtin(group.kind).n : builtin(group.kind).n; $("gpEdit").textContent = group.edit ? "Done" : "Edit"; $("gpNone").textContent = "";
  $("gpGrid").className = group.edit ? "grid" : n > 8 ? "small" : "";
  if (group.edit) {
    $("gpGrid").style.cssText = ""; arts.group = [];
    $("gpGrid").innerHTML = all.map(function (t, i) { var on = list.some(function (x) { return same(x, t); }); return '<button data-g="' + i + '" class="' + (on ? "pinned" : "") + '">' + appIcon(t) + "<b>" + esc(t.n) + "</b><small>" + (on ? (t.u ? "Website, tap to remove" : "Tap to remove") : "Tap to add") + "</small></button>"; }).join(""); return;
  }
  n++;                       // the "Get more apps" card
  var cols = tall ? 2 : n <= 3 ? 3 : n <= 8 ? 4 : n <= 15 ? 5 : 6;
  $("gpGrid").style.gridTemplateColumns = "repeat(" + cols + ",minmax(0,1fr))"; $("gpGrid").style.gridAutoRows = n <= 8 ? "290px" : n <= 15 ? "190px" : n <= 18 ? "158px" : "146px";
  $("gpGrid").innerHTML = list.map(function (t, i) { var a = artFor(t); return '<button class="gp" data-g="' + i + '" data-art="' + a + '" style="--vc:#' + a.split("|")[1] + '">' + (t.p ? appIcon(t) : '<svg viewBox="0 0 24 24" aria-hidden="true">' + LINE[group.kind] + "</svg>") + "<b>" + esc(t.n) + "</b><small>" + (t.u ? "Website" : "") + "</small></button>"; }).join("") + '<button class="gp" id="gpMore" style="--vc:#8A93A1"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><b>Get more apps</b></button>';
  startArt("group", $("gpGrid"));
}
/* How to get the real apps. They can't be put on from the Portal itself, so this explains the computer part. */
function openMore() {
  var k = group.kind, own = (READY.here[S.country] || {})[k] || [];
  $("moList").textContent = own.concat(READY[k]).join(", ") + ".";
  openScreen("more");
}
/* ---- how one button looks: its moving picture, colour and icon ---- */
var HUES = ["F5B544", "FB923C", "F87171", "F43F5E", "FF2E97", "C084FC", "818CF8", "60A5FA", "22D3EE", "2DD4BF", "4ADE80", "A3E635", "FDE047", "CBD5E1"], looking = null;
function openLook(t) { looking = t; openScreen("look"); paintLook(); }
onClose.look = function () { arts.look = []; };
function setLook(key, v) { var id = idOf(looking), o = S.looks[id] = S.looks[id] || {}; if (v) o[key] = v; else delete o[key]; save(); paintTiles(); paintLook(); }
function paintLook() {
  var now = artFor(looking).split("|"), own = S.looks[idOf(looking)] || {}, keep = $("lkArt").scrollTop;
  $("lkTitle").textContent = looking.n + " button";
  $("lkShow").innerHTML = '<div id="lkTile" data-art="' + now.join("|") + '" style="--vc:#' + now[1] + '">' + appIcon(looking) + "<b>" + esc(looking.n) + "</b></div>"; $("lkShow").className = "st-" + S.style;
  $("lkArt").innerHTML = ART_NAMES.map(function (a) { return '<button data-v="' + a[0] + '" data-art="' + a[0] + "|" + now[1] + '" class="' + (a[0] === now[0] ? "on" : "") + '"><b>' + a[1] + "</b></button>"; }).join("");
  $("lkHue").innerHTML = HUES.map(function (h) { return '<button data-v="' + h + '" aria-label="Colour" style="background:#' + h + '" class="' + (h === now[1] ? "on" : "") + '"></button>'; }).join("");
  $("lkSym").innerHTML = (looking.b ? [] : [""]).concat(Object.keys(LINE)).map(function (k) { return '<button data-v="' + k + '" class="' + ((own.sym || looking.b || "") === k ? "on" : "") + '">' + (k ? '<svg viewBox="0 0 24 24" aria-hidden="true">' + LINE[k] + "</svg>" : "App's own") + "</button>"; }).join("");
  startArt("look", $("look")); $("lkArt").scrollTop = keep;
}
/* ---- everything installed ---- */
var appsEdit = false;
function openApps(edit) { appsEdit = !!edit; loadApps(); openScreen("appsScreen"); paintApps(); }
function everyApp(edit) { return (edit ? BUILT.filter(function (t) { return t.b === "jukebox" ? stick.on : t.b === "food" ? extras.recipes || extras.calories : t.b === "arcade" ? extras.arcade : t.b !== "games" || inGroup("games").length; }) : []).concat(S.tiles.filter(function (t) { return t.u; }), apps); }
function appButtons(edit, look) {
  return everyApp(edit).map(function (t, i) { return '<button data-a="' + i + '" class="' + (edit && pinnedAt(t) >= 0 ? "pinned" : "") + '">' + appIcon(t) + "<b>" + esc(t.n) + "</b>" + (edit ? "<small>" + (pinnedAt(t) < 0 ? "Tap to add" : look ? "Tap to change" : "On home screen") + "</small>" : "") + "</button>"; }).join("");
}
function paintApps() {
  $("apTitle").textContent = appsEdit ? "Choose home screen buttons" : "All apps";
  $("apEdit").textContent = appsEdit ? "Done" : "Choose home screen buttons";
  $("apGrid").innerHTML = appButtons(appsEdit, true);
  $("apWeb").style.display = $("apStyle").style.display = appsEdit ? "" : "none";
  $("apStyle").innerHTML = "<span>Button style</span>" + [["classic", "Classic"], ["neon", "Neon"], ["glass", "Glass"]].map(function (s) { return '<button data-v="' + s[0] + '" class="' + (S.style === s[0] ? "on" : "") + '">' + s[1] + "</button>"; }).join("");
}
function siteAddress(v) {
  v = v.trim(); if (!v) return "";
  if (!/^https?:\/\//i.test(v)) v = "https://" + v;
  try { var u = new URL(v); return /\./.test(u.hostname) ? u.href : ""; } catch (e) { return ""; }
}
function wireApps() {
  $("tiles").onclick = function (e) {
    if (e.target.closest("#allApps")) { openApps(false); return; }
    var b = e.target.closest("[data-t]"); if (b) openTile(S.tiles[+b.getAttribute("data-t")]);
  };
  $("gpEdit").onclick = function () { group.edit = !group.edit; paintGroup(); if (!group.edit) paintTiles(); };
  $("gpGrid").onclick = function (e) {
    if (e.target.closest("#gpMore")) { openMore(); return; }
    var b = e.target.closest("[data-g]"); if (!b) return;
    var i = +b.getAttribute("data-g"); if (!group.edit) { openTile(inGroup(group.kind)[i]); return; }
    var t = sitesFor(group.kind).concat(apps)[i], id = t.p || t.u, own = S.groups[group.kind] = S.groups[group.kind] || { add: [], hide: [] }, was = inGroup(group.kind).some(function (x) { return same(x, t); });
    own.add = own.add.filter(function (x) { return x !== id; }); own.hide = own.hide.filter(function (x) { return x !== id; });
    (was ? own.hide : own.add).push(id); save(); paintGroup();
  };
  $("lkArt").onclick = function (e) { var b = e.target.closest("[data-v]"); if (b) setLook("art", b.getAttribute("data-v") + "|" + artFor(looking).split("|")[1]); };
  $("lkHue").onclick = function (e) { var b = e.target.closest("[data-v]"); if (b) setLook("art", artFor(looking).split("|")[0] + "|" + b.getAttribute("data-v")); };
  $("lkSym").onclick = function (e) { var b = e.target.closest("[data-v]"); if (b) setLook("sym", b.getAttribute("data-v")); };
  $("lkOff").onclick = function () { togglePin(looking); openApps(true); };
  $("lkDone").onclick = function () { if (fresh.toArrange) { fresh.toArrange = false; closeScreens(); arrStart(); toast("Now drag it where you want it, then tap Done."); } else openApps(true); };
  $("apStyle").onclick = function (e) { var v = e.target.getAttribute("data-v"); if (v) { S.style = v; save(); paintTiles(); paintApps(); } };
  $("apEdit").onclick = function () { appsEdit = !appsEdit; paintApps(); };
  $("apGrid").onclick = function (e) {
    var b = e.target.closest("[data-a]"); if (!b) return;
    var t = everyApp(appsEdit)[+b.getAttribute("data-a")];
    if (!appsEdit) { openTile(t); return; }
    if (pinnedAt(t) < 0) { togglePin(t); if (pinnedAt(t) < 0) return; }
    openLook(t);
  };
  $("apAdd").onclick = function () {
    var u = siteAddress($("apUrl").value), n = $("apName").value.trim();
    if (!u) { toast("Type a web address, such as example.com"); return; }
    togglePin({ u: u, n: n || new URL(u).hostname.replace(/^www\./, "") }); $("apUrl").value = $("apName").value = ""; paintApps();
  };
}

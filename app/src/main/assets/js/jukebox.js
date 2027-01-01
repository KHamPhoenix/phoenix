/* The Jukebox: music played straight from a memory stick. Android finds the songs (MusicStick.java) and hands them over
   as https://jukebox.local/... Nothing of this shows until the Jukebox is turned on. */
var JB_ROOT = "https://jukebox.local/", stick = { on: false, state: "off" };
var jb = { songs: [], ready: false, loading: false, view: "artists", sub: null, queue: [], pos: -1, shuffle: false, active: false, art: {}, byArtist: {}, artists: [], albums: [], bg: null };
var jbAudio = new Audio();
jbAudio.preload = "auto";
function jbEsc(s) { return esc(s == null ? "" : s); }
function jbOpen() { return $("jukebox").classList.contains("open"); }
function jbTime(s) { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ":" + (s % 60 < 10 ? "0" : "") + (s % 60); }
function jbKey(a) { return String(a || "Unknown").replace(/^the\s+/i, "").replace(/\s*(;|&|feat\.?|ft\.?|featuring|,).*$/i, "").trim().toLowerCase(); }
function jbArtistName(a) { return String(a || "Unknown artist").split(";")[0].trim(); }
function jbLetter(name) { var c = name.replace(/^the\s+/i, "").charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : "#"; }
var JB_STYLES = [["rock", "Rock", /rock|metal|alternative|indie|britpop|punk|grunge/i], ["pop", "Pop", /pop|top 40|vocal|new wave|swing|oldie/i],
  ["dance", "Dance", /dance|electr|house|trance|techno/i], ["soul", "Soul & R&B", /soul|r&b|funk|rap|hip|blues|motown|disco/i]];
function jbStyle(s) { for (var i = 0; i < JB_STYLES.length; i++) if (JB_STYLES[i][2].test(s.g || "")) return JB_STYLES[i][0]; return "more"; }
function jbCode(i) { return "ABCDEFGHJKLMNPQRSTUV".charAt(Math.floor(i / 20) % 20) + ((i % 20) + 1); }
function jbLoad() {
  if (jb.loading) return;
  jb.loading = true;
  fetch(JB_ROOT + "~songs").then(function (r) { return r.json(); }).then(function (list) {
    var by = {}, al = {}, now = jb.pos >= 0 ? jb.queue.map(function (s) { return s.id; }) : null;
    jb.songs = list.map(function (s, i) { s.i = i; s.an = jbArtistName(s.a); s.k = jbKey(s.a); s.yr = parseInt(s.y, 10) || 0; return s; });
    jb.byId = {}; jb.songs.forEach(function (s) { jb.byId[s.id] = s; });
    if (now) { var cur = jb.queue[jb.pos]; jb.queue = now.map(function (id, n) { return jb.byId[id] || jb.queue[n]; }); jb.pos = Math.max(0, jb.queue.indexOf(jb.byId[cur.id] || cur)); }
    jb.songs.forEach(function (s) {
      (by[s.k] = by[s.k] || { name: s.an, songs: [], art: "" }).songs.push(s);
      if (!by[s.k].art && s.art) by[s.k].art = s.art;
      if (!s.al) return;
      var who = s.aa || "", ak = s.al.toLowerCase() + "|" + (who ? jbKey(who) : s.id.replace(/[^/]*$/, ""));       // the same album name by two people stays two albums
      (al[ak] = al[ak] || { name: s.al, art: "", songs: [], artists: {}, who: who }).songs.push(s);
      al[ak].art = al[ak].art || s.art; al[ak].artists[s.an] = 1;
    });
    jb.byArtist = by;
    jb.artists = Object.keys(by).map(function (k) { by[k].k = k; return by[k]; }).sort(function (a, b) { return a.k < b.k ? -1 : 1; });
    jb.albums = Object.keys(al).map(function (k) { var a = al[k], n = Object.keys(a.artists); a.by = a.who || (n.length > 2 ? "Various artists" : n.join(" & ")); a.songs.sort(function (x, y) { return x.id < y.id ? -1 : 1; }); return a; })
      .filter(function (a) { return a.songs.length > 1; }).sort(function (a, b) { return a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1; });
    jb.ready = jb.songs.length > 0; jb.loading = false; jb.version = stick.version;
    if (jb.view === "albums" && jb.sub != null && !jb.albums[jb.sub] || jb.view === "artists" && jb.sub && !by[jb.sub]) jb.sub = null;
    if (jbOpen()) jbDraw();
  }).catch(function () { jb.loading = false; });
}
/* ---- the stick ---- */
var JB_HOW = "<ol><li>On a computer, copy your music onto a USB memory stick, in any folders you like. MP3, M4A, FLAC, OGG and WAV all work.</li><li>Plug the stick into the socket on the back. If yours is the wide kind, you need a small <b>USB-C to USB adapter</b>.</li><li>If this screen asks, tick <b>Use by default</b> and tap <b>OK</b>.</li></ol>";
window.onStick = function () {
  var was = stick.on;
  try { stick = Native ? JSON.parse(Native.stick()) : stick; } catch (e) {}
  if (stick.on !== was) {
    if (stick.on && pinnedAt({ b: "jukebox" }) < 0) { if (S.tiles.length >= 13) S.tiles.pop(); S.tiles.splice(Math.min(2, S.tiles.length), 0, { b: "jukebox" }); save(); }
    if (!stick.on) { jbQuiet(); jb.ready = false; jb.songs = []; if (jbOpen()) closeScreens(); }
    paintTiles();
  }
  if (stick.state === "ready" && stick.version !== jb.version) jbLoad();
  if (jb.waiting && !jbGone()) { var w = jb.waiting, s = jb.queue[jb.pos]; jb.waiting = null; if (s && s.id === w.id && jb.active) { jbHeal.tries = 0; jbResume(w.at); } }
  if (jbOpen()) jbDraw();
  if ($("setup").classList.contains("open") && at.step === "jukebox") paintSetup();
  keepAlive();
};
function jbGone() { return stick.state !== "ready" && stick.state !== "reading"; }
function jbSay() {        // what to show in place of the songs when there aren't any
  var t = { off: "", none: "<b>Plug in a memory stick with your music on it.</b>" + JB_HOW, asking: "<b>May Phoenix use the memory stick?</b><br>Tick <b>Use by default</b> in the question on the screen, then tap <b>OK</b>.",
    refused: "<b>Phoenix hasn't been allowed to read the stick.</b><br>It only reads. It never changes anything on it.<br><button data-again>Ask me again</button>", opening: "Found a stick. Opening it\u2026",
    empty: "<b>There isn't any music on this stick</b> that can be played here." + JB_HOW, error: "<b>The stick isn't answering.</b><br>Take it out, wait a few seconds and put it back. If it keeps happening, try another stick or adapter.<br><button data-again>Try again</button>" }[stick.state] || "";
  if (stick.state === "format") t = stick.detail === "ntfs" ? "<b>This stick is in a format the Portal can't read (NTFS).</b><br>On a Windows computer, copy anything you want to keep off it, then right-click the stick, choose <b>Format</b> and pick <b>exFAT</b>. That wipes the stick. Then copy your music back on." : "<b>This stick is in a format the Portal can't read.</b><br>It needs to be FAT32 or exFAT. Changing that on a computer wipes the stick, so copy off anything you want to keep first.";
  if (stick.state === "reading") t = "<b>Looking through your music\u2026</b><br>" + (stick.found ? stick.done + " of " + stick.found + " songs. This is only slow the first time." : "Finding the songs.") + "<div id=jbCount><i style='width:" + (stick.found ? Math.round(stick.done / stick.found * 100) : 2) + "%'></i></div>";
  if (stick.cannot && (stick.state === "empty" || stick.state === "ready")) t += "<br>" + stick.cannot + (stick.cannot === 1 ? " song is" : " songs are") + " in a format that can't be played here, such as WMA.";
  return '<div class="jbEmpty">' + t + "</div>";
}
function jbQuiet() { if (!jb.active) return; jbAudio.pause(); jb.active = false; paintNow(); }     // something else wants the speaker
function jukeboxPage() {
  var words = { none: "No memory stick is plugged in.", asking: "Waiting for you to allow the stick.", refused: "The stick hasn't been allowed.", opening: "Opening the stick.", reading: "Looking through the music: " + stick.done + " of " + stick.found + ".", ready: "Ready. " + stick.songs + " songs on a " + stick.detail + " stick.", empty: "The stick has no music that can be played here.", format: "The stick is in a format that can't be read.", error: "The stick isn't answering." }[stick.state] || "";
  return "<p>Plays your own music from a USB memory stick, on a proper record deck. The stick stays plugged in, and Phoenix keeps it awake so the music doesn't stop. It only ever reads the stick.</p>" +
    '<div class=pick><button id="jbOn" class="' + (stick.on ? "on" : "") + '">Jukebox ' + (stick.on ? "on" : "off") + "</button></div>" + (stick.on ? "<p>" + words + (stick.cannot ? " " + stick.cannot + " more can't be played here." : "") + "</p>" : "") + "<div class=jbHow>" + JB_HOW + "</div>";
}
function openJukebox() { openScreen("jukebox"); jbBgStart(); if (Native && stick.state === "error") Native.stickAgain(); jbDraw(); jbShowNow(); }
/* ---- the browsing side ---- */
function jbSetView(v, sub) {
  jb.view = v; jb.sub = sub || null;
  var t = document.querySelectorAll("#jbTabs button");
  for (var i = 0; i < t.length; i++) t[i].className = t[i].getAttribute("data-v") === v ? "on" : "";
  $("jbList").scrollTop = 0;
  jbDraw();
}
function jbStrips(list, from, inList) {
  var now = jb.pos >= 0 ? jb.queue[jb.pos] : null;
  return list.map(function (s, n) {
    return '<button type="button" class="jbStrip' + (now === s ? " now" : "") + '" data-s="' + s.i + '" data-n="' + n + '"><span class="c">' + jbCode(n + (from || 0)) + '</span><span class="w"><div class="t">' + jbEsc(s.t) + '</div><div class="a">' + jbEsc(s.an) + '</div></span>' + (inList ? '<span class="q rm" data-rm="' + s.i + '" aria-label="Remove from playlist">✕</span>' : '<span class="q" data-q="' + s.i + '" aria-label="Add">+</span>') + '</button>';
  }).join("");
}
function jbLetters(names) {
  var have = {}; names.forEach(function (n) { have[jbLetter(n)] = 1; });
  $("jbLetters").innerHTML = "#ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map(function (c) { return '<b data-l="' + c + '"' + (have[c] ? "" : ' class="off"') + ">" + c + "</b>"; }).join("");
  $("jbLetters").style.display = names.length > 30 ? "flex" : "none";
}
var jbShown = [];
function jbDraw() {
  var L = $("jbList"), keep = L.scrollTop, h = "", q = ($("jbSearch").value || "").trim().toLowerCase();
  jbShown = [];
  if (!jb.ready || jbGone()) { $("jbCrumb").textContent = ""; $("jbLetters").style.display = "none"; L.innerHTML = jbSay(); return; }
  if (q) {
    jbShown = jb.songs.filter(function (s) { return (s.t + " " + s.an + " " + (s.al || "")).toLowerCase().indexOf(q) >= 0; }).slice(0, 200);
    $("jbCrumb").textContent = jbShown.length + " found";
    h = '<div class="jbGrid">' + (jbShown.length ? jbStrips(jbShown) : '<div class="jbEmpty">Nothing matches "' + jbEsc(q) + '"</div>') + "</div>";
    $("jbLetters").style.display = "none";
  } else if (jb.view === "artists" && jb.sub) {
    var ar = jb.byArtist[jb.sub]; jbShown = ar.songs.slice().sort(function (a, b) { return a.t < b.t ? -1 : 1; });
    $("jbCrumb").innerHTML = '<span data-back="artists">‹ All artists</span>';
    h = '<div class="jbGrid"><div class="jbHead">' + jbEsc(ar.name) + "</div>" + jbStrips(jbShown) + "</div>";
    $("jbLetters").style.display = "none";
  } else if (jb.view === "artists") {
    $("jbCrumb").textContent = jb.artists.length + " artists · " + jb.songs.length + " songs";
    var last = "";
    h = '<div class="jbGrid">' + jb.artists.map(function (a) {
      var l = jbLetter(a.name), head = l !== last && jb.artists.length > 30 ? '<div class="jbHead" data-letter="' + l + '">' + l + "</div>" : ""; last = l;
      return head + '<button type="button" class="jbArtist" data-a="' + jbEsc(a.k) + '">' + (a.art ? '<img loading="lazy" src="' + JB_ROOT + a.art + '" alt="">' : "<i></i>") + '<span style="min-width:0"><b>' + jbEsc(a.name) + "</b><small>" + a.songs.length + (a.songs.length === 1 ? " song" : " songs") + "</small></span></button>";
    }).join("") + "</div>";
    jbLetters(jb.artists.map(function (a) { return a.name; }));
  } else if (jb.view === "albums" && jb.sub != null) {
    var al = jb.albums[jb.sub]; jbShown = al.songs;
    $("jbCrumb").innerHTML = '<span data-back="albums">‹ All albums</span>';
    h = '<div class="jbGrid"><div class="jbHead">' + jbEsc(al.name) + "</div>" + jbStrips(jbShown) + "</div>";
    $("jbLetters").style.display = "none";
  } else if (jb.view === "albums") {
    $("jbCrumb").textContent = jb.albums.length + " albums";
    var lastA = "";
    h = '<div class="jbGrid" style="grid-template-columns:repeat(auto-fill,minmax(190px,1fr))">' + jb.albums.map(function (a, n) {
      var l = jbLetter(a.name), head = l !== lastA && jb.albums.length > 30 ? '<div class="jbHead" data-letter="' + l + '">' + l + "</div>" : ""; lastA = l;
      return head + '<button type="button" class="jbAlbum" data-al="' + n + '">' + (a.art ? '<img loading="lazy" src="' + JB_ROOT + a.art + '" alt="">' : "<i></i>") + "<b>" + jbEsc(a.name) + "</b><small>" + jbEsc(a.by) + "</small></button>";
    }).join("") + "</div>";
    jbLetters(jb.albums.map(function (a) { return a.name; }));
  } else if (jb.view === "decades" && jb.sub) {
    var st = jb.sub, stName = st === "more" ? "Everything else" : JB_STYLES.filter(function (x) { return x[0] === st; })[0][1];
    jbShown = jb.songs.filter(function (s) { return jbStyle(s) === st; });
    jbMix(jbShown);
    $("jbCrumb").innerHTML = '<span data-back="decades">‹ All styles</span>';
    h = '<div class="jbGrid"><button type="button" class="jbBig" data-play="list">Play ' + stName + " · " + jbShown.length + " songs</button>" + jbStrips(jbShown) + "</div>";
    $("jbLetters").style.display = "none";
  } else if (jb.view === "decades") {
    $("jbCrumb").textContent = "";
    var cnt = {}; jb.songs.forEach(function (s) { var k = jbStyle(s); cnt[k] = (cnt[k] || 0) + 1; });
    var cols = { rock: ["#E8553E", "#8E2A1E"], pop: ["#D94F9B", "#8E5BD9"], dance: ["#3D7BD9", "#2A9D8F"], soul: ["#F29E38", "#B5651D"], more: ["#5B6170", "#2E3340"] };
    h = '<div class="jbGrid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr))"><button type="button" class="jbBig" data-play="all">Shuffle everything · ' + jb.songs.length + " songs</button>" +
      JB_STYLES.concat([["more", "Everything else"]]).filter(function (x) { return cnt[x[0]]; }).map(function (x) {
        return '<button type="button" class="jbDecade" data-d="' + x[0] + '" style="background:linear-gradient(135deg,' + cols[x[0]][0] + "," + cols[x[0]][1] + ')">' + x[1] + "<small>" + cnt[x[0]] + " songs</small></button>";
      }).join("") + "</div>";
    $("jbLetters").style.display = "none";
  } else if (jb.view === "lists") {
    jbDrawLists(); return;
  } else if (jb.view === "queue") {
    jbShown = jb.queue.slice(Math.max(0, jb.pos));
    $("jbCrumb").textContent = jbShown.length ? jbShown.length + " songs to go" : "";
    h = '<div class="jbGrid">' + (jbShown.length ? jbStrips(jbShown) : '<div class="jbEmpty">Nothing lined up yet · pick a song, or tap + on any song to play it next.</div>') + "</div>";
    $("jbLetters").style.display = "none";
  }
  L.innerHTML = h; if (keep) { L.style.scrollBehavior = "auto"; L.scrollTop = keep; L.style.scrollBehavior = ""; }
}
$("jbList").addEventListener("click", function (e) {
  if (e.target.closest("[data-again]")) { if (Native) Native.stickAgain(); return; }
  var t = e.target, q = t.closest ? t.closest("[data-q]") : null;
  if (q) { e.stopPropagation(); jbPlayNext(jb.songs[+q.getAttribute("data-q")]); return; }
  var s = t.closest ? t.closest(".jbStrip") : null;
  if (s) { jbStart(jbShown, +s.getAttribute("data-n")); return; }
  var a = t.closest ? t.closest(".jbArtist") : null; if (a) { jbSetView("artists", a.getAttribute("data-a")); return; }
  var al = t.closest ? t.closest(".jbAlbum") : null; if (al) { jbSetView("albums", al.getAttribute("data-al")); return; }
  var d = t.closest ? t.closest(".jbDecade") : null; if (d) { jbSetView("decades", d.getAttribute("data-d")); return; }
  var p = t.closest ? t.closest("[data-play]") : null;
  if (p) { if (p.getAttribute("data-play") === "all") jbShuffleAll(); else jbStart(jbShown, 0); }
});
$("jbCrumb").addEventListener("click", function (e) { var b = e.target.getAttribute && e.target.getAttribute("data-back"); if (b) jbSetView(b); });
(function () { var t = document.querySelectorAll("#jbTabs button"); for (var i = 0; i < t.length; i++) t[i].addEventListener("click", function () { $("jbSearch").value = ""; jbSetView(this.getAttribute("data-v")); }); })();
$("jbSearch").addEventListener("input", function () { jbDraw(); });
function jbLetterJump(e) {
  var t = e.touches ? e.touches[0] : e, el = document.elementFromPoint(t.clientX, t.clientY);
  if (!el || !el.getAttribute || !el.getAttribute("data-l")) return;
  var h = $("jbList").querySelector('[data-letter="' + el.getAttribute("data-l") + '"]');
  if (h) { $("jbList").style.scrollBehavior = "auto"; $("jbList").scrollTop = h.offsetTop - 4; $("jbList").style.scrollBehavior = ""; }
  if (e.cancelable) e.preventDefault();
}
$("jbLetters").addEventListener("touchstart", jbLetterJump, { passive: false });
$("jbLetters").addEventListener("touchmove", jbLetterJump, { passive: false });
$("jbLetters").addEventListener("click", jbLetterJump);
/* ---- playing ---- */
function jbMix(a) { for (var i = a.length - 1; i > 0; i--) { var k = Math.floor(Math.random() * (i + 1)), x = a[i]; a[i] = a[k]; a[k] = x; } return a; }
function jbStart(list, n) {
  if (!list.length) return;
  jb.queue = list.slice(); jb.pos = Math.max(0, n);
  if (jb.shuffle) { var cur = jb.queue.splice(jb.pos, 1)[0]; jbMix(jb.queue); jb.queue.unshift(cur); jb.pos = 0; }
  jbPlayPos();
}
function jbShuffleAll() { if (!jb.ready || jbGone()) { if (!jbOpen()) openJukebox(); return; } var w = jb.shuffle; jb.shuffle = true; jbStart(jb.songs, Math.floor(Math.random() * jb.songs.length)); jb.shuffle = w; jbShowShuffle(); }
function jbPlayNext(s) {
  if (jb.pos < 0) { jbStart([s], 0); return; }
  jb.queue.splice(jb.pos + 1, 0, s);
  toast("Up next: " + s.t);
  jbShowNow();
}
function jbPlayPos() {
  jb.waiting = null;
  var s = jb.queue[jb.pos]; if (!s) return;
  if (radio.on) stopRadio();
  jb.active = true;
  jbAudio.src = JB_ROOT + s.f;
  var p = jbAudio.play(); if (p && p.catch) p.catch(function () {});
  jbShowNow();
  if (jbOpen() && (jb.view === "queue" || jbShown.indexOf(s) >= 0)) jbDraw();
}
function jbStep(by) {
  if (jb.pos < 0) { jbShuffleAll(); return; }
  if (by < 0 && jbAudio.currentTime > 4) { jbAudio.currentTime = 0; return; }
  var n = jb.pos + by;
  if (n >= jb.queue.length) { jbShuffleAll(); return; }   // the jukebox never runs dry: carry on with a random mix
  jb.pos = Math.max(0, n); jbPlayPos();
}
function jbToggle() {
  if (jb.pos < 0) { jbShuffleAll(); return; }
  if (jbAudio.paused) { if (radio.on) stopRadio(); jb.active = true; jbAudio.play(); } else jbAudio.pause();
}
function jbShowShuffle() { $("jbShuf").className = jb.shuffle ? "on" : ""; }
function jbShowNow() {
  var s = jb.queue[jb.pos];
  $("jbTitle").textContent = s ? s.t : "Pick a song";
  $("jbArtist").textContent = s ? s.an : "or tap Shuffle for a surprise";
  $("jbAlbum").textContent = s ? [s.al, s.yr || ""].filter(Boolean).join(" · ") : "";
  $("jbLabel").style.backgroundImage = s && s.art ? 'url("' + JB_ROOT + s.art + '")' : "";
  var nx = jb.queue[jb.pos + 1];
  $("jbNext").textContent = nx ? "Up next: " + nx.t + " · " + nx.an : "";
  var on = !jbAudio.paused && !!s;
  $("jbRec").className = on ? "spin" : "";
  $("jbArm").setAttribute("class", on ? "on" : "");
  $("jbPlayIcon").innerHTML = on ? '<path d="M6 4.5h4.5v15H6zM13.5 4.5H18v15h-4.5z"/>' : '<path d="M7 4.5v15l13-7.5z"/>';
  if (jb.active) paintNow();
}
function jbBar() {        // the bar along the bottom of the home screen shows the jukebox while it plays
  var s = jb.queue[jb.pos]; if (!jb.active || !s) return;
  var on = !jbAudio.paused;
  $("npName").textContent = s.t; $("npState").textContent = s.an + (on ? "" : " \u00b7 paused");
  $("npIcon").innerHTML = s.art ? '<img class="logo" alt="" src="' + JB_ROOT + s.art + '">' : '<span class="badge" style="background:#FF8A3D">' + esc(s.t.slice(0, 1).toUpperCase()) + "</span>";
  $("play").className = on ? "round on" : "round"; $("play").setAttribute("aria-label", on ? "Pause" : "Play");
}
/* a song plays right to its end; if the stick hiccups part-way it picks up where it stopped (up to 3 tries),
   and when the list runs out the jukebox stops instead of carrying on with random songs */
var jbHeal = { pos: -1, src: "", tries: 0, at: 0 };
function jbLength() { var s = jb.queue[jb.pos] || {}; var d = jbAudio.duration; return s.d || (isFinite(d) ? d : 0); }
function jbResume(at) {
  var s = jb.queue[jb.pos]; if (!s) return false;
  if (jbGone()) { jb.waiting = { id: s.id, at: at }; jbShowNow(); return true; }
  if (jbHeal.pos !== jb.pos || jbHeal.src !== s.f) jbHeal = { pos: jb.pos, src: s.f, tries: 0, at: 0 };
  if (jbHeal.tries >= 3) return false;
  jbHeal.tries++; jbHeal.at = at;
  jbAudio.src = JB_ROOT + s.f + "?r=" + jbHeal.tries;
  var go = function () { jbAudio.removeEventListener("loadedmetadata", go); try { jbAudio.currentTime = at; } catch (e) {} var p = jbAudio.play(); if (p && p.catch) p.catch(function () {}); };
  jbAudio.addEventListener("loadedmetadata", go);
  jbAudio.load();
  return true;
}
function jbFinished() {
  if (jb.pos + 1 < jb.queue.length) { jb.pos++; jbPlayPos(); return; }
  jbAudio.pause(); try { jbAudio.currentTime = 0; } catch (e) {}   // end of the list: stop here
  jbShowNow();
}
jbAudio.addEventListener("ended", function () {
  var at = jbAudio.currentTime, len = jbLength();
  if (len && at < len - 3 && jbResume(Math.max(0, at - 1))) return;   // stopped early: carry on from there
  jbFinished();
});
jbAudio.addEventListener("play", jbShowNow);
jbAudio.addEventListener("pause", jbShowNow);
jbAudio.addEventListener("error", function () {
  if (jb.pos < 0 || !jb.active) return;
  var at = jbAudio.currentTime || jbHeal.at || 0;
  setTimeout(function () { if (!jbResume(Math.max(0, at - 1))) jbFinished(); }, 800);
});
jbAudio.addEventListener("timeupdate", function () {
  if (!jbOpen()) return;
  var d = jbAudio.duration || (jb.queue[jb.pos] || {}).d || 0;
  $("jbFill").style.width = d ? Math.min(100, jbAudio.currentTime / d * 100) + "%" : "0";
  $("jbCur").textContent = jbTime(jbAudio.currentTime); $("jbDur").textContent = jbTime(d);
});
$("jbBar").addEventListener("click", function (e) { var r = this.getBoundingClientRect(), d = jbAudio.duration; if (d) jbAudio.currentTime = d * Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)); });
$("jbPlay").addEventListener("click", jbToggle);
$("jbPrev").addEventListener("click", function () { jbStep(-1); });
$("jbNextBtn").addEventListener("click", function () { jbStep(1); });
$("jbShuf").addEventListener("click", function () { if (jb.pos < 0) { jbShuffleAll(); return; } jb.shuffle = !jb.shuffle; jbShowShuffle(); if (jb.shuffle) { var rest = jb.queue.splice(jb.pos + 1); jbMix(rest); jb.queue = jb.queue.concat(rest); jbShowNow(); } });
/* the home screen's play bar works the jukebox while it's the one playing */
["prev", "play", "next", "bar"].forEach(function (id) {
  $(id).addEventListener("click", function (e) {
    if (!jb.active || radio.on) return;
    if (id === "bar" && e.target.closest("#prev,#play,#next")) return;
    e.stopImmediatePropagation(); e.preventDefault();
    if (id === "bar") openJukebox(); else if (id === "play") jbToggle(); else jbStep(id === "next" ? 1 : -1);
  }, true);
});
/* ---- the lit-up jukebox glow behind everything: bubbles rising up two neon tubes ---- */
function jbBgStart() {
  if (jb.bg) return;
  var cv = $("jbBg"), ctx = cv.getContext("2d"), W = cv.width, H = cv.height, bub = [], last = 0, t = 0;
  for (var i = 0; i < 26; i++) bub.push({ x: Math.random(), y: Math.random() * H, r: 1.5 + Math.random() * 3, v: 10 + Math.random() * 20, side: i % 2 });
  jb.bg = true;
  (function loop(ts) {
    window.requestAnimationFrame(loop);
    if (!jbOpen() || ts - last < 33) return;
    var dt = Math.min(0.1, (ts - last) / 1000); last = ts; t += dt;
    ctx.clearRect(0, 0, W, H);
    var hues = [[255, 70, 110], [255, 170, 60], [255, 230, 110], [80, 220, 200], [120, 140, 255]];
    for (var s = 0; s < 2; s++) {
      var x = s ? W - 9 : 9;
      var g = ctx.createLinearGradient(0, 0, 0, H);
      for (var k = 0; k < 5; k++) { var c = hues[(k + Math.floor(t * 0.6)) % 5]; g.addColorStop(k / 4, "rgba(" + c[0] + "," + c[1] + "," + c[2] + ",0.55)"); }
      ctx.fillStyle = g; ctx.fillRect(x - 5, 0, 10, H);
      ctx.globalAlpha = 0.18; ctx.fillRect(x - 16, 0, 32, H); ctx.globalAlpha = 1;
    }
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    bub.forEach(function (b) {
      b.y -= b.v * dt; if (b.y < -5) { b.y = H + 5; b.x = Math.random(); }
      var x = (b.side ? W - 9 : 9) + (b.x - 0.5) * 6 + Math.sin(t * 2 + b.y * 0.05) * 1.5;
      ctx.beginPath(); ctx.arc(x, b.y, b.r * 0.6, 0, 6.283); ctx.fill();
    });
  })(0);
}

/* ---- jukebox playlists: named, saved on the Portal ---- */
var JB_PL_KEY = "jbPlaylists", jbPl = [];
try { jbPl = JSON.parse(localStorage.getItem(JB_PL_KEY) || "[]") || []; } catch (e) { jbPl = []; }
function jbPlSave() { try { localStorage.setItem(JB_PL_KEY, JSON.stringify(jbPl)); } catch (e) {} }
function jbPlGet(id) { for (var i = 0; i < jbPl.length; i++) if (jbPl[i].id === id) return jbPl[i]; return null; }
function jbPlSongs(p) { if (!jb.byId) jb.byId = {}; return p.songs.map(function (id) { return jb.byId[id]; }).filter(Boolean); }
function jbMosaic(p) {
  var arts = [], seen = {};
  jbPlSongs(p).forEach(function (s) { if (s.art && !seen[s.art] && arts.length < 4) { seen[s.art] = 1; arts.push(s.art); } });
  if (!arts.length) return "";
  if (arts.length < 4) arts = [arts[0]];
  return '<div class="jbMos' + (arts.length === 1 ? " one" : "") + '">' + arts.map(function (a) { return '<img src="' + JB_ROOT + a + '" alt="">'; }).join("") + "</div>";
}
function jbPlLength(list) { var t = 0; list.forEach(function (s) { t += s.d || 0; }); var h = Math.floor(t / 3600), m = Math.round((t % 3600) / 60); return (h ? h + " hr " : "") + m + " min"; }
function jbDrawLists() {
  var h;
  if (jb.sub) {
    var p = jbPlGet(jb.sub);
    if (!p) { jb.sub = null; return jbDrawLists(); }
    jbShown = jbPlSongs(p);
    $("jbCrumb").innerHTML = '<span data-back="lists">‹ All playlists</span>';
    h = '<div class="jbGrid"><div class="jbPlHead"><div class="m">' + jbMosaic(p) + '</div><div style="min-width:0"><h3>' + jbEsc(p.name) + "</h3><p>" + jbShown.length + (jbShown.length === 1 ? " song" : " songs") + (jbShown.length ? " · " + jbPlLength(jbShown) : "") + '</p><div class="jbPlBtns">' +
      (jbShown.length ? '<button type="button" class="go" data-pl="play">▶ Play</button><button type="button" data-pl="shuffle">Shuffle</button>' : "") +
      '<button type="button" data-pl="rename">Rename</button><button type="button" class="warn" data-pl="delete">Delete</button></div></div></div>' +
      (jbShown.length ? jbStrips(jbShown, 0, true) : '<div class="jbEmpty">This playlist is empty. Tap <b>+</b> on any song, or <b>Add to playlist</b> under the record, to add songs.</div>') + "</div>";
  } else {
    jbShown = [];
    $("jbCrumb").textContent = jbPl.length ? jbPl.length + (jbPl.length === 1 ? " playlist" : " playlists") : "";
    h = '<div class="jbPls"><button type="button" class="jbPl new" data-new="1"><div class="m"><b>+</b><span>New playlist</span></div></button>' +
      jbPl.map(function (p) { var n = jbPlSongs(p).length; return '<button type="button" class="jbPl" data-open="' + jbEsc(p.id) + '"><div class="m">' + jbMosaic(p) + '<div class="n">' + jbEsc(p.name) + "</div></div><small>" + n + (n === 1 ? " song" : " songs") + "</small></button>"; }).join("") + "</div>";
  }
  $("jbLetters").style.display = "none";
  $("jbList").innerHTML = h;
}
function jbAsk(title, value, ok) {
  var m = $("jbModal");
  m.querySelector("h4").textContent = title;
  var inp = m.querySelector("input"); inp.value = value || "";
  m.style.display = "flex";
  setTimeout(function () { inp.focus(); inp.select(); }, 50);
  m._ok = function () { var v = inp.value.trim(); if (!v) { inp.focus(); return; } m.style.display = "none"; inp.blur(); ok(v); };
}
function jbNewPlaylist(firstSong) {
  jbAsk("Name your playlist", "", function (name) {
    var p = { id: "p" + Date.now().toString(36), name: name, songs: firstSong ? [firstSong.id] : [] };
    jbPl.unshift(p); jbPlSave();
    toast(firstSong ? "Added to " + name : "Playlist made: " + name);
    if (jb.view === "lists") jbDraw();
  });
}
function jbAddTo(p, s) {
  if (p.songs.indexOf(s.id) >= 0) { toast("Already in " + p.name); return; }
  p.songs.push(s.id); jbPlSave(); toast("Added to " + p.name);
  if (jb.view === "lists") jbDraw();
}
function jbMenu(s, anchor) {
  var m = $("jbMenu");
  m.innerHTML = '<div class="h">' + jbEsc(s.t) + " · " + jbEsc(s.an) + "</div>" +
    '<button type="button" data-m="next"><i>⏭</i>Play next</button><hr>' +
    jbPl.map(function (p) { var has = p.songs.indexOf(s.id) >= 0; return '<button type="button" data-m="add" data-p="' + jbEsc(p.id) + '"><i>' + (has ? "✓" : "♪") + "</i>" + jbEsc(p.name) + "</button>"; }).join("") +
    '<button type="button" data-m="new"><i>+</i>New playlist…</button>';
  m._song = s;
  m.style.display = "block";
  // the whole screen is scaled to fit the Portal, so work in the jukebox's own (unscaled) units
  var J = $("jukebox"), jr = J.getBoundingClientRect(), k = jr.width / J.offsetWidth || 1, ar = anchor.getBoundingClientRect();
  var W = J.offsetWidth, H = J.offsetHeight, mw = m.offsetWidth, mh = m.offsetHeight;
  var aL = (ar.left - jr.left) / k, aR = (ar.right - jr.left) / k, aT = (ar.top - jr.top) / k, aB = (ar.bottom - jr.top) / k;
  var x = Math.min(Math.max(aL, aR - mw), W - mw - 16), y = aB + 8;
  if (y + mh > H - 16) y = Math.max(16, aT - mh - 8);
  m.style.left = Math.max(12, x) + "px"; m.style.top = y + "px";
}
function jbMenuClose() { $("jbMenu").style.display = "none"; }
$("jbMenu").addEventListener("click", function (e) {
  var b = e.target.closest ? e.target.closest("button") : null; if (!b) return;
  var s = this._song, k = b.getAttribute("data-m");
  jbMenuClose();
  if (k === "next") jbPlayNext(s);
  else if (k === "add") jbAddTo(jbPlGet(b.getAttribute("data-p")), s);
  else if (k === "new") jbNewPlaylist(s);
});
document.addEventListener("pointerdown", function (e) { var m = $("jbMenu"); if (m.style.display === "block" && !m.contains(e.target) && !(e.target.closest && e.target.closest("[data-q],#jbAddNow"))) jbMenuClose(); }, true);
$("jbModal").addEventListener("click", function (e) {
  if (e.target.getAttribute("data-x") === "ok") this._ok();
  else if (e.target.getAttribute("data-x") === "cancel" || e.target === this) { this.style.display = "none"; this.querySelector("input").blur(); }
});
$("jbModal").querySelector("input").addEventListener("keydown", function (e) { if (e.key === "Enter") $("jbModal")._ok(); });
$("jbAddNow").addEventListener("click", function () { var s = jb.queue[jb.pos]; if (s) jbMenu(s, this); else toast("Play a song first"); });
$("jbList").addEventListener("click", function (e) {
  var t = e.target;
  var nw = t.closest ? t.closest("[data-new]") : null; if (nw) { e.stopImmediatePropagation(); jbNewPlaylist(null); return; }
  var op = t.closest ? t.closest("[data-open]") : null; if (op) { e.stopImmediatePropagation(); jbSetView("lists", op.getAttribute("data-open")); return; }
  var rm = t.closest ? t.closest("[data-rm]") : null;
  if (rm) { e.stopImmediatePropagation(); var p = jbPlGet(jb.sub), id = jb.songs[+rm.getAttribute("data-rm")].id; p.songs.splice(p.songs.indexOf(id), 1); jbPlSave(); jbDraw(); return; }
  var pb = t.closest ? t.closest("[data-pl]") : null;
  if (pb) {
    e.stopImmediatePropagation();
    var pl = jbPlGet(jb.sub), act = pb.getAttribute("data-pl");
    if (act === "play") { var w = jb.shuffle; jb.shuffle = false; jbStart(jbPlSongs(pl), 0); jb.shuffle = w; }
    else if (act === "shuffle") { var w2 = jb.shuffle, l = jbPlSongs(pl); jb.shuffle = true; jbStart(l, Math.floor(Math.random() * l.length)); jb.shuffle = w2; }
    else if (act === "rename") jbAsk("Rename playlist", pl.name, function (n) { pl.name = n; jbPlSave(); jbDraw(); });
    else if (act === "delete") {
      if (pb.getAttribute("data-sure")) { jbPl.splice(jbPl.indexOf(pl), 1); jbPlSave(); toast("Deleted " + pl.name); jbSetView("lists"); }
      else { pb.setAttribute("data-sure", "1"); pb.textContent = "Tap again to delete"; setTimeout(function () { if (pb.isConnected) { pb.removeAttribute("data-sure"); pb.textContent = "Delete"; } }, 3000); }
    }
    return;
  }
  var q = t.closest ? t.closest("[data-q]") : null;
  if (q) { e.stopImmediatePropagation(); jbMenu(jb.songs[+q.getAttribute("data-q")], q); }
}, true);

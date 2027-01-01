/* Radio. Stations come from the free community directory at radio-browser.info; none are built in. */
var RB_HOSTS = ["https://de1.api.radio-browser.info", "https://fi1.api.radio-browser.info", "https://nl1.api.radio-browser.info", "https://at1.api.radio-browser.info"];
var audio = new Audio(), radio = { on: false, state: "Radio is off", track: "", results: [], edit: false, here: true, trying: -1 };
var PLAY = '<path d="m8 5 11 7-11 7z"></path>', PAUSE = '<path d="M8 5v14"></path><path d="M16 5v14"></path>';
var STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.8l2.9 6 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.7l6.5-.9z"></path></svg>', BIN = '<svg viewBox="0 0 24 24"><path d="M4.5 7h15"></path><path d="M9.5 7V4.8h5V7"></path><path d="M6.5 7l1 13h9l1-13"></path></svg>';
function rbGet(path, cb, h) {
  h = h || 0;
  if (h >= RB_HOSTS.length) { cb(null); return; }
  getJson(RB_HOSTS[h] + path, function (j) { if (Array.isArray(j)) cb(j); else rbGet(path, cb, h + 1); });
}
function findStations(name, here, cb) {
  rbGet("/json/stations/search?hidebroken=true&order=votes&reverse=true&limit=40" + (name ? "&name=" + encodeURIComponent(name) : "") + (here && S.country ? "&countrycode=" + S.country : ""), function (list) {
    if (!list) { cb(null); return; }
    var seen = {};           // the directory lists some stations several times: keep the best-voted of each name
    cb(list.map(function (r) {
      return { id: r.stationuuid, name: String(r.name || "").replace(/\s+/g, " ").trim().slice(0, 44), url: r.url_resolved || r.url, logo: /^https?:\/\//i.test(r.favicon || "") ? r.favicon : "", note: [here ? "" : r.countrycode, String(r.tags || "").split(",").slice(0, 3).join(", "), r.bitrate ? r.bitrate + " kbps" : ""].filter(Boolean).join(" \u00b7 ") };
    }).filter(function (r) { var k = r.name.toLowerCase(); if (!k || !/^https?:/i.test(r.url || "") || seen[k]) return false; seen[k] = 1; return true; }));
  });
}
function startStations() {    // a first list, so the radio isn't empty: the best liked in this country
  findStations("", true, function (list) { if (list && !S.stations.length) { S.stations = list.slice(0, 16).map(function (r, i) { return { id: r.id, name: r.name, url: r.url, logo: r.logo, fav: i < 4 }; }); S.station = 0; save(); paintRadio(); } });
}
function badge(st, cls) {     // initials, covered by the station's own logo once that loads
  var h = 0; for (var i = 0; i < st.name.length; i++) h = (h * 31 + st.name.charCodeAt(i)) % 9973;
  var w = st.name.replace(/[^\p{L}\p{N} ]/gu, "").split(" ").filter(Boolean), two = (w[0] || "?")[0] + (w[1] ? w[1][0] : (w[0] || "")[1] || "");
  return st.logo ? '<img class="logo" alt="" src="' + esc(st.logo) + '" onerror="var s=document.createElement(\'span\');s.className=\'' + cls + '\';s.style.background=\'' + COLOURS[h % 6] + '\';s.textContent=this.dataset.two;this.replaceWith(s)" data-two="' + esc(two.toUpperCase()) + '">' :
    '<span class="' + cls + '" style="background:' + COLOURS[h % 6] + '">' + esc(two.toUpperCase()) + "</span>";
}
function radioOrder() { var all = S.stations.map(function (x, i) { return i; }); return all.filter(function (i) { return S.stations[i].fav; }).concat(all.filter(function (i) { return !S.stations[i].fav; })); }
function paintNow() {         // everything that changes while it plays, without rebuilding the list
  var st = S.stations[S.station], icon = radio.on ? PAUSE : PLAY;
  $("npName").textContent = $("rdNameText").textContent = st ? st.name : "No stations yet";
  $("npIcon").innerHTML = $("rdIcon").innerHTML = st ? badge(st, "badge") : "";
  $("npState").textContent = radio.on && radio.track ? radio.track : radio.state; $("rdState").textContent = st ? radio.state : "Tap + Add station"; $("rdTrack").textContent = radio.on ? radio.track : "";
  $("play").className = radio.on ? "round on" : "round"; $("play").setAttribute("aria-label", radio.on ? "Stop" : "Play"); $("rdPlayIcon").innerHTML = icon;
  $("tower").setAttribute("class", radio.on ? "live" : "");
  var t = document.querySelector('#tiles [data-b="radio"]'); if (t) t.classList.toggle("live", radio.on);
  jbBar();
  [].forEach.call(document.querySelectorAll("#rdList .st"), function (b) { b.classList.toggle("on", radio.on && +b.getAttribute("data-i") === S.station); });
}
function paintRadio() {
  function group(name, list) {
    return list.length ? '<div class="grp">' + name + '</div><div class="stGrid">' + list.map(function (i) {
      var s = S.stations[i];
      return '<button class="st" data-i="' + i + '"><span class="ic">' + badge(s, "badge") + '</span><span class="txt2"><span class="nm">' + esc(s.name) + '</span></span><span class="ed"><span class="star' + (s.fav ? " on" : "") + '" data-act="fav">' + STAR + '</span><span class="rm" data-act="rm">' + BIN + "</span></span></button>";
    }).join("") + "</div>" : "";
  }
  var all = radioOrder(), fav = function (i) { return S.stations[i].fav; };
  $("rdList").innerHTML = '<div id="rdHint">Tap the star to make a station a favourite, or the bin to remove it.</div>' + group("Favourites", all.filter(fav)) + group("Stations", all.filter(function (i) { return !fav(i); })) + (all.length ? "" : '<div class="grp">No stations yet. Tap + Add station</div>');
  $("rdList").className = radio.edit ? "editing" : ""; $("rdEdit").textContent = radio.edit ? "Done" : "Edit"; $("rdEdit").className = "rdPill" + (radio.edit ? " act" : "");
  paintNow();
}
function playRadio() {
  jbQuiet();
  var st = S.stations[S.station];
  if (!st) { openRadio(); return; }
  radio.trying = -1; radio.on = true; radio.track = ""; radio.state = "Connecting\u2026";
  audio.src = st.url; var p = audio.play(); if (p && p.catch) p.catch(function () {});
  keepAlive(); paintNow();
}
function stopRadio(why) { radio.on = false; radio.track = ""; radio.state = why || "Radio is off"; audio.pause(); audio.removeAttribute("src"); audio.load(); keepAlive(); paintNow(); }
function stepRadio(by) {
  var o = radioOrder(); if (!o.length) { openRadio(); return; }
  S.station = o[(Math.max(0, o.indexOf(S.station)) + by + o.length) % o.length]; save();
  if (radio.on) playRadio(); else paintNow();
}
audio.addEventListener("playing", function () { if (radio.on) { radio.state = "Live radio, now playing"; paintNow(); askTrack(); } });
audio.addEventListener("error", function () {
  if (radio.on) stopRadio("That station won't play at the moment");
  else if (radio.trying >= 0) { radio.trying = -1; paintFound(); toast("That station won't play here"); }
});
function askTrack() {         // the song title, when the station sends one
  if (!radio.on || !Native) return;
  var st = S.stations[S.station];
  ask("nowPlaying", st.url, function (note) {
    var m = /StreamTitle='([\s\S]*?)';/.exec(note || ""), t = m ? m[1].replace(/^\s*-\s*|\s*-\s*$/g, "").trim() : "";
    if (radio.on && S.stations[S.station] === st) { radio.track = t.toLowerCase() === st.name.toLowerCase() ? "" : t; paintNow(); }
  });
}
setInterval(askTrack, 30000);
function endTry() { if (radio.trying >= 0) { radio.trying = -1; audio.pause(); audio.removeAttribute("src"); audio.load(); } }
function openAdd(on) {
  $("rdAdd").style.display = on ? "flex" : "none"; $("rdAddBtn").textContent = on ? "Done adding" : "+ Add station"; $("rdAddBtn").className = "rdPill" + (on ? " act" : "");
  if (on) { radio.edit = false; paintRadio(); $("raMsg").textContent = "Type a station name and tap Search. Tap Listen to try one, then Add to keep it."; } else endTry();
}
function openRadio() { radio.edit = false; openScreen("radio"); openAdd(false); paintRadio(); }
onClose.radio = function () { openAdd(false); };
/* the sky from the home screen, seen behind the mast */
function drawRadioSky() {
  if (!$("radio").classList.contains("open")) return;
  var cv = $("rdSky"), g = cv.getContext("2d"), src = $("skyCanvas"), w = Math.min(src.width, cv.width * src.height / cv.height), mid = sky.vl ? sky.vl.gx * SKY_PX : (sky.bodyX || src.width / 2) + w * 0.2, x = Math.max(0, Math.min(src.width - w, mid - w / 2));
  if (cv.width !== cv.clientWidth || cv.height !== cv.clientHeight) { cv.width = cv.clientWidth; cv.height = cv.clientHeight; return; }
  g.drawImage(src, x, 0, w, src.height, 0, 0, cv.width, cv.height);
  var d = g.createLinearGradient(0, cv.height * 0.4, 0, cv.height); d.addColorStop(0, "rgba(8,12,24,.05)"); d.addColorStop(1, "rgba(8,12,24,.72)"); g.fillStyle = d; g.fillRect(0, cv.height * 0.4, cv.width, cv.height);
}
function searchRadio() {
  var q = $("raQ").value.trim();
  if (q.length < 2) { $("raMsg").textContent = "Type at least two letters of the station's name."; return; }
  $("raQ").blur(); endTry(); $("raMsg").textContent = "Searching\u2026"; $("raList").innerHTML = "";
  findStations(q, radio.here, function (list) {
    radio.results = list || [];
    $("raMsg").textContent = !list ? "Couldn't reach the station directory. Check the Wi-Fi." : list.length ? list.length + " found, most popular first" : "Nothing found. Try a shorter name" + (radio.here ? ", or All countries." : ".");
    paintFound();
  });
}
function paintFound() {
  $("raList").innerHTML = radio.results.map(function (r, i) {
    var have = S.stations.some(function (s) { return s.id === r.id; }), live = radio.trying === i;
    return '<div class="ra" data-i="' + i + '">' + badge(r, "rlBadge") + '<div class="info"><div class="rn">' + esc(r.name) + '</div><div class="rs">' + esc(r.note || "Radio station") + '</div></div><button data-act="try" class="' + (live ? "live" : "") + '">' + (live ? "Stop" : "Listen") + '</button><button data-act="add" class="' + (have ? "done" : "add") + '">' + (have ? "Added" : "Add") + "</button></div>";
  }).join("");
}
function wireRadio() {
  function toggle(e) { e.stopPropagation(); if (radio.on) stopRadio(); else playRadio(); }
  $("play").onclick = $("rdPlay").onclick = toggle;
  $("prev").onclick = $("rdPrev").onclick = function (e) { e.stopPropagation(); stepRadio(-1); };
  $("next").onclick = $("rdNext").onclick = function (e) { e.stopPropagation(); stepRadio(1); };
  $("bar").onclick = openRadio;
  $("rdAddBtn").onclick = function () { openAdd($("rdAdd").style.display !== "flex"); };
  $("rdEdit").onclick = function () { radio.edit = !radio.edit; openAdd(false); paintRadio(); };
  $("raGo").onclick = searchRadio; $("raQ").onkeydown = function (e) { if (e.key === "Enter") searchRadio(); };
  $("raHere").onclick = function () { radio.here = !radio.here; this.className = radio.here ? "act" : ""; this.textContent = radio.here ? "My country" : "All countries"; if ($("raQ").value.trim()) searchRadio(); };
  $("rdList").onclick = function (e) {
    var b = e.target.closest("[data-i]"), act = e.target.closest("[data-act]"); if (!b) return;
    var i = +b.getAttribute("data-i"), st = S.stations[i];
    if (!radio.edit) { if (i === S.station && radio.on) stopRadio(); else { S.station = i; save(); playRadio(); } return; }
    if (!act) return;
    if (act.getAttribute("data-act") === "fav") st.fav = !st.fav;
    else if (!act.classList.contains("sure")) { act.className = "rm sure"; act.textContent = "Remove?"; setTimeout(function () { if (act.parentNode) { act.className = "rm"; act.innerHTML = BIN; } }, 3500); return; }
    else { if (i === S.station && radio.on) stopRadio(); S.stations.splice(i, 1); if (S.station > i || S.station >= S.stations.length) S.station = Math.max(0, S.station - 1); }
    save(); paintRadio();
  };
  $("raList").onclick = function (e) {
    var b = e.target.closest("[data-act]"); if (!b) return;
    var i = +b.parentNode.getAttribute("data-i"), r = radio.results[i];
    if (b.getAttribute("data-act") === "try") {
      if (radio.trying === i) endTry(); else { if (radio.on) stopRadio(); radio.trying = i; audio.src = r.url; var p = audio.play(); if (p && p.catch) p.catch(function () {}); }
      paintFound(); return;
    }
    if (S.stations.some(function (s) { return s.id === r.id; })) return;
    S.stations.push({ id: r.id, name: r.name, url: r.url, logo: r.logo }); save(); paintRadio(); paintFound(); toast("Added " + r.name);
  };
}

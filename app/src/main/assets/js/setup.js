/* First-start setup, and the same pages again from Settings. */
var STEPS = ["hello", "place", "units", "calendar", "apps", "scene", "seasons", "home"], at = { step: "hello", all: false };
var TITLES = { hello: "Welcome", place: "Where are you?", units: "How you like things shown", calendar: "Your calendar", apps: "Buttons on the home screen", scene: "Background", seasons: "Seasonal days", saver: "Screensavers", calstyle: "Calendar style", jukebox: "Jukebox", food: "Recipes and calories", arcade: "Arcade", tidy: "Closing apps", news: "News headlines", home: "Use this as your home screen?" };
function openSetup(step, all) { at.step = step; at.all = all; openScreen("setup"); paintSetup(); }
onClose.setup = function () { if (Native) Native.phoneStop(); if (!S.done) { S.done = true; save(); } refreshAll(); };
function choice(key, value, label) { return '<button data-set="' + key + '" data-v="' + value + '" class="' + (String(S[key]) === String(value) ? "on" : "") + '">' + label + "</button>"; }
function homeState() { try { return JSON.parse(Native.homeState()); } catch (e) { return { offered: false, chosen: false }; } }
var PAGES = {
  hello: function () {
    return "<p>This turns your screen into a clock, calendar, weather station and radio, with your apps one tap away.</p>" +
      '<label>Your first name, if you would like to be greeted by it<input id="suName" autocomplete="off" value="' + esc(S.name) + '"></label>' +
      "<p class=dim>Everything you enter stays on this screen. There is no account, no adverts and no tracking. Nothing already on the device has been removed or changed.</p>";
  },
  place: function () {
    return '<div class="row"><input id="suTown" autocomplete="off" placeholder="Your town or city"><button id="suFind" class="main">Search</button></div><div id="suFound" class="list"></div>' +
      (S.place ? "<p>Set to <b>" + esc(S.place) + "</b></p>" : "<p class=dim>Used for the weather, sunrise and sunset, and public holidays.</p>");
  },
  units: function () {
    return "<h3>Temperature</h3><div class=pick>" + choice("fahrenheit", false, "\u00b0C") + choice("fahrenheit", true, "\u00b0F") + "</div><h3>Wind</h3><div class=pick>" + choice("mph", true, "mph") + choice("mph", false, "km/h") +
      "</div><h3>Clock</h3><div class=pick>" + choice("h24", true, "17:30") + choice("h24", false, "5:30 pm") + "</div><h3>Week starts on</h3><div class=pick>" + choice("sunday", false, "Monday") + choice("sunday", true, "Sunday") + "</div>";
  },
  calendar: function () {
    return '<div class="two"><div><p>Calendars are read from a private link, which is long, so it is easiest to paste it in on your phone.</p>' +
      "<p class=dim><b>Google:</b> on a computer, Calendar settings, pick the calendar, then \u201CSecret address in iCal format\u201D.<br><b>Outlook:</b> Settings, Shared calendars, Publish, copy the ICS link.<br><b>iPhone:</b> Calendars, the i beside one, Public Calendar, Share Link. Anyone who has a public link can see that calendar.</p>" +
      '<div class="list">' + S.calendars.map(function (c, i) { return '<div><i style="background:' + esc(c.colour) + '"></i><b>' + esc(c.name) + '</b><button data-uncal="' + i + '">Remove</button></div>'; }).join("") + '</div></div><div id="suQr"></div></div>';
  },
  apps: function () { loadApps(); return "<p>Tap the ones you want. You can change these at any time under All apps.</p><div id=suApps class=grid>" + appButtons(true) + "</div>"; },
  scene: function () {
    return "<p>Follows the real sun, moon, weather and seasons where you are.</p><div class=scenes>" + [["valley", "Valley"], ["city", "City"], ["coast", "Village"], ["plain", "Plain"]].map(function (s) {
      return '<button data-scene="' + s[0] + '" class="' + (S.scene === s[0] ? "pinned" : "") + '"><img alt="" src="scenes/' + s[0] + '.webp"><b>' + s[1] + "</b></button>"; }).join("") + "</div>" + (at.all ? "" : spreadPicker()) + boxPicker() + soundPicker();
  },
  calstyle: calStylePage,
  saver: saverPage,
  jukebox: jukeboxPage,
  food: foodPage,
  arcade: arcadePage,
  tidy: tidyPage,
  news: function () { return newsPage(); },
  seasons: function () {
    return "<p>On these days the sky and the screen dress up, and around them a painted screensaver takes over when the screen is left alone. Tap any you would rather leave out.</p><div class=pick>" + occasionsHere().map(function (o) {
      return '<button data-occ="' + o.id + '" class="' + (S.occasionsOff.indexOf(o.id) < 0 ? "on" : "") + '">' + o.badge + " " + o.name + "</button>"; }).join("") + "</div>";
  },
  home: function () {
    var h = homeState();
    return "<p>" + (h.chosen ? "<b>This is your home screen now.</b> It opens when the device starts and whenever you press Home." :
      "At the moment this is an ordinary app and your usual home screen is unchanged. If you like it, you can make it the one that opens when you press Home.") + "</p>" +
      '<div class="pick">' + (h.offered ? '<button id="suHomeOff">Go back to my old home screen</button>' + (h.chosen ? "" : '<button id="suHomePick" class="on">Choose it now</button>') : '<button id="suHomeOn" class="on">Use as my home screen</button>') + "</div>" +
      "<p class=dim>You can switch back here at any time. Removing this app also brings the old home screen back.</p>";
  }
};
function paintSetup() {
  var i = STEPS.indexOf(at.step);
  $("suTitle").textContent = TITLES[at.step]; $("suBody").innerHTML = PAGES[at.step]();
  $("suStep").textContent = at.all ? "Step " + (i + 1) + " of " + STEPS.length : "";
  $("suBack").style.visibility = at.all && i > 0 ? "" : "hidden";
  $("suNext").textContent = !at.all || i === STEPS.length - 1 ? "Done" : at.step === "calendar" && !S.calendars.length ? "Skip for now" : "Next";
  if (at.step === "calendar") showPhone(); else if (Native) Native.phoneStop();
}
function showPhone() {
  var p = null;
  try { p = Native ? JSON.parse(Native.phoneStart()) : { url: "http://192.0.2.10:8765/test" }; } catch (e) {}
  if (!p || !p.url) { $("suQr").innerHTML = "<p>Connect to Wi-Fi first, then come back to this page.</p>"; return; }
  var q = qrcode(0, "M"); q.addData(p.url); q.make();
  $("suQr").innerHTML = q.createSvgTag({ cellSize: 8, margin: 16, scalable: true }) + "<p>Scan this with your phone.<br>It must be on the same Wi-Fi.</p>";
}
window.onPhone = function (o) {     // a calendar sent from the phone page
  var url = String(o.url || "").trim();
  if (!/^(https?|webcals?):\/\//i.test(url)) { toast("That didn't look like a calendar link"); return; }
  if (S.calendars.length >= 6) { toast("Six calendars is the most"); return; }
  S.calendars.push({ name: String(o.name || "Calendar").trim().slice(0, 30) || "Calendar", url: url, colour: COLOURS[S.calendars.length % COLOURS.length] });
  save(); loadCalendars(); toast("Calendar added");
  if ($("setup").classList.contains("open") && at.step === "calendar") paintSetup();
};
function findTown() {
  var q = $("suTown").value.trim(); if (q.length < 2) return;
  $("suTown").blur(); $("suFound").innerHTML = "<p>Searching\u2026</p>";
  getJson("https://geocoding-api.open-meteo.com/v1/search?count=6&language=en&name=" + encodeURIComponent(q), function (j) {
    if (!$("suFound")) return;
    var list = j && j.results || [];
    $("suFound").innerHTML = list.map(function (r, i) { return '<button data-town="' + i + '"><b>' + esc(r.name) + "</b> " + esc([r.admin2 || r.admin1, r.country].filter(Boolean).join(", ")) + "</button>"; }).join("") ||
      "<p>" + (j ? "Nothing found. Try the nearest bigger town." : "Couldn't search. Check the Wi-Fi.") + "</p>";
    $("suFound").onclick = function (e) {
      var b = e.target.closest("[data-town]"); if (!b) return;
      var r = list[+b.getAttribute("data-town")], moved = S.country !== r.country_code;
      S.place = r.name; S.lat = r.latitude; S.lon = r.longitude; S.country = r.country_code || ""; S.region = r.admin1 || "";
      if (moved) {      // sensible first guesses for the country; the next page lets you change them
        S.fahrenheit = S.country === "US"; S.mph = S.country === "US" || S.country === "GB";
        S.h24 = ["US", "CA", "AU", "NZ", "IN", "PH"].indexOf(S.country) < 0; S.sunday = ["US", "CA", "IN", "PH", "JP", "MX", "BR"].indexOf(S.country) >= 0;
        holidays = [];
      }
      save(); loadWeather(); loadHolidays(); if (!S.stations.length) startStations(); paintSetup();
    };
  });
}
function leaveStep() { if (at.step === "hello" && $("suName")) { S.name = $("suName").value.trim().slice(0, 30); save(); } }
function wireSetup() {
  $("suNext").onclick = function () {
    leaveStep(); var i = STEPS.indexOf(at.step);
    if (!at.all || i === STEPS.length - 1) { closeScreens(); if (!at.all) openScreen("settings"); return; }
    at.step = STEPS[i + 1]; paintSetup();
  };
  $("suBack").onclick = function () { leaveStep(); at.step = STEPS[STEPS.indexOf(at.step) - 1]; paintSetup(); };
  $("suBody").onkeydown = function (e) { if (e.key === "Enter" && e.target.id === "suTown") findTown(); };
  $("suBody").onclick = function (e) {
    if (at.step === "saver") { saverTap(e); return; }
    if (at.step === "news") { newsTap(e); return; }
    if (at.step === "tidy") { tidyTap(e); return; }
    if (at.step === "food" || at.step === "arcade") { var ex = e.target.closest("[data-extra]"); if (ex) { var k = ex.dataset.extra; if (Native) Native.extraTurn(k, !extras[k]); else toast("Extras only work on the device"); } return; }
    if (at.step === "jukebox") { if (e.target.closest("#jbOn")) { if (Native) Native.stickTurn(!stick.on); else toast("The Jukebox only works on the device"); } return; }
    var b = e.target.closest("button"), v; if (!b) return;
    if (lookTap(b)) return;
    if (b.dataset.snd) { SND.set(+b.dataset.snd); paintSetup(); return; }
    if (b.dataset.sndat) { S.soundHome = b.dataset.sndat === "1"; save(); paintSetup(); return; }
    if (b.id === "suFind") findTown();
    else if (b.hasAttribute("data-set")) { S[b.getAttribute("data-set")] = b.getAttribute("data-v") === "true"; save(); paintSetup(); }
    else if (b.hasAttribute("data-uncal")) { S.calendars.splice(+b.getAttribute("data-uncal"), 1); calData = []; calState = []; save(); loadCalendars(); paintSetup(); }
    else if (b.hasAttribute("data-a")) { togglePin(everyApp(true)[+b.getAttribute("data-a")]); paintSetup(); }
    else if (b.hasAttribute("data-scene")) { S.scene = b.getAttribute("data-scene"); save(); VL.changed(); paintSetup(); }
    else if (b.hasAttribute("data-occ")) { v = b.getAttribute("data-occ"); var i = S.occasionsOff.indexOf(v); if (i < 0) S.occasionsOff.push(v); else S.occasionsOff.splice(i, 1); save(); paintSetup(); }
    else if (b.id === "suHomeOn" || b.id === "suHomeOff") { if (Native) Native.offerHome(b.id === "suHomeOn"); paintSetup(); }
    else if (b.id === "suHomePick") { if (Native) Native.openSettings("home"); }
  };
  $("settingsBtn").onclick = function () { openScreen("settings"); };
  $("stGrid").onclick = function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var s = b.getAttribute("data-step"), a = b.getAttribute("data-android");
    if (b.id === "stArrange") arrStart(); else if (s === "apps") openApps(true); else if (s) openSetup(s, false); else if (a && Native) Native.openSettings(a); else if (b.id === "stAbout") { openScreen("about"); $("abSpeed").textContent = VL.st.fps ? "Background: " + VL.st.fps.toFixed(0) + " pictures a second, " + VL.st.ms.toFixed(0) + " ms each, detail " + (4 - VL.st.level) + " of 4." : ""; }
  };
}

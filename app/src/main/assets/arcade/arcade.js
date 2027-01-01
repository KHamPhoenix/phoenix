/* The Arcade: a spinning list of the game files somebody has put on the device, and a cabinet for the one that is chosen.
   It has no games in it, and doesn't say where to get them. RetroArch, a separate free app, plays them. */
var ready = false, NAMES = {}, games = [], info = { look: true, retroarch: true, turn: "auto", canTurn: true, games: [] };
var faves = load("faves", {}), plays = load("plays", {}), upright = load("upright", {}), cores = load("cores", {});
var TABS = [["all", "All games"], ["fave", "Favourites"], ["last", "Played lately"]], tab = "all", list = [], sel = 0;
var menuItems = [], menuAt = 0, menuOn = false, guideAt = "", launching = false, waiting = null;
var MAME = "mame2003_plus_libretro_android.so", FBN = "fbneo_libretro_android.so";
function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function readNames(t) { t.split("\n").forEach(function (l) { if (!l || l[0] === "#") return; var p = l.split("|"); NAMES[p[0]] = { t: p[1], y: p[2], m: p[3], f: p[4] || "" }; }); }

/* ---- the games ---- */
function scan() {
  if (N) { try { info = JSON.parse(N.scan()); } catch (e) {} }
  else info = window.DEMO || { look: true, retroarch: true, turn: "auto", canTurn: true, games: [] };
  var used = {}, have = {};
  games = (info.games || []).filter(function (g) { g.k = g.file.replace(/\.zip$/i, "").toLowerCase(); have[g.k] = 1; if (used[g.k]) return false; used[g.k] = 1; return !(NAMES[g.k] && /b/.test(NAMES[g.k].f)) && g.k !== "qsound"; });
  games.forEach(function (g) {
    var d = NAMES[g.k]; g.d = d || null; g.t = d ? d.t.replace(/\s*\([^()]*\)\s*$/, "") || d.t : g.k; g.y = d ? d.y : ""; g.m = d ? d.m.replace(/^\[(.*?)\].*$/, "$1") : "";
    g.v = d && d.t.length > g.t.length ? d.t.slice(g.t.length).trim() : ""; g.up = upright[g.k] !== undefined ? upright[g.k] : !!(d && /u/.test(d.f)); g.bios = !!(d && /n/.test(d.f) && !have.neogeo); g.bad = !!(d && /x/.test(d.f));
  });
  var n = {}; games.forEach(function (g) { n[g.t] = (n[g.t] || 0) + 1; }); games.forEach(function (g) { g.show = n[g.t] > 1 && g.v ? g.t + " " + g.v : g.t; });
  games.sort(function (a, b) { return a.show.localeCompare(b.show, undefined, { numeric: true }); });
  choose(tab, list[sel] && list[sel].k);
}
function choose(which, keep) {
  tab = which;
  list = which === "fave" ? games.filter(function (g) { return faves[g.k]; }) : which === "last" ? games.filter(function (g) { return plays[g.k]; }).sort(function (a, b) { return plays[b.k] - plays[a.k]; }) : games.slice();
  sel = 0; list.forEach(function (g, i) { if (g.k === keep) sel = i; });
  paint();
}
function now() { return list[sel] || null; }
function tint(s) { var h = 7, i; for (i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) | 0; return Math.abs(h); }
var COL = ["#FF2E97", "#21F3FF", "#FFE53B", "#9D4EFF", "#FF8A3D", "#5FE08A", "#FF5A5F", "#4DB8FF"];
function paint() {
  $("tabs").innerHTML = TABS.map(function (t) { return '<button data-tab="' + t[0] + '" class="' + (t[0] === tab ? "on" : "") + '">' + t[1] + "</button>"; }).join("");
  $("tabs").style.display = games.length ? "" : "none";
  $("drum").innerHTML = list.map(function (g, i) { return '<div class="row" data-i="' + i + '" style="--c:' + COL[tint(g.k) % 8] + '"><b>' + (faves[g.k] ? "&#9733; " : "") + esc(g.show) + "</b><i>" + esc(g.y) + "</i></div>"; }).join("");
  var e = "";
  if (!info.look) e = "<h2>CAN'T SEE THE GAMES YET</h2><p>Android asks before the Arcade may look in the Arcade folder. Choose Allow.</p><button data-do=\"look\">Ask now</button>";
  else if (!games.length) e = "<h2>NO GAMES YET</h2><p>The Arcade doesn't come with any. Use game files you have the right to, as .zip files. Drag them onto <b>Phoenix Setup</b> on your computer, and it puts them in the right place.</p><button data-do=\"guide\">How to set it up</button>";
  else if (!list.length) e = tab === "fave" ? "<h2>NO FAVOURITES YET</h2><p>Choose a game, then press Favourite at the bottom.</p>" : "<h2>NOTHING PLAYED YET</h2><p>Games you play show up here, newest first.</p>";
  $("empty").innerHTML = e; $("empty").style.display = e ? "" : "none";
  turnDrum(true); paintCabinet(); paintHints();
}
function turnDrum(fresh) {
  var rows = $("drum").children, n = rows.length, R = 168 * unit();
  for (var i = 0; i < n; i++) {
    var o = i - sel; if (n > 8) { o = ((o % n) + n) % n; if (o > n / 2) o -= n; }
    var a = Math.abs(o), s = rows[i].style, far = fresh || rows[i].o === undefined || Math.abs(o - rows[i].o) > 2; rows[i].o = o;
    if (a > 4) { s.display = "none"; continue; }
    s.display = "flex"; s.transition = far ? "none" : ""; s.visibility = a > 3 ? "hidden" : "";
    s.transform = "translateZ(" + -R + "px) rotateX(" + -o * 19 + "deg) translateZ(" + R + "px)"; s.opacity = [1, .85, .6, .35, 0][a];
    rows[i].className = a ? "row" : "row sel";
  }
}
function move(by, held) {
  if (!list.length) return;
  sel = ((sel + by) % list.length + list.length) % list.length; Sfx.play("tick"); turnDrum();
  clearTimeout(move.t); move.t = setTimeout(paintCabinet, held ? 160 : 60); paintHints();
}
function jump(by) {            // on to the next letter
  if (list.length < 2 || tab === "last") { move(by * 5); return; }
  var c = function (i) { var q = list[i].show.replace(/^\W+/, "")[0] || ""; return /[a-z]/i.test(q) ? q.toUpperCase() : "#"; }, was = c(sel), i = sel, left = list.length;
  do { i = (i + by + list.length) % list.length; } while (c(i) === was && --left > 0);
  if (by < 0) while (i > 0 && c(i - 1) === c(i)) i--;
  sel = i; Sfx.play("tab"); turnDrum(); paintCabinet(); paintHints();
}

/* ---- a cabinet for each game: our own shapes and colours, worked out from its name, and never any game's real artwork ---- */
var SIDE = [
  function (a, b) { return '<path d="M0 250L160 90v70L0 320z" fill="' + a + '"/><path d="M0 340l160-160v26L0 366z" fill="' + b + '"/>'; },
  function (a, b) { var s = ""; for (var i = 0; i < 12; i++) s += '<path d="M80 250L' + (80 + 400 * Math.cos(i * .5236)) + " " + (250 + 400 * Math.sin(i * .5236)) + "L" + (80 + 400 * Math.cos(i * .5236 + .24)) + " " + (250 + 400 * Math.sin(i * .5236 + .24)) + 'z" fill="' + (i % 2 ? a : b) + '" opacity=".8"/>'; return s + '<circle cx="80" cy="250" r="34" fill="' + a + '" stroke="#0b0220" stroke-width="6"/>'; },
  function (a, b) { return '<path d="M104 60L30 236h46L44 420l96-214H92l40-146z" fill="' + a + '" stroke="' + b + '" stroke-width="6"/>'; },
  function (a, b) { var s = ""; for (var i = 0; i < 6; i++) s += '<path d="M0 ' + (150 + i * 52) + "L80 " + (105 + i * 52) + "l80 45v24l-80-45L0 " + (174 + i * 52) + 'z" fill="' + (i % 2 ? b : a) + '"/>'; return s; },
  function (a, b) { var s = ""; [150, 116, 82, 48, 18].forEach(function (r, i) { s += '<circle cx="80" cy="270" r="' + r + '" fill="' + (i % 2 ? "#120725" : i % 4 ? b : a) + '"/>'; }); return s; },
  function (a, b) { var s = ""; for (var y = 0; y < 11; y++) for (var x = 0; x < 4; x++) if ((x * 7 + y * 5) % 3) s += '<rect x="' + (x * 40 + 4) + '" y="' + (y * 40 + 4) + '" width="32" height="32" fill="' + ((x + y) % 2 ? a : b) + '" opacity="' + (.35 + y * .06) + '"/>'; return s; },
  function (a, b) { var s = '<circle cx="80" cy="230" r="62" fill="' + a + '"/>'; for (var i = 0; i < 5; i++) s += '<path d="M0 ' + (236 + i * 15) + 'h160" stroke="#120725" stroke-width="' + (3 + i * 2) + '"/>'; for (i = 0; i < 7; i++) s += '<path d="M80 300L' + (i * 70 - 130) + ' 440" stroke="' + b + '" stroke-width="3"/><path d="M0 ' + (300 + i * i * 4) + 'h160" stroke="' + b + '" stroke-width="2"/>'; return s; },
  function (a, b) { var s = ""; [[40, 130, 26], [118, 190, 40], [44, 270, 48], [122, 350, 30], [50, 400, 18]].forEach(function (p, i) { var d = ""; for (var k = 0; k < 10; k++) { var r = k % 2 ? p[2] * .42 : p[2], q = k * .6283 - 1.571; d += (k ? "L" : "M") + (p[0] + r * Math.cos(q)) + " " + (p[1] + r * Math.sin(q)); } s += '<path d="' + d + 'z" fill="' + (i % 2 ? b : a) + '"/>'; }); return s; }
];
function cabinet(g) {
  var h = tint(g.k), a = COL[h % 8], b = COL[(h >> 3) % 7 === h % 8 ? (h % 8 + 3) % 8 : (h >> 3) % 7], art = '<svg viewBox="0 0 160 440" preserveAspectRatio="none">' + SIDE[(h >> 6) % 8](a, b) + "</svg>";
  var name = g.t.split(" - ")[0], big = name.length < 11 ? 22 : name.length < 22 ? 17 : 13, j = ["#E0002F", "#1E6BFF"], sticks = "", dots = "";
  [32, 132].forEach(function (x, p) { sticks += '<b class="stk" style="left:' + (x - 9) + "px;--k:" + j[p] + '"></b>'; for (var i = 0; i < 3; i++) dots += '<i style="left:' + (x + 20 + i * 16) + "px;top:" + (i === 1 ? 16 : 20) + "px;--b:" + [a, b, "#FFE53B"][i] + '"></i>'; });
  return '<div class="cab" style="--c1:' + a + ";--c2:" + b + '"><div class="cb"><div class="fr"><div class="mq"><span style="font-size:' + big + 'px">' + esc(name) + '</span></div><div class="spk"></div><div class="bz"><div class="scr f' + (h >> 9) % 3 + '"><em></em><em></em><span>' + esc(name) + "</span><u>" + (g.up ? "UPRIGHT" : "WIDE") + '</u><small>PRESS PLAY</small></div></div><div class="cpr"></div><div class="lw"><b></b></div></div>' +
    '<div class="sd l">' + art + '</div><div class="sd r">' + art + '</div><div class="tp"></div><div class="pt">' + dots + '</div><div class="pf"></div><div class="pe l"></div><div class="pe r"></div>' + sticks + "</div></div>";
}
function paintCabinet() {
  var g = now(); if (!g) { $("stage").innerHTML = ""; paintCabinet.k = ""; return; }
  var sub = [g.y, g.m, g.v].filter(Boolean).join("  \u00b7  "), warn = g.bios ? "Needs neogeo.zip as well, in the same place" : g.bad ? "Known not to work in the usual emulator" : !g.d ? "Not a file name the emulator knows" : "";
  var key = g.k + g.up + warn; if (key === paintCabinet.k) return; paintCabinet.k = key;
  $("stage").innerHTML = '<div class="holder">' + cabinet(g) + "</div><p>" + esc(sub) + (warn ? "<br><b>" + warn + "</b>" : "") + "</p>";
}

/* ---- the strip along the bottom: the same buttons by touch or by controller ---- */
function paintHints() {
  if (!ready) return;
  var k = look(), p = padNow(), g = now(), key = function (h) { return p ? h : ""; };
  $("hints").innerHTML = (g ? '<button data-pad="a" class="go">' + key(k.a) + 'Play</button><button data-pad="x">' + key(k.x) + (faves[g.k] ? "Not a favourite" : "Favourite") + "</button>" : "") +
    '<button data-pad="start">' + (p ? '<i class="word">' + k.start + "</i>" : "") + (p && /^menu$/i.test(k.start) ? "" : "Menu") + '</button><button data-pad="b">' + key(k.b) + "Home</button>" + (list.length ? "<span>" + (sel + 1) + " of " + list.length + "</span>" : "");
}

/* ---- playing ---- */
var FBN_FIRST = { aliens: 1, rtype: 1 };        // found on a real Portal to need FinalBurn Neo
function coreFor(g) { return cores[g.k] || (FBN_FIRST[g.k] ? FBN : MAME); }
function coreName(c) { return c === FBN ? "FinalBurn Neo" : "MAME 2003-Plus"; }
function swapCore(g) { cores[g.k] = coreFor(g) === FBN ? MAME : FBN; save("cores", cores); }
function play() {
  var g = now(); if (!g || launching) return;
  if (!info.retroarch) { openGuide("cores"); return; }
  Sfx.play("coin"); launching = true;
  $("launchName").textContent = g.show;
  var tall = innerHeight > innerWidth;
  if (info.turn === "auto" && g.up !== tall) {
    waiting = g; $("launchTitle").textContent = "TURN IT ROUND"; $("launchTurn").className = g.up ? "toUp" : "toWide";
    $("launchNote").textContent = g.up ? "This one was made for an upright screen. Stand the Portal on its side, if yours turns." : "This one was made for a wide screen. Turn the Portal back to wide.";
    $("launchBtns").innerHTML = '<button data-pad="a" class="go">' + (padNow() ? look().a : "") + 'Play anyway</button><button data-pad="b">' + (padNow() ? look().b : "") + "Back</button>";
    $("launch").className = "on"; return;
  }
  start(g);
}
function start(g) {
  waiting = null; plays[g.k] = Date.now(); save("plays", plays);
  var p = padNow(), turn = info.turn !== "auto" && info.canTurn && (info.turn === "up") !== g.up;
  $("launchTitle").textContent = "GET READY"; $("launchTurn").className = ""; $("launchBtns").innerHTML = "";
  $("launchNote").textContent = p ? "To leave the game: press " + look().both + " together, then Close Content or Quit." : "To leave the game: tap the RetroArch sign on the screen buttons, then Close Content or Quit.";
  $("launch").className = "on";
  if (turn && N) { N.setTurn(g.up ? "up" : "wide"); info.turn = g.up ? "up" : "wide"; }
  Music.stop();
  setTimeout(function () { if (!launching) return; Sfx.hush(true); tried = { g: g, at: Date.now() }; if (N && !N.play(g.path, coreFor(g))) { stopLaunch(); toast("RetroArch didn't open"); } else if (!N) setTimeout(stopLaunch, 800); }, turn ? 2200 : 1700);
}
function stopLaunch() { launching = false; waiting = null; $("launch").className = ""; Sfx.hush(false); wanted(); }
window.addEventListener("resize", function () { paintCabinet.k = ""; turnDrum(true); paintCabinet(); if (waiting && waiting.up === innerHeight > innerWidth) { var g = waiting; waiting = null; setTimeout(function () { if (launching) start(g); }, 700); } });

/* ---- the menu ---- */
var SOUNDS = [["Effects and tunes", true, true], ["Effects only", true, false], ["Tunes only", false, true], ["Off", false, false]];
function soundNow() { return SOUNDS.filter(function (s) { return s[1] === Sfx.on && s[2] === Music.on; })[0]; }
function openMenu() {
  var g = now(), t = { auto: "Turns with the Portal", wide: "Held wide", up: "Held upright" };
  menuItems = [];
  if (g) menuItems.push(["Emulator for this game", coreName(coreFor(g)), function () { swapCore(g); }],
    ["This game's screen", g.up ? "Upright" : "Wide", function () { g.up = upright[g.k] = !g.up; save("upright", upright); paintCabinet(); }]);
  menuItems.push(["Sound", soundNow()[0], function () { var s = SOUNDS[(SOUNDS.indexOf(soundNow()) + 1) % 4]; Sfx.set(s[1]); Music.set(s[2]); Sfx.play("tab"); }],
    ["Volume", Math.round(Sfx.vol * 10) + " of 10", function () { Sfx.setVol(Sfx.vol >= .95 ? .1 : Sfx.vol + .1); Sfx.play("fave"); }]);
  if (Music.on) menuItems.push(["Tune", Music.name(), function () { Music.next(); }]);
  menuItems.push(["Background", "Change", function () { Scenes.step(1); }], ["Screen", t[info.turn] || t.auto, function () { info.turn = { auto: "wide", wide: "up", up: "auto" }[info.turn]; if (N) N.setTurn(info.turn); }],
    ["Controllers", pads.length ? pads.length + " connected" : "None", function () { openGuide("pads"); }], ["Setting up the games", "", function () { openGuide("cores"); }], ["Back to the home screen", "", leave]);
  menuOn = true; menuAt = Math.min(menuAt, menuItems.length - 1); drawMenu();
}
function drawMenu() { $("menu").className = "on"; $("menuBox").innerHTML = "<h3>MENU</h3>" + menuItems.map(function (m, i) { return '<button data-m="' + i + '" class="' + (i === menuAt ? "sel" : "") + '"><b>' + m[0] + "</b><small>" + esc(m[1]) + "</small></button>"; }).join("") + '<button data-m="x"><b>Close</b></button>'; }
function closeMenu() { menuOn = false; $("menu").className = ""; }
function pickMenu(i) { menuAt = i; menuItems[i][2](); if (menuOn && !guideAt) openMenu(); }
function leave() { Music.stop(); if (N) N.leave(); else toast("Back to Phoenix"); }

/* ---- setting up ---- */
function openGuide(which) {
  closeMenu(); guideAt = which; $("guide").className = "on"; var h = "", old = N && N.android && N.android() < 29;
  if (which === "pads") {
    h = "<h2>CONTROLLERS</h2><p>" + (pads.length ? "Connected: <b>" + pads.map(function (p) { return esc(p.name); }).join(", ") + "</b>. Any of them can work this list. In a game, the first is player 1." : "Put the controller in pairing mode, tap Open Bluetooth, then tap its name there. It's only needed once. You can also play with the buttons on the screen.") + "</p>" +
      '<div class="cards"><div><b>Xbox</b>Turn it on, then hold the small pairing button on the top edge until the light flashes quickly.' + (old ? " <em>This Portal has Android 9. The newer ones often won't connect to it: the older Xbox One S one is a better bet.</em>" : "") + "</div>" +
      "<div><b>PlayStation 4 and 5</b>With it off, hold the PS button and Share (PS4) or Create (PS5) until the light flashes." + (old ? " <em>PS4 suits Android 9 better than PS5.</em>" : "") + "</div>" +
      "<div><b>8BitDo</b>Use its Android mode: on many that's the D setting, or holding B and Start to turn it on. Then hold the pair button for three seconds.</div>" +
      "<div><b>Others</b>Look for Android or Bluetooth in its booklet. If it has a switch for D or Android, use that.</div></div>" +
      "<p><b>Buttons muddled in this list?</b> Use Set up buttons. <b>Muddled in a game?</b> In RetroArch: Settings, Input, Port 1 Controls, Set All Controls.</p>" +
      '<div class="gb"><button data-g="close">Close</button><button data-g="learn">Set up buttons</button><button data-g="cores">Next: the games</button><button data-g="bt" class="go">Open Bluetooth</button></div>';
  } else {
    h = "<h2>SETTING UP THE GAMES</h2>" + (info.retroarch ? "" : '<p class="warn">RetroArch isn\'t on yet. Connect the Portal to your computer, open Phoenix Setup and click Arcade.</p>') +
      '<div class="cards"><div><b>1. The emulator</b>RetroArch plays the games, but needs one download first. Tap Open RetroArch, then <strong>Main Menu</strong>, <strong>Online Updater</strong>, <strong>Core Downloader</strong>, and <strong>Arcade (MAME 2003-Plus)</strong>. It takes a few seconds.</div>' +
      "<div><b>2. A second one, if you like</b>Some games prefer <strong>Arcade (FinalBurn Neo)</strong>, found in the same list. Menu, Emulator for this game switches one game over to it.</div>" +
      "<div><b>3. The games</b>On your computer, drag .zip game files onto Phoenix Setup. Keep their names exactly as they are. Only use ones you have the right to.</div>" +
      "<div><b>If one won't start</b>Its files probably don't match the emulator. Try the other emulator, or a copy made for MAME 2003-Plus. Neo Geo games need neogeo.zip too.</div></div>" +
      '<div class="gb"><button data-g="close">Close</button><button data-g="pads">Controllers</button><button data-g="ra" class="go">Open RetroArch</button></div>';
  }
  $("guideBox").innerHTML = h; $("guideBox").scrollTop = 0; guideSel(-1);
}
function guideSel(i) { var b = $("guideBox").querySelectorAll("button"); guideSel.i = i < 0 ? b.length - 1 : (i + b.length) % b.length; for (var j = 0; j < b.length; j++) b[j].classList.toggle("sel", j === guideSel.i && !!padNow()); }
function closeGuide() { learning = null; guideAt = ""; $("guide").className = ""; save("seen", true); }
function guideDo(k) {
  if (k === "close") closeGuide(); else if (k === "swap") { closeGuide(); swapCore(askOther.g); list.forEach(function (q, i) { if (q.k === askOther.g.k) sel = i; }); paint(); play(); } else if (k === "learn") startLearning(); else if (k === "bt") { if (!N || !N.openBluetooth()) toast("Open the Portal's own Settings, then Bluetooth"); }
  else if (k === "ra") { if (!N || !N.openRetroArch()) toast("RetroArch isn't on this Portal yet"); } else { learning = null; openGuide(k); }
}

/* ---- pressing things ---- */
function onPad(k, held) {
  if (learning) { if (k === "b") { learning = null; openGuide("pads"); } return; }
  if (launching) { if (held) return; if (k === "a" && waiting) { var g = waiting; start(g); } else if (k === "b") { Sfx.hush(false); Sfx.play("back"); stopLaunch(); } return; }
  if (guideAt) {
    if (k === "left" || k === "up") guideSel(guideSel.i - 1 < 0 ? 99 : guideSel.i - 1); else if (k === "right" || k === "down") guideSel(guideSel.i + 1);
    else if (held) return; else if (k === "a") { var b = $("guideBox").querySelectorAll("button")[guideSel.i]; if (b) b.click(); } else if (k === "b") { Sfx.play("back"); closeGuide(); }
    return;
  }
  if (menuOn) {
    if (k === "up" || k === "down") { menuAt = (menuAt + (k === "up" ? -1 : 1) + menuItems.length) % menuItems.length; Sfx.play("tick"); drawMenu(); }
    else if (held) return; else if (k === "a" || k === "right" || k === "left") pickMenu(menuAt); else if (k === "b" || k === "start") { Sfx.play("back"); closeMenu(); }
    return;
  }
  if (k === "up") move(-1, held); else if (k === "down") move(1, held);
  else if (k === "left" || k === "right" || k === "lb" || k === "rb") { if (held || !games.length) return; var i = TABS.map(function (t) { return t[0]; }).indexOf(tab); Sfx.play("tab"); choose(TABS[(i + (k === "left" || k === "lb" ? 2 : 1)) % 3][0]); }
  else if (k === "lt") jump(-1); else if (k === "rt") jump(1);
  else if (held) return;
  else if (k === "a") { if (!info.look) { if (N) N.askToLook(); } else if (!games.length) openGuide("cores"); else play(); }
  else if (k === "x") { var g2 = now(); if (!g2) return; if (faves[g2.k]) delete faves[g2.k]; else { faves[g2.k] = 1; Sfx.play("fave"); } save("faves", faves); choose(tab, g2.k); }
  else if (k === "start" || k === "y") { Sfx.play("tab"); openMenu(); } else if (k === "b") { Sfx.play("back"); leave(); }
}
function onStick(d) {          // held over, it keeps going and speeds up
  clearTimeout(onStick.t); if (!d) return;
  var n = 0; onPad(d, false);
  (function again() { onStick.t = setTimeout(function () { n++; onPad(d, true); again(); }, n ? Math.max(70, 170 - n * 8) : 420); })();
}
document.addEventListener("click", function (e) {
  var b = e.target.closest("button,.row"); if (!b || e.target.closest("#drum") && dragged) return;
  if (b.dataset.pad) onPad(b.dataset.pad, false);
  else if (b.dataset.tab) { Sfx.play("tab"); choose(b.dataset.tab); }
  else if (b.dataset.g) { Sfx.play("tab"); guideDo(b.dataset.g); }
  else if (b.dataset.m) { if (b.dataset.m === "x") closeMenu(); else pickMenu(+b.dataset.m); }
  else if (b.dataset.do) { if (b.dataset.do === "look") { if (N) N.askToLook(); } else openGuide("cores"); }
  else if (b.dataset.i) { if (+b.dataset.i === sel) play(); else { sel = +b.dataset.i; Sfx.play("tick"); turnDrum(); paintCabinet(); paintHints(); } }
});
var dragged = false;
(function () {
  var y0 = null, s0 = 0, d = $("drum");
  d.addEventListener("touchstart", function (e) { y0 = e.touches[0].clientY; s0 = sel; dragged = false; }, { passive: true });
  d.addEventListener("touchmove", function (e) { if (y0 === null || !list.length) return; var by = Math.round((y0 - e.touches[0].clientY) / (46 * unit())), want = ((s0 + by) % list.length + list.length) % list.length; if (Math.abs(y0 - e.touches[0].clientY) > 12) dragged = true; if (want !== sel) { sel = want; Sfx.play("tick"); turnDrum(); clearTimeout(move.t); move.t = setTimeout(paintCabinet, 90); paintHints(); } e.preventDefault(); }, { passive: false });
  d.addEventListener("touchend", function () { y0 = null; setTimeout(function () { dragged = false; }, 60); });
})();

/* ---- coming and going ---- */
function wanted() { if (Music.on && !away && !document.hidden && !launching) Music.resume(); else Music.stop(); }
function onAway() { away = true; clearTimeout(onStick.t); Music.stop(); Sfx.hush(true); }
var tried = null;
function onBack() {
  away = false; stopLaunch(); scan(); onPads();
  if (tried && Date.now() - tried.at < 40000 && !guideAt) askOther(tried.g);      // back so soon: it probably never started
  tried = null;
}
function askOther(g) {
  var other = coreName(coreFor(g) === FBN ? MAME : FBN); closeMenu(); guideAt = "other"; askOther.g = g; $("guide").className = "on";
  $("guideBox").innerHTML = "<h2>DID IT START?</h2><p><b>" + esc(g.show) + "</b> used " + coreName(coreFor(g)) + ". If it didn't start, try " + other + " instead. The Arcade remembers it for this game.</p><p>Each emulator has to be downloaded once in RetroArch first: see Setting up the games.</p>" +
    '<div class="gb"><button data-g="close">It was fine</button><button data-g="cores">Setting up the games</button><button data-g="swap" class="go">Try ' + other + "</button></div>";
  guideSel(-1);
}
document.addEventListener("visibilitychange", wanted);
function tick() { var d = new Date(); var h = d.getHours(), m = ("0" + d.getMinutes()).slice(-2), s = {}; try { s = JSON.parse(localStorage.getItem("settings")) || {}; } catch (e) {}   // the clock the person chose in Phoenix
  $("clock").textContent = s.h24 ? ("0" + h).slice(-2) + ":" + m : (h % 12 || 12) + ":" + m + (h < 12 ? " am" : " pm"); }
function begin(t) {
  readNames(t); Music.setVol(Sfx.vol); ready = true; window.ready = true; tick(); setInterval(tick, 5000); scan(); onPads(); setTimeout(wanted, 600);
  if (!load("seen", false)) openGuide("cores");
}
(function () { var x = new XMLHttpRequest(); x.open("GET", "games.txt"); x.onload = function () { begin(x.responseText || ""); }; x.onerror = function () { begin(""); }; x.send(); })();

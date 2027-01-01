/* Food: two extras that are hidden until somebody turns them on, Recipes and the Calorie counter. Everything saved stays on
   this device. This file has the front screen and its moving fruit; recipes.js and calories.js have the two halves. */
function fdLoad(key, def) { try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? def : v; } catch (e) { return def; } }
function fdStore(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { toast("Could not save · storage full"); } }
var FD_SCREENS = ["food", "recipes", "calories"], extras = { recipes: false, calories: false, arcade: false };
window.onExtras = function () {
  var was = extras.recipes || extras.calories, hadArcade = extras.arcade;
  if (Native) { try { extras = JSON.parse(Native.extras()); } catch (e) {} }
  var on = extras.recipes || extras.calories;
  if (on !== was) {
    if (on && pinnedAt({ b: "food" }) < 0) { if (S.tiles.length >= 13) S.tiles.pop(); S.tiles.push({ b: "food" }); save(); }
    paintTiles();
  }
  if (extras.arcade !== hadArcade) {
    if (extras.arcade && pinnedAt({ b: "arcade" }) < 0) { if (S.tiles.length >= 13) S.tiles.pop(); S.tiles.push({ b: "arcade" }); save(); }
    paintTiles();
  }
  var open = fdOpenScreen(); if (open && (open === "food" ? !on : !extras[open])) closeScreens();
  if ($("setup").classList.contains("open") && (at.step === "food" || at.step === "arcade")) paintSetup();
};
function foodPage() {
  function sw(k, name, what) { return '<div class="pick"><button data-extra="' + k + '" class="' + (extras[k] ? "on" : "") + '">' + name + " " + (extras[k] ? "on" : "off") + "</button></div><p>" + what + "</p>"; }
  return "<p>Two extras that share a <b>Food</b> button on the home screen. What you save stays on this device.</p>" +
    sw("recipes", "Recipes", "Find recipes on cooking websites, keep the ones you like without the adverts, and tick off the steps as you cook.") +
    sw("calories", "Calorie counter", "A food diary for each person in the house, with barcode scanning, a daily target and a weight chart. Scanning needs the camera, and asks before it uses it.") +
    "<p class=dim>Turning one off hides it. Anything saved is still there if you turn it on again.</p>";
}
function arcadePage() {
  return "<p>A neon arcade for your own arcade game files, with a controller or the buttons on the screen. <b>It comes with no games.</b></p>" +
    '<div class="pick"><button data-extra="arcade" class="' + (extras.arcade ? "on" : "") + '">Arcade ' + (extras.arcade ? "on" : "off") + "</button></div>" +
    "<p>It also needs RetroArch, a separate free app that plays the games. On your computer, open <b>Phoenix Setup</b> and click <b>Arcade</b>: it puts RetroArch on, and your game files in the right place.</p>" +
    "<p class=dim>Turning it off hides it. Games and RetroArch stay until you remove them in Phoenix Setup.</p>";
}
function openArcade() {
  if (radio.on) stopRadio(); jbQuiet();
  if (Native) { opening("the Arcade"); setTimeout(function () { Native.openArcade(); }, 60); } else location.href = "arcade/index.html";
}
function fdShow(id) {
  openScreen(id);
  var bg = $("fdBg"); $(id).insertBefore(bg, $(id).firstChild);
  fdFxStart();
}
function fdOpenScreen() { for (var i = 0; i < FD_SCREENS.length; i++) if ($(FD_SCREENS[i]).classList.contains("open")) return FD_SCREENS[i]; return null; }
function openFood() {             // with only one of them on, go straight to it
  if (extras.recipes && !extras.calories) { openRecipes(); return; }
  if (extras.calories && !extras.recipes) { openCalories(); return; }
  fdShow("food");
}
function fdBack() {               // the Back button goes up one step before it leaves
  var s = fdOpenScreen(); if (!s || s === "food") return false;
  if (s === "calories" && CL.pop) { clPopClose(); clRender(); return true; }
  if (s === "recipes" && $("rcDetail").style.display === "block") { rcCloseDetail(); return true; }
  if (!extras.recipes || !extras.calories) return false;
  fdShow("food"); return true;
}
onClose.calories = function () { clPopClose(); };
$("fdRecipes").addEventListener("click", function () { openRecipes(); });
$("fdCalories").addEventListener("click", function () { openCalories(); });
$("rcBack").addEventListener("click", function () { if (!fdBack()) closeScreens(); });
$("clBack").addEventListener("click", function () { if (!fdBack()) closeScreens(); });

/* ---- the moving food backdrop: bouncing fruit friends and floating snacks ---- */
var fdPerf = { n: 0, ms: 0, t: 0 };
var fdFx = { on: false, items: [], chars: [], t: 0, w: 0, h: 0, px: 1 };
function fdFxStart() {
  if (fdFx.on) return;
  fdFx.on = true;
  var last = 0;
  (function loop(ts) {
    if (!fdOpenScreen()) { fdFx.on = false; return; }
    window.requestAnimationFrame(loop);
    if (ts - last < 12) return;
    var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016; last = ts;
    var t0 = performance.now(); try { fdFxDraw(dt); } catch (e) {}
    
  })(0);
}
var FD_KINDS = ["pizza", "donut", "cupcake", "carrot", "cherry", "egg", "cheese", "burger", "lemon", "icecream", "pepper", "croissant"];
function fdFxReset(W, H) {
  fdFx.items = []; fdFx.chars = [];
  var n = Math.round(10 + W * H / 90000);
  for (var i = 0; i < n; i++) fdFx.items.push({ k: FD_KINDS[i % FD_KINDS.length], x: Math.random() * W, y: Math.random() * H * 0.8,
    vx: (Math.random() < .5 ? -1 : 1) * (8 + Math.random() * 16), ph: Math.random() * 7, s: 30 + Math.random() * 34, r: Math.random() * 6, vr: (Math.random() - .5) * .5 });
  var kinds = ["orange", "berry", "banana", "apple", "orange"];
  for (var c = 0; c < kinds.length; c++) fdFx.chars.push({ k: kinds[c], x: W * (0.1 + c * 0.2), vx: (c % 2 ? -1 : 1) * (60 + Math.random() * 50),
    ph: Math.random() * 3, sp: 3.2 + Math.random() * 1.2, hop: 50 + Math.random() * 50, s: 42 + Math.random() * 14,
    blink: 2 + Math.random() * 4, flip: 0, spin: 0, wave: Math.random() * 6 });
}
function fdFxDraw(dt) {
  var cv = $("fdBg"), host = cv.parentNode, rect = host.getBoundingClientRect();
  var W = host.clientWidth, H = host.clientHeight;
  var px = Math.min(1.25, (rect.width / W) * (window.devicePixelRatio || 1));
  if (Math.abs(fdFx.w - W) > 2 || Math.abs(fdFx.h - H) > 2 || fdFx.px !== px) {
    fdFx.w = W; fdFx.h = H; fdFx.px = px;
    cv.width = Math.round(W * px); cv.height = Math.round(H * px);
    fdFxReset(W, H);
  }
  var c = cv.getContext("2d"), t = (fdFx.t += dt);
  c.setTransform(px, 0, 0, px, 0, 0);
  if (!fdFx.bg || fdFx.bg.width !== cv.width || fdFx.bg.height !== cv.height) {   // the parts that never move, drawn once
    var bg = document.createElement("canvas"); bg.width = cv.width; bg.height = cv.height;
    var b = bg.getContext("2d"); b.setTransform(px, 0, 0, px, 0, 0);
    var g = b.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#21122E"); g.addColorStop(.6, "#3A1A35"); g.addColorStop(1, "#4A1F2E");
    b.fillStyle = g; b.fillRect(0, 0, W, H);
    b.fillStyle = "rgba(255,255,255,.035)";
    for (var yy = 30; yy < H * 0.82; yy += 60) for (var xx = ((yy / 60) % 2) * 30 + 15; xx < W; xx += 60) { b.beginPath(); b.arc(xx, yy, 6, 0, 7); b.fill(); }
    var fl = H * 0.86, rw = 0;
    for (var ty2 = fl; ty2 < H; ty2 += 22, rw++) for (var tx2 = (rw % 2) * 22 - 22; tx2 < W; tx2 += 44) { b.fillStyle = "rgba(200,50,62,.75)"; b.fillRect(tx2, ty2, 22, 22); }
    b.fillStyle = "rgba(255,240,230,.12)"; b.fillRect(0, fl, W, H - fl);
    b.fillStyle = "rgba(0,0,0,.25)"; b.fillRect(0, fl, W, 4);
    fdFx.bg = bg;
  }
  c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(fdFx.bg, 0, 0); c.setTransform(px, 0, 0, px, 0, 0);
  // floating snacks
  for (var i = 0; i < fdFx.items.length; i++) {
    var it = fdFx.items[i];
    it.x += it.vx * dt; it.ph += dt; it.r += it.vr * dt;
    if (it.x < -80) it.x = W + 80; if (it.x > W + 80) it.x = -80;
    c.save(); c.globalAlpha = .55;
    c.translate(it.x, it.y + Math.sin(it.ph * .8) * 18); c.rotate(Math.sin(it.r) * .5);
    fdDrawFood(c, it.k, it.s); c.restore();
  }
  // the tablecloth
  var floor = H * 0.86;
  // fruit friends bouncing along
  for (var k = 0; k < fdFx.chars.length; k++) fdDrawChar(c, fdFx.chars[k], dt, t, W, floor);
  if (host.id === "food") fdButtonArt(dt, t);
}
/* ---- moving pictures on the two Food buttons ---- */
var fdArt = { rc: null, cl: null, drops: [], splash: [], bub: [], next: 0.5, fruit: [], kcal: [], needle: 0, nv: 0, target: 0, clNext: 1, n: 0 };
function fdArtCanvas(btn) {
  var cv = btn.querySelector("canvas.fdArt");
  if (!cv) { btn.insertAdjacentHTML("afterbegin", '<canvas class="fdArt" aria-hidden="true"></canvas>'); cv = btn.firstChild; }
  var r = btn.getBoundingClientRect(), W = btn.clientWidth, H = btn.clientHeight, px = Math.min(2, (r.width / W) * (window.devicePixelRatio || 1));
  if (cv.width !== Math.round(W * px) || cv.height !== Math.round(H * px)) { cv.width = Math.round(W * px); cv.height = Math.round(H * px); }
  var c = cv.getContext("2d"); c.setTransform(px, 0, 0, px, 0, 0); c.clearRect(0, 0, W, H);
  return { c: c, W: W, H: H };
}
function fdButtonArt(dt, t) {
  try { fdRecipeArt(fdArtCanvas($("fdRecipes")), dt, t); } catch (e) {}
  try { fdCalArt(fdArtCanvas($("fdCalories")), dt, t); } catch (e) {}
}
function fdRecipeArt(o, dt, t) {
  var c = o.c, W = o.W, H = o.H, A = fdArt;
  var px = W * 0.5, rim = H * 0.66, pw = Math.min(W * 0.2, 140), ph = H * 0.17;
  c.globalAlpha = 0.85;
  // the hob and its flames
  c.fillStyle = "rgba(255,255,255,.06)"; c.fillRect(px - pw * 0.9, rim + ph + 18, pw * 1.8, 8);
  for (var f = 0; f < 9; f++) {
    var fx = px - pw * 0.55 + f * pw * 0.137, fh = 14 + Math.sin(t * 13 + f * 1.7) * 5 + Math.sin(t * 7 + f) * 3;
    var g = c.createLinearGradient(0, rim + ph + 18, 0, rim + ph + 18 - fh);
    g.addColorStop(0, "rgba(80,160,255,.9)"); g.addColorStop(.6, "rgba(255,150,40,.85)"); g.addColorStop(1, "rgba(255,220,90,0)");
    c.fillStyle = g; c.beginPath(); c.moveTo(fx - 6, rim + ph + 18); c.quadraticCurveTo(fx, rim + ph + 18 - fh * 1.6, fx + 6, rim + ph + 18); c.fill();
  }
  // steam
  c.lineCap = "round";
  for (var st = 0; st < 4; st++) {
    var ph2 = (t * 0.35 + st / 4) % 1, sx = px - pw * 0.45 + st * pw * 0.3;
    c.strokeStyle = "rgba(255,255,255," + (0.28 * (1 - ph2)) + ")"; c.lineWidth = 7 + ph2 * 10;
    c.beginPath();
    for (var sy = 0; sy <= 1; sy += 0.1) { var yy = rim - 10 - (ph2 * 0.22 + sy * 0.16) * H, xx = sx + Math.sin(sy * 6 + t * 2 + st) * 14; if (sy) c.lineTo(xx, yy); else c.moveTo(xx, yy); }
    c.stroke();
  }
  // the spoon, stirring
  var sa = t * 1.6, spx = px + Math.cos(sa) * pw * 0.45, spy = rim + Math.sin(sa) * ph * 0.12;
  c.strokeStyle = "#B7793F"; c.lineWidth = 9;
  c.beginPath(); c.moveTo(spx, spy); c.lineTo(spx + pw * 0.45 + Math.cos(sa) * 14, spy - H * 0.24); c.stroke();
  // the pot
  var g2 = c.createLinearGradient(px - pw, 0, px + pw, 0);
  g2.addColorStop(0, "#7A1E1E"); g2.addColorStop(.35, "#D2453A"); g2.addColorStop(1, "#6A1717");
  c.fillStyle = g2;
  c.beginPath(); c.moveTo(px - pw, rim); c.lineTo(px - pw * 0.92, rim + ph); c.quadraticCurveTo(px, rim + ph * 1.25, px + pw * 0.92, rim + ph); c.lineTo(px + pw, rim); c.closePath(); c.fill();
  c.fillStyle = "#3B0E0E"; c.fillRect(px - pw - 24, rim + 6, 26, 10); c.fillRect(px + pw - 2, rim + 6, 26, 10);
  // the soup, bubbling
  c.fillStyle = "#F28C28"; c.beginPath(); c.ellipse(px, rim, pw, ph * 0.22, 0, 0, 7); c.fill();
  c.strokeStyle = "#E5A24A"; c.lineWidth = 5; c.beginPath(); c.ellipse(px, rim, pw, ph * 0.22, 0, 0, 7); c.stroke();
  if (Math.random() < dt * 6) A.bub.push({ x: px + (Math.random() - .5) * pw * 1.6, r: 0, max: 4 + Math.random() * 8 });
  A.bub = A.bub.filter(function (b) {
    b.r += dt * 14;
    c.strokeStyle = "rgba(255,220,160," + (1 - b.r / b.max) + ")"; c.lineWidth = 2;
    c.beginPath(); c.arc(b.x, rim - b.r * 0.3, b.r, Math.PI, 0); c.stroke();
    return b.r < b.max;
  });
  // ingredients tossed in now and then
  A.next -= dt;
  if (A.next < 0) {
    A.next = 0.9 + Math.random() * 1.2;
    var side = Math.random() < .5 ? -1 : 1;
    A.drops.push({ k: ["carrot", "tomato", "leaf", "pepper", "mushroom"][Math.floor(Math.random() * 5)], x: px + side * W * 0.4, y: H * 0.5,
      vx: -side * (W * 0.4 - pw * 0.3 + Math.random() * 30) / 0.85, vy: -300, r: Math.random() * 6, vr: (Math.random() - .5) * 8 });
  }
  A.drops = A.drops.filter(function (d) {
    d.vy += 520 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.r += d.vr * dt;
    if (d.y > rim && Math.abs(d.x - px) < pw) {
      for (var i = 0; i < 7; i++) A.splash.push({ x: d.x, y: rim, vx: (Math.random() - .5) * 160, vy: -120 - Math.random() * 120, l: 0.6 });
      return false;
    }
    c.save(); c.translate(d.x, d.y); c.rotate(d.r); fdIngredient(c, d.k); c.restore();
    return d.y < H + 40;
  });
  c.fillStyle = "#F7B05A";
  A.splash = A.splash.filter(function (p) { p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.l -= dt; c.globalAlpha = Math.max(0, p.l) * 1.3; c.beginPath(); c.arc(p.x, p.y, 3.5, 0, 7); c.fill(); return p.l > 0; });
  c.globalAlpha = 1;
}
function fdIngredient(c, k) {
  if (k === "carrot") { c.fillStyle = "#F58A1F"; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill(); c.strokeStyle = "#FFC27A"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 5, 0, 7); c.stroke(); }
  else if (k === "tomato") { c.fillStyle = "#E53935"; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.fillStyle = "#3FA34D"; c.beginPath(); c.arc(0, -12, 5, 0, 7); c.fill(); }
  else if (k === "leaf") { c.fillStyle = "#4CAF50"; c.beginPath(); c.ellipse(0, 0, 14, 6, 0.4, 0, 7); c.fill(); c.strokeStyle = "#2E7D32"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-12, -4); c.lineTo(12, 4); c.stroke(); }
  else if (k === "pepper") { c.fillStyle = "#FFC107"; c.beginPath(); c.moveTo(-12, 0); c.quadraticCurveTo(0, -16, 12, 0); c.quadraticCurveTo(0, 6, -12, 0); c.fill(); }
  else { c.fillStyle = "#D7C4A8"; c.beginPath(); c.arc(0, -3, 12, Math.PI, 0); c.fill(); c.fillStyle = "#EFE4D2"; c.fillRect(-4, -3, 8, 12); }
}
function fdCalArt(o, dt, t) {
  var c = o.c, W = o.W, H = o.H, A = fdArt;
  var cx = W * 0.5, base = H * 0.95, sw = Math.min(W * 0.2, 130);
  c.globalAlpha = 0.85;
  // a heartbeat line along the top
  c.strokeStyle = "rgba(74,222,128,.55)"; c.lineWidth = 3; c.lineJoin = "round";
  c.beginPath();
  var off = (t * 160) % 260;
  for (var x = 0; x <= W; x += 4) {
    var ph = ((x + off) % 260) / 260, y = H * 0.5;
    if (ph > .42 && ph < .46) y -= (ph - .42) * 900; else if (ph >= .46 && ph < .5) y += -36 + (ph - .46) * 1500; else if (ph >= .5 && ph < .54) y += 24 - (ph - .5) * 600;
    if (x) c.lineTo(x, y); else c.moveTo(x, y);
  }
  c.stroke();
  // the scale: body, dial and plate
  var dr = Math.min(H * 0.12, 42), dialY = base - dr - 12;
  c.fillStyle = "#2E3A46"; c.beginPath(); c.moveTo(cx - sw * 0.75, base); c.lineTo(cx - sw * 0.6, dialY - dr * 0.4); c.lineTo(cx + sw * 0.6, dialY - dr * 0.4); c.lineTo(cx + sw * 0.75, base); c.closePath(); c.fill();
  c.fillStyle = "#F2F4F7"; c.beginPath(); c.arc(cx, dialY + 4, dr, 0, 7); c.fill();
  c.strokeStyle = "#1F2933"; c.lineWidth = 2;
  for (var tk = 0; tk <= 10; tk++) { var a = Math.PI * 0.8 + tk / 10 * Math.PI * 1.4; c.beginPath(); c.moveTo(cx + Math.cos(a) * dr * 0.78, dialY + 4 + Math.sin(a) * dr * 0.78); c.lineTo(cx + Math.cos(a) * dr * 0.92, dialY + 4 + Math.sin(a) * dr * 0.92); c.stroke(); }
  // springy needle
  A.nv += ((A.target - A.needle) * 60 - A.nv * 7) * dt; A.needle += A.nv * dt;
  var na = Math.PI * 0.8 + Math.max(0, Math.min(1, A.needle)) * Math.PI * 1.4;
  c.strokeStyle = "#E53935"; c.lineWidth = 3.5; c.beginPath(); c.moveTo(cx, dialY + 4); c.lineTo(cx + Math.cos(na) * dr * 0.85, dialY + 4 + Math.sin(na) * dr * 0.85); c.stroke();
  c.fillStyle = "#1F2933"; c.beginPath(); c.arc(cx, dialY + 4, 5, 0, 7); c.fill();
  var plateY = dialY - dr - 14 + Math.max(-4, Math.min(8, (A.needle - A.target) * -20 + A.target * 6));
  c.fillStyle = "#C9D2DC"; c.beginPath(); c.ellipse(cx, plateY, sw * 0.7, 10, 0, 0, 7); c.fill();
  c.fillStyle = "#56616E"; c.fillRect(cx - 5, plateY, 10, dialY - dr - plateY);
  // fruit drops onto the plate
  A.clNext -= dt;
  if (A.clNext < 0) {
    if (A.fruit.length >= 3) { A.fruit.forEach(function (f) { f.off = true; f.vx = (f.x < cx ? -1 : 1) * 220; f.vy = -160; }); A.target = 0; A.clNext = 1.6; }
    else {
      var kinds = [["apple", 95], ["banana", 105], ["orange", 60], ["berry", 30]], k = kinds[A.n++ % kinds.length];
      A.fruit.push({ k: k[0], kc: k[1], x: cx + (A.fruit.length - 1) * sw * 0.42, y: H * 0.35, vy: 0, land: false });
      A.clNext = 2.2;
    }
  }
  A.fruit = A.fruit.filter(function (f) {
    var s = 17;
    if (f.off) { f.vy += 700 * dt; f.x += f.vx * dt; f.y += f.vy * dt; }
    else if (!f.land) {
      f.vy += 900 * dt; f.y += f.vy * dt;
      if (f.y > plateY - s * 0.9) {
        f.y = plateY - s * 0.9;
        if (f.vy > 160) f.vy = -f.vy * 0.35; else { f.land = true; f.vy = 0; }
        if (!f.counted) { f.counted = true; A.target = Math.min(1, A.target + f.kc / 330); A.kcal.push({ x: f.x + (f.x < cx ? -60 : 60), y: f.y - 6, v: f.kc, l: 1.6 }); }
      }
    } else f.y = plateY - s * 0.9;
    c.save(); c.translate(f.x, f.y); c.scale(0.5, 0.5); fdBody(c, f.k, s * 2); c.globalAlpha = f.y < H * 0.42 ? Math.max(0, (f.y - H * 0.35) / (H * 0.07)) : 1; c.restore();
    return f.y < H + 60;
  });
  c.globalAlpha = 1; c.font = "bold 20px Roboto, sans-serif"; c.textAlign = "center";
  A.kcal = A.kcal.filter(function (k) { k.l -= dt; k.y -= 14 * dt; c.globalAlpha = Math.min(1, k.l); c.fillStyle = "#4ADE80"; c.fillText("+" + k.v + " kcal", k.x, k.y); return k.l > 0; });
  c.globalAlpha = 1;
}
function fdDrawChar(c, ch, dt, t, W, floor) {
  ch.ph += dt * ch.sp; ch.x += ch.vx * dt; ch.blink -= dt; ch.wave += dt * 6;
  if (ch.x < 40 && ch.vx < 0 || ch.x > W - 40 && ch.vx > 0) ch.vx = -ch.vx;
  if (ch.blink < -0.15) ch.blink = 2 + Math.random() * 4;
  // now and then one does a big flip
  if (!ch.spin && Math.random() < dt * 0.06) { ch.spin = 1; ch.ph = 0; }
  var hopK = ch.spin ? 2.4 : 1, b = Math.abs(Math.sin(ch.ph / hopK));
  if (ch.spin && ch.ph > Math.PI * hopK) { ch.spin = 0; ch.ph = 0; }
  var s = ch.s, y = floor - s * 0.9 - b * ch.hop * hopK;
  var squash = b < 0.12 ? 1 - (0.12 - b) * 1.6 : 1;
  // shadow
  c.fillStyle = "rgba(0,0,0," + (0.28 - b * 0.15) + ")";
  c.beginPath(); c.ellipse(ch.x, floor + 4, s * (0.8 - b * 0.3), s * 0.16, 0, 0, 7); c.fill();
  c.save();
  c.translate(ch.x, y + s * 0.9);
  if (ch.spin) c.rotate((ch.vx > 0 ? 1 : -1) * (ch.ph / (Math.PI * hopK)) * Math.PI * 2);
  c.scale(1 / Math.sqrt(squash), squash);
  c.translate(0, -s * 0.9);
  var dir = ch.vx > 0 ? 1 : -1, leg = Math.sin(ch.ph * 2) * 0.5;
  // legs and shoes
  c.strokeStyle = "#3B2A20"; c.lineWidth = s * 0.08; c.lineCap = "round";
  for (var l = -1; l <= 1; l += 2) {
    var lx = l * s * 0.3, fx = lx + Math.sin(ch.ph * 2 + (l > 0 ? Math.PI : 0)) * s * 0.18;
    c.beginPath(); c.moveTo(lx, s * 0.7); c.lineTo(fx, s * 1.0); c.stroke();
    c.fillStyle = "#F5F5F5"; c.beginPath(); c.ellipse(fx + dir * s * 0.07, s * 1.03, s * 0.15, s * 0.08, 0, 0, 7); c.fill();
  }
  // waving arms
  c.beginPath(); c.moveTo(-s * 0.85, 0); c.lineTo(-s * 1.15, -s * 0.25 + Math.sin(ch.wave) * s * 0.25); c.stroke();
  c.beginPath(); c.moveTo(s * 0.85, 0); c.lineTo(s * 1.15, -s * 0.25 - Math.sin(ch.wave + 1) * s * 0.25); c.stroke();
  fdBody(c, ch.k, s);
  // face: eyes looking the way it is going, rosy cheeks and a big grin
  var ey = -s * 0.12, open = ch.blink > 0 ? 1 : 0.12;
  for (var e = -1; e <= 1; e += 2) {
    c.fillStyle = "#fff"; c.beginPath(); c.ellipse(e * s * 0.26 + dir * s * 0.06, ey, s * 0.17, s * 0.2 * open, 0, 0, 7); c.fill();
    if (open > .5) { c.fillStyle = "#1B1B1B"; c.beginPath(); c.arc(e * s * 0.26 + dir * s * 0.13, ey + s * 0.03, s * 0.09, 0, 7); c.fill();
      c.fillStyle = "#fff"; c.beginPath(); c.arc(e * s * 0.26 + dir * s * 0.15, ey - s * 0.01, s * 0.03, 0, 7); c.fill(); }
  }
  c.fillStyle = "rgba(255,110,130,.45)";
  c.beginPath(); c.arc(-s * 0.5 + dir * s * 0.05, s * 0.18, s * 0.12, 0, 7); c.arc(s * 0.5 + dir * s * 0.05, s * 0.18, s * 0.12, 0, 7); c.fill();
  c.strokeStyle = "#3B1A12"; c.lineWidth = s * 0.07;
  c.beginPath(); c.arc(dir * s * 0.06, s * 0.14, s * (b > .6 ? 0.22 : 0.18), 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
  if (b > .6) { c.fillStyle = "#7A1E2B"; c.beginPath(); c.arc(dir * s * 0.06, s * 0.2, s * 0.12, 0, Math.PI); c.fill(); }
  c.restore();
}
function fdBody(c, k, s) {
  var g;
  if (k === "orange" || k === "apple") {
    g = c.createRadialGradient(-s * 0.3, -s * 0.35, s * 0.1, 0, 0, s);
    if (k === "orange") { g.addColorStop(0, "#FFC46B"); g.addColorStop(1, "#F07D16"); } else { g.addColorStop(0, "#FF8A8A"); g.addColorStop(1, "#D3202E"); }
    c.fillStyle = g; c.beginPath();
    if (k === "apple") { c.moveTo(0, -s * 0.72); c.bezierCurveTo(s * 0.7, -s * 1.1, s * 1.15, -s * 0.2, s * 0.8, s * 0.45); c.bezierCurveTo(s * 0.55, s * 0.9, s * 0.15, s * 0.9, 0, s * 0.78);
      c.bezierCurveTo(-s * 0.15, s * 0.9, -s * 0.55, s * 0.9, -s * 0.8, s * 0.45); c.bezierCurveTo(-s * 1.15, -s * 0.2, -s * 0.7, -s * 1.1, 0, -s * 0.72); }
    else c.arc(0, 0, s * 0.85, 0, 7);
    c.fill();
    c.strokeStyle = "#5B3A1E"; c.lineWidth = s * 0.07; c.beginPath(); c.moveTo(0, -s * 0.75); c.lineTo(s * 0.05, -s * 1.0); c.stroke();
    c.fillStyle = "#3FA34D"; c.beginPath(); c.ellipse(s * 0.25, -s * 0.95, s * 0.25, s * 0.1, -0.5, 0, 7); c.fill();
  } else if (k === "berry") {
    g = c.createRadialGradient(-s * 0.3, -s * 0.3, s * 0.1, 0, 0, s);
    g.addColorStop(0, "#FF6B7A"); g.addColorStop(1, "#C3122C");
    c.fillStyle = g; c.beginPath(); c.moveTo(0, s * 0.95);
    c.bezierCurveTo(-s * 1.0, s * 0.2, -s * 0.95, -s * 0.75, 0, -s * 0.7); c.bezierCurveTo(s * 0.95, -s * 0.75, s * 1.0, s * 0.2, 0, s * 0.95); c.fill();
    c.fillStyle = "#FFE9A0";
    for (var i = 0; i < 12; i++) { var a = i * 2.4, r = s * (0.2 + (i % 4) * 0.14); c.beginPath(); c.ellipse(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.6 + s * 0.25, s * 0.03, s * 0.05, a, 0, 7); c.fill(); }
    c.fillStyle = "#2F9E44";
    for (var j = -2; j <= 2; j++) { c.beginPath(); c.ellipse(j * s * 0.17, -s * 0.72, s * 0.2, s * 0.08, j * 0.5, 0, 7); c.fill(); }
  } else if (k === "banana") {
    c.save(); c.rotate(-0.25);
    c.fillStyle = "#FFD93B"; c.strokeStyle = "#C99A12"; c.lineWidth = s * 0.05;
    c.beginPath(); c.moveTo(-s * 0.55, -s * 0.95); c.quadraticCurveTo(-s * 0.95, s * 0.2, -s * 0.15, s * 0.9); c.quadraticCurveTo(s * 0.7, s * 0.95, s * 0.95, s * 0.2);
    c.quadraticCurveTo(s * 0.2, s * 0.55, s * 0.05, -s * 0.2); c.quadraticCurveTo(-s * 0.05, -s * 0.7, -s * 0.3, -s * 1.0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = "#5B4214"; c.fillRect(-s * 0.48, -s * 1.12, s * 0.2, s * 0.22);
    c.restore();
  }
}
function fdDrawFood(c, k, s) {
  var h = s / 2;
  c.lineWidth = s * 0.05; c.lineJoin = "round";
  if (k === "pizza") {
    c.fillStyle = "#F7C55B"; c.beginPath(); c.moveTo(0, h); c.lineTo(-h * 0.8, -h); c.lineTo(h * 0.8, -h); c.closePath(); c.fill();
    c.fillStyle = "#C47A2C"; c.fillRect(-h * 0.85, -h * 1.1, h * 1.7, h * 0.25);
    c.fillStyle = "#D9363E"; [[0, -h * 0.4], [-h * 0.25, h * 0.05], [h * 0.2, -h * 0.65]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], h * 0.16, 0, 7); c.fill(); });
  } else if (k === "donut") {
    c.fillStyle = "#D99A55"; c.beginPath(); c.arc(0, 0, h, 0, 7); c.fill();
    c.fillStyle = "#F78FB3"; c.beginPath(); c.arc(0, 0, h * 0.85, 0, 7); c.fill();
    c.fillStyle = "#21122E"; c.beginPath(); c.arc(0, 0, h * 0.32, 0, 7); c.fill();
    var cols = ["#FFF", "#6CD4FF", "#FFE066", "#7CFC9A"];
    for (var i = 0; i < 10; i++) { var a = i * 0.63; c.fillStyle = cols[i % 4]; c.save(); c.translate(Math.cos(a) * h * 0.6, Math.sin(a) * h * 0.6); c.rotate(a * 2); c.fillRect(-h * 0.08, -h * 0.025, h * 0.16, h * 0.05); c.restore(); }
  } else if (k === "cupcake") {
    c.fillStyle = "#6EC1E4"; c.beginPath(); c.moveTo(-h * 0.7, 0); c.lineTo(h * 0.7, 0); c.lineTo(h * 0.5, h); c.lineTo(-h * 0.5, h); c.closePath(); c.fill();
    c.fillStyle = "#FFD6E8"; c.beginPath(); c.arc(-h * 0.35, -h * 0.05, h * 0.4, 0, 7); c.arc(h * 0.35, -h * 0.05, h * 0.4, 0, 7); c.arc(0, -h * 0.45, h * 0.42, 0, 7); c.fill();
    c.fillStyle = "#E0283C"; c.beginPath(); c.arc(0, -h * 0.9, h * 0.16, 0, 7); c.fill();
  } else if (k === "carrot") {
    c.fillStyle = "#F58A1F"; c.beginPath(); c.moveTo(0, h); c.lineTo(-h * 0.32, -h * 0.5); c.lineTo(h * 0.32, -h * 0.5); c.closePath(); c.fill();
    c.strokeStyle = "#3FA34D"; c.beginPath(); for (var j = -1; j <= 1; j++) { c.moveTo(0, -h * 0.5); c.lineTo(j * h * 0.3, -h); } c.stroke();
  } else if (k === "cherry") {
    c.strokeStyle = "#3FA34D"; c.beginPath(); c.moveTo(-h * 0.4, h * 0.2); c.quadraticCurveTo(-h * 0.2, -h * 0.6, h * 0.1, -h); c.moveTo(h * 0.45, h * 0.3); c.quadraticCurveTo(h * 0.3, -h * 0.5, h * 0.1, -h); c.stroke();
    c.fillStyle = "#C3122C"; c.beginPath(); c.arc(-h * 0.4, h * 0.45, h * 0.38, 0, 7); c.arc(h * 0.45, h * 0.55, h * 0.38, 0, 7); c.fill();
  } else if (k === "egg") {
    c.fillStyle = "#FFF"; c.beginPath(); c.ellipse(0, 0, h, h * 0.75, 0.3, 0, 7); c.fill();
    c.fillStyle = "#FFB81C"; c.beginPath(); c.arc(h * 0.1, 0, h * 0.38, 0, 7); c.fill();
  } else if (k === "cheese") {
    c.fillStyle = "#FFD54A"; c.beginPath(); c.moveTo(-h, h * 0.5); c.lineTo(h, h * 0.5); c.lineTo(h, -h * 0.2); c.lineTo(-h, h * 0.1); c.closePath(); c.fill();
    c.fillStyle = "#E8B520"; [[-h * 0.3, h * 0.25], [h * 0.45, h * 0.15]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], h * 0.13, 0, 7); c.fill(); });
  } else if (k === "burger") {
    c.fillStyle = "#E3A14B"; c.beginPath(); c.arc(0, -h * 0.1, h * 0.8, Math.PI, 0); c.fill();
    c.fillStyle = "#4CAF50"; c.fillRect(-h * 0.85, -h * 0.1, h * 1.7, h * 0.16);
    c.fillStyle = "#6B3A1E"; c.fillRect(-h * 0.8, h * 0.06, h * 1.6, h * 0.3);
    c.fillStyle = "#E3A14B"; c.fillRect(-h * 0.8, h * 0.36, h * 1.6, h * 0.28);
  } else if (k === "lemon") {
    c.fillStyle = "#FFE14D"; c.beginPath(); c.ellipse(0, 0, h, h * 0.68, 0, 0, 7); c.fill();
    c.beginPath(); c.arc(-h, 0, h * 0.12, 0, 7); c.arc(h, 0, h * 0.12, 0, 7); c.fill();
  } else if (k === "icecream") {
    c.fillStyle = "#D7A05A"; c.beginPath(); c.moveTo(-h * 0.5, -h * 0.1); c.lineTo(h * 0.5, -h * 0.1); c.lineTo(0, h); c.closePath(); c.fill();
    c.fillStyle = "#FFB3C8"; c.beginPath(); c.arc(0, -h * 0.4, h * 0.5, 0, 7); c.fill();
    c.fillStyle = "#B5E8FF"; c.beginPath(); c.arc(h * 0.05, -h * 0.85, h * 0.36, 0, 7); c.fill();
  } else if (k === "pepper") {
    c.fillStyle = "#E53935"; c.beginPath(); c.ellipse(0, h * 0.1, h * 0.6, h * 0.8, 0, 0, 7); c.fill();
    c.fillStyle = "#3FA34D"; c.fillRect(-h * 0.1, -h * 0.95, h * 0.2, h * 0.3);
  } else if (k === "croissant") {
    c.fillStyle = "#E7A24A"; c.beginPath(); c.arc(0, h * 0.4, h, Math.PI * 1.1, Math.PI * 1.9); c.arc(0, h * 0.4, h * 0.45, Math.PI * 1.9, Math.PI * 1.1, true); c.closePath(); c.fill();
    c.strokeStyle = "#B8722A"; c.beginPath(); for (var q = -2; q <= 2; q++) { c.moveTo(q * h * 0.3, -h * 0.05 - Math.abs(q) * -h * 0.05); c.lineTo(q * h * 0.22, h * 0.25); } c.stroke();
  }
}

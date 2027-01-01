/* ---- the 14 small animated skies on the forecast screen ----
   Each card draws its own little weather scene. They are deliberately small and share one
   timer; if the device struggles, the timer slows itself down automatically. */
var MINI_W = 84, MINI_H = 168, minis = [], miniOn = false, miniLast = 0, miniGap = 33, miniCost = 0;
function miniMake(ctx, kind, n) {
  var m = { ctx: ctx, kind: SKY_DAY[kind] ? kind : "cloud", clouds: [], drops: [], flakes: [], flash: 0, next: 2 + (n % 6), t: n };
  var cover = SKY_COVER[m.kind] || 60, count = Math.round(cover / 100 * 4), i;
  if (m.kind === "sun") count = Math.min(count, 1);
  for (i = 0; i < count; i++) m.clouds.push({ x: rnd() * (MINI_W + 70) - 35, y: 38 + rnd() * 50, s: 0.26 + rnd() * 0.22, v: 1.6 + rnd() * 3.4 });
  if (m.kind === "rain" || m.kind === "storm") for (i = 0; i < 13; i++) m.drops.push({ x: rnd() * (MINI_W + 16), y: rnd() * MINI_H, l: 5 + rnd() * 5, v: 140 + rnd() * 90 });
  if (m.kind === "snow") for (i = 0; i < 11; i++) m.flakes.push({ x: rnd() * MINI_W, y: rnd() * MINI_H, r: 0.8 + rnd() * 1.1, v: 11 + rnd() * 13, p: rnd() * 6.3 });
  // the parts that never move are drawn once and then just copied each frame, which keeps all 14 smooth
    m.bg = miniBackground(m.kind);
    var heavy = m.kind === "rain" || m.kind === "storm", col = heavy ? [172, 182, 198] : [238, 242, 248];
    for (i = 0; i < m.clouds.length; i++) m.clouds[i].img = miniCloudSprite(m.clouds[i].s, col, heavy ? 0.92 : 0.82);
  return m;
}
function miniCanvas(w, h) { var c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
function miniBackground(kind) {
  var c = miniCanvas(MINI_W, MINI_H), ctx = c.getContext("2d");
  var pal = SKY_DAY[kind], g = ctx.createLinearGradient(0, 0, 0, MINI_H);
  g.addColorStop(0, rgba(pal[0])); g.addColorStop(1, rgba(pal[1]));
  ctx.fillStyle = g; ctx.fillRect(0, 0, MINI_W, MINI_H);
  if (kind !== "fog") {
    var bright = kind === "sun" ? 1 : (kind === "partly" ? 0.8 : (kind === "cloud" || kind === "snow" ? 0.3 : 0.16));
    var cx = kind === "sun" ? MINI_W / 2 : MINI_W - 24, cy = kind === "sun" ? 58 : 50, r = kind === "sun" ? 17 : 13;
    var halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 3);
    halo.addColorStop(0, "rgba(255,221,130," + (0.5 * bright).toFixed(3) + ")"); halo.addColorStop(1, "rgba(255,221,130,0)");
    ctx.fillStyle = halo; ctx.fillRect(cx - r * 3, cy - r * 3, r * 6, r * 6);
    ctx.fillStyle = "rgba(255,206,96," + (0.25 + 0.75 * bright).toFixed(3) + ")";
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, 2 * Math.PI); ctx.fill();
  }
  return c;
}
var miniShadeImg = null;
function miniShade() {
  if (miniShadeImg) return miniShadeImg;
  var c = miniCanvas(MINI_W, MINI_H), ctx = c.getContext("2d"), shade = ctx.createLinearGradient(0, 0, 0, MINI_H);
  shade.addColorStop(0, "rgba(6,12,28,0.46)"); shade.addColorStop(0.3, "rgba(6,12,28,0.12)"); shade.addColorStop(1, "rgba(6,12,28,0.44)");
  ctx.fillStyle = shade; ctx.fillRect(0, 0, MINI_W, MINI_H);
  return (miniShadeImg = c);
}
function miniCloudSprite(sc, col, alpha) {
  var ox = Math.ceil(42 * sc) + 2, oy = Math.ceil(42 * sc) + 2, c = miniCanvas(Math.ceil(140 * sc) + 4, Math.ceil(80 * sc) + 4);
  drawCloud(c.getContext("2d"), { x: ox, y: oy, s: sc }, col, alpha);
  c.ox = ox; c.oy = oy;
  return c;
}
function drawMini(m, dt) {
  m.t += dt;
  var ctx = m.ctx, kind = m.kind, i;
  ctx.drawImage(m.bg, 0, 0);
  for (i = 0; i < m.clouds.length; i++) {
    var c = m.clouds[i];
    c.x += c.v * dt; if (c.x > MINI_W + 40) c.x = -90;
    ctx.drawImage(c.img, Math.round((c.x - c.img.ox) * 2) / 2, c.y - c.img.oy);
  }
  if (m.drops.length) {
    ctx.strokeStyle = "rgba(176,210,255,0.55)"; ctx.lineWidth = 1.1; ctx.lineCap = "round"; ctx.beginPath();
    for (i = 0; i < m.drops.length; i++) {
      var d = m.drops[i], trail = d.v * dt * 0.8;
      d.y += d.v * dt; d.x -= d.v * 0.18 * dt;
      if (d.y > MINI_H) { d.y = -8; d.x = rnd() * (MINI_W + 16); }
      ctx.moveTo(d.x + trail * 0.18, d.y - trail); ctx.lineTo(d.x - d.l * 0.18, d.y + d.l);
    }
    ctx.stroke();
  }
  if (m.flakes.length) {
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    for (i = 0; i < m.flakes.length; i++) {
      var f = m.flakes[i];
      f.y += f.v * dt; f.x += Math.sin(m.t * 1.2 + f.p) * 7 * dt;
      if (f.y > MINI_H) { f.y = -4; f.x = rnd() * MINI_W; }
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 2 * Math.PI); ctx.fill();
    }
  }
  if (kind === "fog") {
    for (i = 0; i < 3; i++) {
      var fy = 40 + i * 42 + Math.sin(m.t * 0.3 + i) * 7, fx = Math.sin(m.t * 0.16 + i * 1.7) * 16;
      var fg = ctx.createLinearGradient(0, fy, 0, fy + 34);
      fg.addColorStop(0, "rgba(222,228,236,0)"); fg.addColorStop(0.5, "rgba(222,228,236,0.4)"); fg.addColorStop(1, "rgba(222,228,236,0)");
      ctx.fillStyle = fg; ctx.fillRect(fx - 24, fy, MINI_W + 48, 34);
    }
  }
  if (kind === "storm") {
    m.next -= dt;
    if (m.next <= 0) { m.flash = 1; m.next = 4 + rnd() * 7; }
    if (m.flash > 0.02) { ctx.fillStyle = "rgba(255,255,255," + (m.flash * 0.45).toFixed(3) + ")"; ctx.fillRect(0, 0, MINI_W, MINI_H); m.flash *= Math.pow(0.02, dt); }
  }
  ctx.drawImage(miniShade(), 0, 0);
}
function miniFrame(ts) {
  if (!miniOn) return;
  window.requestAnimationFrame(miniFrame);
  if (ts - miniLast < miniGap) return;
  var dt = Math.min(0.3, (ts - miniLast) / 1000);
  miniLast = ts;
  var began = performance.now();
  for (var i = 0; i < minis.length; i++) {
    var m = minis[i], r = m.rect, ctx = m.ctx;
    ctx.save();
      ctx.setTransform(1, 0, 0, 1, r.x, r.y); miniClip(ctx, r.w, r.h, 18);
      ctx.scale(r.w / MINI_W, r.h / MINI_H);
      drawMini(m, dt);
    ctx.restore();
  }
  var took = performance.now() - began;
  miniCost = miniCost ? miniCost * 0.9 + took * 0.1 : took;
  // every frame the screen shows (up to 60 a second) while the 14 skies are quick to draw; less often if it struggles
  miniGap = miniCost < 8 ? 12 : (miniCost < 16 ? 30 : Math.min(120, miniGap + 10));
}
function startMinis() {
  var grid = $("fcGrid"), cv = $("fcSky"), cards = document.querySelectorAll("#fcGrid .fc");
  minis = [];
  if (!cv || !cv.getContext || !cards.length) return;
  var W = grid.offsetWidth, H = grid.offsetHeight;
  if (!W || !H) return;
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  var ctx = cv.getContext("2d");
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
  for (var i = 0; i < cards.length; i++) {
    var c = cards[i], m = miniMake(ctx, c.getAttribute("data-kind"), i);
    m.rect = { x: c.offsetLeft, y: c.offsetTop, w: c.offsetWidth, h: c.offsetHeight };
    minis.push(m);
  }
  if (!window.requestAnimationFrame) return;
  if (miniOn) return;
  miniOn = true; miniLast = 0;
  window.requestAnimationFrame(miniFrame);
}
function miniClip(ctx, w, h, r) {
  ctx.beginPath(); ctx.moveTo(r, 0); ctx.arcTo(w, 0, w, h, r); ctx.arcTo(w, h, 0, h, r); ctx.arcTo(0, h, 0, 0, r); ctx.arcTo(0, 0, w, 0, r); ctx.closePath(); ctx.clip();
}
function stopMinis() { miniOn = false; minis = []; }

function openForecast() {
  if (!weather.days.length) { toast("The forecast hasn't arrived yet"); return; }
  // all 14 little skies are drawn on one canvas behind the cards: much less work than 14 separate ones
  $("fcGrid").innerHTML = '<canvas id="fcSky" aria-hidden="true"></canvas>' + weather.days.map(function (x, i) {
    var d = describe(x.code);
    return '<div class="fc k-' + d[1] + (i ? "" : " today") + '" data-kind="' + d[1] + '"><b>' + (i ? DAYS[x.day].slice(0, 3) : "Today") + "</b><em>" + (S.country === "US" ? x.month + " " + x.date : x.date + " " + x.month) + "</em><i>" + deg(x.max) + "</i><em>Low " + deg(x.min) +
      '</em><strong>' + d[0] + "</strong><span>" + (x.rain === null ? "" : "Rain " + x.rain + "%<br>") + "Wind " + Math.round(x.wind) + (S.mph ? " mph" : " km/h") + "</span></div>";
  }).join("");
  openScreen("forecast"); startMinis();
}
onClose.forecast = stopMinis;

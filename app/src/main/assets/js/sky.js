/* ---- living sky behind the weather panel ----
   Draws the time of day (sun by day, moon with its real phase by night, stars, sunrise and
   sunset colours) and the current weather (clouds, rain, snow, fog, lightning). */
var SKY_W = 420, SKY_H = 416, HORIZON = 262;   // changed to suit the panel, see setSkySize
var SKY_PX = 1, skyHiOn = false;                // dots per sky unit: raised when the sky fills the whole screen
var sky = { kind: "cloud", light: false, cover: null, sunrise: 0, sunset: 0, nextSunrise: 0,
            demo: 0, t: 0, last: 0, flash: 0, nextFlash: 4, ctx: null };
var SKY_DAY = {
  sun:    [[23, 85, 159], [74, 143, 208]],
  partly: [[30, 88, 155], [84, 146, 204]],
  cloud:  [[62, 84, 112], [112, 134, 160]],
  fog:    [[78, 92, 110], [128, 140, 154]],
  rain:   [[44, 58, 80], [84, 102, 126]],
  snow:   [[70, 86, 110], [132, 148, 168]],
  storm:  [[30, 36, 52], [62, 72, 94]]
};
var SKY_NIGHT = {
  sun:    [[8, 12, 32], [24, 34, 74]],
  partly: [[8, 12, 32], [24, 34, 74]],
  cloud:  [[14, 18, 34], [34, 42, 66]],
  fog:    [[20, 24, 36], [44, 50, 66]],
  rain:   [[10, 14, 26], [28, 36, 56]],
  snow:   [[20, 26, 44], [52, 62, 88]],
  storm:  [[8, 10, 20], [24, 28, 46]]
};
var SKY_COVER = { sun: 5, partly: 40, cloud: 85, fog: 90, rain: 95, snow: 90, storm: 100 };
var seed = 12345;
function rnd() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }
var skyClouds = [], skyDrops = [], skyFlakes = [], skyStars = [];
function makeSkyBits() {
  var i;
  skyClouds = []; skyDrops = []; skyFlakes = []; skyStars = [];
  for (i = 0; i < 7; i++) skyClouds.push({ x: rnd() * (SKY_W + 200) - 100, y: 34 + rnd() * (SKY_H * 0.41), s: 0.7 + rnd() * 0.7, v: 4 + rnd() * 7 });
  for (i = 0; i < 70; i++) skyDrops.push({ x: rnd() * (SKY_W + 40), y: rnd() * SKY_H, l: 9 + rnd() * 9, v: 380 + rnd() * 220 });
  for (i = 0; i < 55; i++) skyFlakes.push({ x: rnd() * SKY_W, y: rnd() * SKY_H, r: 1.2 + rnd() * 2, v: 26 + rnd() * 34, p: rnd() * 6.3 });
  var nStars = Math.round(46 * Math.max(1, SKY_W * HORIZON / (420 * 262)));
  for (i = 0; i < nStars; i++) skyStars.push({ x: rnd() * SKY_W, y: rnd() * (HORIZON - 10), r: 0.5 + rnd() * 1.2, p: rnd() * 6.3, w: 0.6 + rnd() * 1.6, big: rnd() < 0.12 });
}
makeSkyBits();
/* Fits a canvas to the box it sits in: exact size on screen, and a sensible number of
   dots to draw (capped, so a bigger panel does not cost the Portal more work). */
function fitCanvas(canvasId, boxId, maxDots) {
  var cv = $(canvasId), box = $(boxId);
  if (!cv || !box) return null;
  var w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return null;
  cv.style.width = w + "px";
  cv.style.height = h + "px";
  var k = Math.min(1, Math.sqrt(maxDots / (w * h)));
  return { w: Math.round(w * k), h: Math.round(h * k), cssW: w, cssH: h };
}
function sizeSky() {
  if (skyHiOn) { skyHi(true); return; }
  if (VL.size()) return;
  var m = fitCanvas("skyCanvas", "weather", 190000), d = m && Math.min(m.cssW * (window.devicePixelRatio || 1) / m.w, 1.9);
  if (m) setSkySize(m.w, m.h, Math.max(1, d), 0.63);
}
/* Full-screen sky (Video screen, screensaver): drawn at the screen's own sharpness, same shapes and sizes */
function skyHi(on) {
  if (!on) { if (!skyHiOn) return; skyHiOn = false; sizeSky(); return; }
  skyHiOn = true;
  var dpr = window.devicePixelRatio || 1, W = window.innerWidth * dpr, H = window.innerHeight * dpr;
  var lh = 460, lw = Math.round(lh * W / H);
  var px = Math.min(H / lh, Math.sqrt(600000 / (W * H)) * H / lh);
  setSkySize(lw, lh, px, 0.86);
}
/* The weather panel is a different shape in portrait, so the sky is drawn to match. */
function setSkySize(w, h, px, hz) {
  w = Math.max(200, Math.round(w)); h = Math.max(200, Math.round(h)); px = px || 1; hz = hz || 0.63;
  if (w === SKY_W && h === SKY_H && px === SKY_PX && HORIZON === Math.round(h * hz)) return;
  SKY_W = w; SKY_H = h; SKY_PX = px; HORIZON = Math.round(h * hz);
  var cv = $("skyCanvas");
  if (cv) { cv.width = Math.round(SKY_W * px); cv.height = Math.round(SKY_H * px); }
  makeSkyBits();
  if (sky) sky.life = [];
}
function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
function rgba(c, a) { return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + (a === undefined ? 1 : a) + ")"; }
function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
/* 0 = new moon, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter */
function moonPhase(ms) {
  var p = ((ms - Date.UTC(2000, 0, 6, 18, 14)) / 86400000 / 29.530588853) % 1;
  return p < 0 ? p + 1 : p;
}
/* Where we are in the day: is it day, how far across the sky (0..1), how light (0..1), how much sunrise/sunset glow (0..1) */
function skyClock(now) {
  var sr = sky.sunrise, ss = sky.sunset, tw = 40 * 60000;
  if (!sr || !ss) {
    var h = new Date(now).getHours(), isDay = h >= 7 && h < 17;
    return { day: isDay, f: 0.5, light: isDay ? 1 : 0, glow: 0 };
  }
  var day = now >= sr && now < ss, f;
  if (day) f = (now - sr) / (ss - sr);
  else if (now >= ss) f = (now - ss) / ((sky.nextSunrise || sr + 86400000) - ss);
  else f = (now - (ss - 86400000)) / (sr - (ss - 86400000));
  var light = clamp01((now - (sr - tw / 2)) / tw) * clamp01(((ss + tw / 2) - now) / tw);
  var glow = clamp01(1 - Math.min(Math.abs(now - sr), Math.abs(now - ss)) / (50 * 60000));
  return { day: day, f: clamp01(f), light: light, glow: glow };
}
function skyBodyAt(f) {
  return { x: 34 + f * (SKY_W - 68), y: HORIZON - Math.sin(Math.PI * f) * (HORIZON - 64) };
}
function drawMoon(ctx, x, y, r, phase, darkCol) {
  var lit = "#EEF1F8", waxing = phase < 0.5, k = Math.cos(2 * Math.PI * phase); // k: 1 new, -1 full
  ctx.fillStyle = darkCol;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI); ctx.fill();
  ctx.fillStyle = lit;                       // the lit half
  ctx.beginPath();
  if (waxing) ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2); else ctx.arc(x, y, r, Math.PI / 2, 3 * Math.PI / 2);
  ctx.fill();
  ctx.fillStyle = k > 0 ? darkCol : lit;      // the curved edge of the shadow
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.01, r * Math.abs(k)), r, 0, 0, 2 * Math.PI); ctx.fill();
}
function drawCloud(ctx, c, col, alpha) {
  ctx.fillStyle = rgba(col, alpha);
  var s = c.s, parts = [[0, 0, 26], [28, -10, 30], [58, 0, 24], [18, 12, 24], [44, 12, 24], [-22, 8, 18], [80, 8, 16]];
  for (var i = 0; i < parts.length; i++) {
    ctx.beginPath(); ctx.arc(c.x + parts[i][0] * s, c.y + parts[i][1] * s, parts[i][2] * s, 0, 2 * Math.PI); ctx.fill();
  }
}
function drawSky(now, dt) {
  if (VL.paint(now, dt) || S.scene === "plain" && OPEN.paint(now, dt)) return;
  var ctx = sky.ctx, kind = sky.kind, i;
  if (!SKY_DAY[kind]) kind = "cloud";
  var c = skyClock(now), coverPct = (sky.cover === null || sky.cover === undefined) ? SKY_COVER[kind] : sky.cover;
  var cover = clamp01(Math.max(coverPct, kind === "sun" ? 0 : SKY_COVER[kind] * 0.6) / 100);
  sky.t += dt;

  // sky colour
  ctx.setTransform(SKY_PX, 0, 0, SKY_PX, 0, 0);
  var top = mix(SKY_NIGHT[kind][0], SKY_DAY[kind][0], c.light), bottom = mix(SKY_NIGHT[kind][1], SKY_DAY[kind][1], c.light);
  var g = ctx.createLinearGradient(0, 0, 0, SKY_H);
  g.addColorStop(0, rgba(top)); g.addColorStop(1, rgba(bottom));
  ctx.fillStyle = g; ctx.fillRect(0, 0, SKY_W, SKY_H);

  // stars
  var starAlpha = Math.pow(1 - c.light, 3) * (1 - Math.min(0.9, cover));
  if (starAlpha > 0.02) {
    for (i = 0; i < skyStars.length; i++) {
      var st = skyStars[i], tw = Math.abs(Math.sin(sky.t * (st.w || 0.9) + st.p));
      var a = starAlpha * (0.3 + 0.7 * tw);
      ctx.fillStyle = "rgba(255,255,255," + a.toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(st.x, st.y, st.r, 0, 2 * Math.PI); ctx.fill();
      if (st.big && tw > 0.82) {   // the brighter stars sparkle with a little cross of light
        var L = st.r * (3 + 6 * (tw - 0.82) / 0.18);
        ctx.strokeStyle = "rgba(220,232,255," + (a * 0.8).toFixed(3) + ")"; ctx.lineWidth = 0.6;
        ctx.beginPath(); ctx.moveTo(st.x - L, st.y); ctx.lineTo(st.x + L, st.y); ctx.moveTo(st.x, st.y - L); ctx.lineTo(st.x, st.y + L); ctx.stroke();
      }
    }
  }

  // sun or moon, travelling across in step with the real daylight hours
  var b = skyBodyAt(c.f), dim = 1 - cover * 0.65, halo;
  sky.bodyX = b.x; sky.f = c.f;
  if (c.day) {
    halo = ctx.createRadialGradient(b.x, b.y, 8, b.x, b.y, 84);
    halo.addColorStop(0, "rgba(255,220,120," + (0.55 * dim).toFixed(3) + ")"); halo.addColorStop(1, "rgba(255,220,120,0)");
    ctx.fillStyle = halo; ctx.fillRect(b.x - 84, b.y - 84, 168, 168);
    ctx.fillStyle = rgba(mix([255, 190, 90], [255, 218, 110], Math.sin(Math.PI * c.f)), 0.12 + 0.88 * dim * dim);
    ctx.beginPath(); ctx.arc(b.x, b.y, 24, 0, 2 * Math.PI); ctx.fill();
  } else {
    halo = ctx.createRadialGradient(b.x, b.y, 6, b.x, b.y, 60);
    halo.addColorStop(0, "rgba(220,228,255," + (0.28 * dim).toFixed(3) + ")"); halo.addColorStop(1, "rgba(220,228,255,0)");
    ctx.fillStyle = halo; ctx.fillRect(b.x - 60, b.y - 60, 120, 120);
    ctx.globalAlpha = 0.4 + 0.6 * dim;
    drawMoon(ctx, b.x, b.y, 21, moonPhase(now), rgba(mix(top, [40, 52, 92], 0.6)));
    ctx.globalAlpha = 1;
  }

  // sunrise and sunset colours along the horizon
  if (c.glow > 0.02) {
    var warm = ctx.createLinearGradient(0, 40, 0, SKY_H);
    var ga = c.glow * (1 - cover * 0.6);
    warm.addColorStop(0, "rgba(199,96,122,0)");
    warm.addColorStop(0.55, "rgba(214,110,118," + (0.45 * ga).toFixed(3) + ")");
    warm.addColorStop(1, "rgba(246,160,84," + (0.8 * ga).toFixed(3) + ")");
    ctx.fillStyle = warm; ctx.fillRect(0, 40, SKY_W, SKY_H - 40);
  }

  // passers-by: satellites and shooting stars at night; birds, balloons and planes by day
  try { drawSkyLife(ctx, c, dt, cover, starAlpha, kind); } catch (e) {}

  // clouds
  var heavy = kind === "rain" || kind === "storm";
  var n = Math.round(cover * skyClouds.length);
  if (kind === "sun") n = Math.min(n, 1);
  var cloudCol = mix(heavy ? [70, 80, 98] : [58, 66, 92], heavy ? [150, 160, 176] : [240, 244, 250], c.light);
  for (i = 0; i < n; i++) {
    var cl = skyClouds[i];
    cl.x += cl.v * dt; if (cl.x > SKY_W + 60) cl.x = -130;
    drawCloud(ctx, cl, cloudCol, heavy ? 0.9 : 0.8);
  }
  if (cover > 0.8) { ctx.fillStyle = rgba(cloudCol, 0.16); ctx.fillRect(0, 0, SKY_W, SKY_H); }

  // rain
  if (heavy || (kind === "rain")) {
    var drops = sky.light ? 24 : (kind === "storm" ? 70 : 56);
    ctx.strokeStyle = "rgba(176,210,255,0.5)"; ctx.lineWidth = 1.3; ctx.lineCap = "round"; ctx.beginPath();
    for (i = 0; i < drops; i++) {
      var d = skyDrops[i];
      d.y += d.v * dt; d.x -= d.v * 0.18 * dt;
      if (d.y > SKY_H) { d.y = -20; d.x = rnd() * (SKY_W + 40); }
      var trail = d.v * dt * 0.8;   // stretch each drop over the distance it fell since the last picture, so it streaks rather than jumps
      ctx.moveTo(d.x + trail * 0.18, d.y - trail); ctx.lineTo(d.x - d.l * 0.18, d.y + d.l);
    }
    ctx.stroke();
  }
  // snow
  if (kind === "snow") {
    ctx.fillStyle = "rgba(255,255,255,0.92)";
    for (i = 0; i < skyFlakes.length; i++) {
      var fl = skyFlakes[i];
      fl.y += fl.v * dt; fl.x += Math.sin(sky.t * 1.2 + fl.p) * 12 * dt;
      if (fl.y > SKY_H) { fl.y = -6; fl.x = rnd() * SKY_W; }
      ctx.beginPath(); ctx.arc(fl.x, fl.y, fl.r, 0, 2 * Math.PI); ctx.fill();
    }
  }
  // fog
  if (kind === "fog") {
    for (i = 0; i < 4; i++) {
      var fy = 70 + i * 62 + Math.sin(sky.t * 0.25 + i) * 10, fx = Math.sin(sky.t * 0.12 + i * 1.7) * 40;
      var fg = ctx.createLinearGradient(0, fy, 0, fy + 54);
      fg.addColorStop(0, "rgba(220,226,234,0)"); fg.addColorStop(0.5, "rgba(220,226,234,0.34)"); fg.addColorStop(1, "rgba(220,226,234,0)");
      ctx.fillStyle = fg; ctx.fillRect(fx - 60, fy, SKY_W + 120, 54);
    }
  }
  // lightning
  if (kind === "storm") {
    sky.nextFlash -= dt;
    if (sky.nextFlash <= 0) { sky.flash = 1; sky.nextFlash = 5 + rnd() * 8; }
    if (sky.flash > 0.02) { ctx.fillStyle = "rgba(255,255,255," + (sky.flash * 0.4).toFixed(3) + ")"; ctx.fillRect(0, 0, SKY_W, SKY_H); sky.flash *= Math.pow(0.02, dt); }
  }
  // Christmas, Halloween, birthdays and the rest
  try { drawFestiveSky(ctx, c, dt); } catch (e) { console.log(e); }
  // a little shade behind the writing so it stays readable on a bright sky
  var shade = ctx.createLinearGradient(0, 0, 0, SKY_H);
  shade.addColorStop(0, "rgba(6,12,28," + (0.10 + 0.14 * c.light).toFixed(3) + ")"); shade.addColorStop(0.45, "rgba(6,12,28,0.04)"); shade.addColorStop(1, "rgba(6,12,28,0.30)");
  ctx.fillStyle = shade; ctx.fillRect(0, 0, SKY_W, SKY_H);
}
function drawSkyLife(ctx, c, dt, cover, starAlpha, kind) {
  if (!sky.life) sky.life = [];
  sky.nextLife = (sky.nextLife === undefined ? 4 : sky.nextLife) - dt;
  var wet = kind === "rain" || kind === "storm" || kind === "fog" || kind === "snow";
  if (sky.nextLife <= 0) {
    sky.nextLife = 8 + rnd() * 18;
    var dir = rnd() < 0.5 ? 1 : -1, y = 20 + rnd() * (HORIZON * 0.55);
    if (starAlpha > 0.15) {
      if (rnd() < 0.65) sky.life.push({ k: "sat", x: dir > 0 ? -4 : SKY_W + 4, y: y, vx: dir * (10 + rnd() * 9), vy: (rnd() - 0.5) * 4, t: 0 });
      else sky.life.push({ k: "meteor", x: rnd() * SKY_W, y: 10 + rnd() * HORIZON * 0.4, vx: dir * (220 + rnd() * 120), vy: 90 + rnd() * 60, t: 0, life: 0.7 });
    } else if (c.light > 0.55 && !wet) {
      var pick = rnd();
      if (pick < 0.5) {
        var n = 3 + Math.floor(rnd() * 5);
        for (var i = 0; i < n; i++) sky.life.push({ k: "bird", x: (dir > 0 ? -20 : SKY_W + 20) - dir * (i * 14 + rnd() * 8), y: y + Math.abs(i - n / 2) * 7 + rnd() * 4, vx: dir * (26 + rnd() * 4), t: rnd() * 6 });
      } else if (pick < 0.8) sky.life.push({ k: "balloon", x: dir > 0 ? -30 : SKY_W + 30, y: y, vx: dir * (5 + rnd() * 4), t: 0, col: [[230, 80, 80], [250, 190, 60], [90, 170, 240], [140, 210, 120]][Math.floor(rnd() * 4)] });
      else sky.life.push({ k: "plane", x: dir > 0 ? -20 : SKY_W + 20, y: 18 + rnd() * HORIZON * 0.3, vx: dir * (34 + rnd() * 10), t: 0 });
    }
  }
  sky.life = sky.life.filter(function (o) {
    o.t += dt; o.x += o.vx * dt; o.y += (o.vy || 0) * dt;
    var d = o.vx > 0 ? 1 : -1;
    if (o.k === "sat") {   // a slow, steady point of light, now and then catching the sun
      var fl = Math.max(0, Math.sin(o.t * 0.35) - 0.92) * 12;
      ctx.fillStyle = "rgba(255,255,255," + Math.min(1, starAlpha * (0.85 + fl)).toFixed(3) + ")";
      ctx.beginPath(); ctx.arc(o.x, o.y, 0.9 + fl, 0, 2 * Math.PI); ctx.fill();
    } else if (o.k === "meteor") {
      var a = Math.max(0, 1 - o.t / o.life) * starAlpha, g = ctx.createLinearGradient(o.x, o.y, o.x - o.vx * 0.12, o.y - o.vy * 0.12);
      g.addColorStop(0, "rgba(255,255,255," + a.toFixed(3) + ")"); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.strokeStyle = g; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x - o.vx * 0.12, o.y - o.vy * 0.12); ctx.stroke();
      return o.t < o.life;
    } else if (o.k === "bird") {   // a small flapping V
      var w = Math.sin(o.t * 9) * 3, s = 4.5;
      ctx.strokeStyle = "rgba(30,36,50,0.75)"; ctx.lineWidth = 1.3; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(o.x - s, o.y - w); ctx.quadraticCurveTo(o.x - s * 0.4, o.y - 1, o.x, o.y + 0.5);
      ctx.quadraticCurveTo(o.x + s * 0.4, o.y - 1, o.x + s, o.y - w); ctx.stroke();
      o.y += Math.sin(o.t * 1.3) * 3 * dt;
    } else if (o.k === "balloon") {   // a striped hot-air balloon bobbing along
      var by = o.y + Math.sin(o.t * 0.6) * 4, r = 11, col = o.col;
      ctx.fillStyle = rgba(col, 0.95); ctx.beginPath(); ctx.arc(o.x, by, r, Math.PI, 0); ctx.quadraticCurveTo(o.x + r, by + r * 0.9, o.x + 3, by + r * 1.35);
      ctx.lineTo(o.x - 3, by + r * 1.35); ctx.quadraticCurveTo(o.x - r, by + r * 0.9, o.x - r, by); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.55)"; ctx.beginPath(); ctx.ellipse(o.x, by + 1, r * 0.35, r * 1.1, 0, 0, 2 * Math.PI); ctx.fill();
      ctx.strokeStyle = "rgba(60,50,40,0.8)"; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(o.x - 3, by + r * 1.35); ctx.lineTo(o.x - 2.2, by + r * 1.75); ctx.moveTo(o.x + 3, by + r * 1.35); ctx.lineTo(o.x + 2.2, by + r * 1.75); ctx.stroke();
      ctx.fillStyle = "rgba(120,80,50,0.95)"; ctx.fillRect(o.x - 2.4, by + r * 1.75, 4.8, 3.2);
    } else if (o.k === "plane") {   // a high jet with a fading contrail
      var tl = Math.min(140, o.t * Math.abs(o.vx)), g2 = ctx.createLinearGradient(o.x, o.y, o.x - d * tl, o.y);
      g2.addColorStop(0, "rgba(255,255,255,0.7)"); g2.addColorStop(1, "rgba(255,255,255,0)");
      ctx.strokeStyle = g2; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(o.x - d * 3, o.y); ctx.lineTo(o.x - d * tl, o.y); ctx.stroke();
      ctx.fillStyle = "rgba(235,240,248,0.95)"; ctx.beginPath(); ctx.moveTo(o.x + d * 4, o.y); ctx.lineTo(o.x - d * 3, o.y - 1); ctx.lineTo(o.x - d * 3, o.y + 1); ctx.fill();
      ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(o.x - d * 1.5, o.y - 3); ctx.lineTo(o.x - d * 2.5, o.y); ctx.lineTo(o.x - d * 1.5, o.y + 3); ctx.fill();
    }
    return o.x > -60 && o.x < SKY_W + 60 && o.y < SKY_H + 20;
  });
}
/* One loop draws the sky, wherever it is being shown. The standby screen borrows the same picture. */
function skyFrame(ts) {
  requestAnimationFrame(skyFrame);
  if (document.querySelector(".screen.open:not(#group):not(#radio)") && !standby.on || saver.on) { sky.last = ts; sky.statAt = 0; return; }   // covered by a full screen: rest
  var busy = sky.kind === "rain" || sky.kind === "storm" || sky.kind === "snow" || !!festiveNow();
  var gap = sky.vl ? 30 : busy ? (sky.cost < 8 ? 12 : 30) : 45;      // falling things need more pictures a second than a calm sky
  if (!sky.ctx || ts - sky.last < gap) return;
  var dt = Math.min(0.2, (ts - sky.last) / 1000); sky.last = ts;
  var began = performance.now();
  drawSky(Date.now(), dt);
  try { festiveSkyGround(); } catch (e) { console.log(e); }
  drawRadioSky();
  sky.cost = (sky.cost || 0) * 0.9 + (performance.now() - began) * 0.1;
  sky.frames = (sky.frames || 0) + 1;
  if (!sky.statAt || ts - sky.statAt > 15000) { sky.statAt = ts; sky.frames = 0; }
  else if (ts - sky.statAt > 10000) { VL.watch(sky.frames * 1000 / (ts - sky.statAt), sky.cost, 1000 / Math.max(17, gap)); sky.statAt = ts; sky.frames = 0; }
}
function startSky() {
  var cv = $("skyCanvas");
  sky.ctx = cv.getContext("2d");
  sizeSky();
  requestAnimationFrame(skyFrame);
}

/* Seasonal days: which ones apply today, and the artwork for them.
   Every occasion can be switched off in Settings, and some only apply in certain countries. */
var OCCASIONS = [
  { id: "christmas", name: "Christmas", greet: "Merry Christmas!", badge: "\uD83C\uDF84" },
  { id: "newyear",   name: "New Year", greet: "Happy New Year!", badge: "\uD83C\uDF86" },
  { id: "valentine", name: "Valentine's Day", greet: "Happy Valentine's Day!", badge: "\uD83D\uDC98" },
  { id: "easter",    name: "Easter", greet: "Happy Easter!", badge: "\uD83D\uDC23" },
  { id: "halloween", name: "Halloween", greet: "Happy Halloween!", badge: "\uD83C\uDF83" },
  { id: "bonfire",   name: "Bonfire Night", greet: "Happy Bonfire Night!", badge: "\uD83D\uDD25", only: ["GB"] },
  { id: "july4",     name: "4th of July", greet: "Happy 4th of July!", badge: "\uD83C\uDF86", only: ["US"], art: "newyear" },
  { id: "thanksgiving", name: "Thanksgiving", greet: "Happy Thanksgiving!", badge: "\uD83E\uDD83", only: ["US", "CA"] },
  { id: "canada",    name: "Canada Day", greet: "Happy Canada Day!", badge: "\uD83C\uDF86", only: ["CA"], art: "newyear" }
];
var festive = { preview: "", t: 0, bits: [], fx: [], next: 0 };
function easterSunday(y) {
  var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
    g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
    l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
}
function thanksgivingDay(y) {   // fourth Thursday of November in the US, second Monday of October in Canada
  if (S.country === "US") return new Date(y, 10, 22 + (4 - new Date(y, 10, 1).getDay() + 7) % 7);
  if (S.country === "CA") return new Date(y, 9, 8 + (1 - new Date(y, 9, 1).getDay() + 7) % 7);
  return null;
}
function occasionsHere() {
  return OCCASIONS.filter(function (o) { return !o.only || o.only.indexOf(S.country) >= 0; });
}
function occasionOn(date) {   // the occasion for a date, as an id, whether or not it is switched on
  var m = date.getMonth() + 1, d = date.getDate();
  if ((m === 12 && d === 31) || (m === 1 && d === 1)) return "newyear";
  if (m === 12) return "christmas";
  if (m === 2 && d === 14) return "valentine";
  var th = thanksgivingDay(date.getFullYear()); if (th) { th = Math.round((th - startOfDay(date)) / 86400000); if (th >= 0 && th <= 3) return "thanksgiving"; }
  if (m === 10 && d >= 25) return "halloween";
  if (m === 11 && d <= 6) return "bonfire";
  if (m === 7 && d === 4) return "july4";
  if (m === 7 && d === 1) return "canada";
  var diff = Math.round((startOfDay(date) - easterSunday(date.getFullYear())) / 86400000);
  return diff >= -2 && diff <= 1 ? "easter" : "";
}
function festiveNow() {
  var want = festive.preview || occasionOn(new Date()), list = occasionsHere();
  for (var i = 0; i < list.length; i++) if (list[i].id === want && (festive.preview || S.occasionsOff.indexOf(want) < 0))
    return { id: list[i].art || want, day: want, greet: list[i].greet, badge: list[i].badge };
  return null;
}
function festiveRefreshText() { tick(); renderUpcoming(); }

function fRand(a, b) { return a + Math.random() * (b - a); }
var FW_FLAG = { july4: [[255, 80, 92], [255, 250, 255], [110, 150, 255]], canada: [[255, 70, 80], [255, 245, 245]] };
var FW_COLS = [[255, 90, 90], [255, 210, 80], [120, 200, 255], [180, 120, 255], [120, 255, 160], [255, 140, 220]];
function festiveFirework(x, y, big) {
  var kind = Math.random(), gold = kind > 0.78, ring = kind < 0.2, n = ring ? 30 : (big ? 64 : 46), sp = (big ? 92 : 68) * (gold ? 0.8 : 1) * (sky.vl && VL.layout() === 3 ? 1.35 : 1);
  var o = festiveNow(), cs = o && FW_FLAG[o.day] || FW_COLS;
  var c1 = gold ? [255, 196, 96] : cs[Math.floor(Math.random() * cs.length)], c2 = gold || Math.random() < 0.5 ? c1 : cs[Math.floor(Math.random() * cs.length)], p = [];
  for (var i = 0; i < n; i++) {
    var a = (i / n) * 6.283 + Math.random() * 0.15, v = sp * (ring ? 0.95 + Math.random() * 0.08 : Math.sqrt(0.06 + 0.94 * Math.random()));
    p.push([x, y, Math.cos(a) * v, Math.sin(a) * v, i % 2]);
  }
  return { k: "shell", x: x, y: y, p: p, c: [c1, c2], gold: gold, r: sp, t: 0, life: gold ? 2.6 : (big ? 2.1 : 1.7) };
}
function drawShell(ctx, f, dt, day) {
  var u = f.t / f.life, a = u < 0.45 ? 1 : Math.max(0, 1 - (u - 0.45) / 0.55), i, j, p, g, tail = f.gold ? 0.3 : 0.13;
  if (u >= 1) return false;
  var kx = Math.pow(0.32, dt), ky = Math.pow(0.42, dt);
  for (i = 0; i < f.p.length; i++) { p = f.p[i]; p[0] += p[2] * dt; p[1] += p[3] * dt; p[3] += (f.gold ? 26 : 17) * dt; p[2] *= kx; p[3] *= ky; }
  ctx.save(); if (!day) ctx.globalCompositeOperation = "lighter"; ctx.lineCap = "round";
  // the flash, and its colour on the sky round it
  var fl = Math.max(0, 1 - f.t / 0.9), R = f.r * 1.5;
  if (fl > 0) {
    g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, R);
    g.addColorStop(0, rgba(f.c[0], ((day ? 0.3 : 0.5) * fl * fl).toFixed(3))); g.addColorStop(0.35, rgba(f.c[0], (0.16 * fl).toFixed(3))); g.addColorStop(1, rgba(f.c[0], 0));
    ctx.fillStyle = g; ctx.fillRect(f.x - R, f.y - R, R * 2, R * 2);
  }
  for (j = 0; j < 2; j++) {
    ctx.beginPath();
    for (i = 0; i < f.p.length; i++) {
      p = f.p[i]; if (p[4] !== j || (u > 0.6 && Math.random() < 0.3)) continue;          // the last embers twinkle
      ctx.moveTo(p[0] - p[2] * tail, p[1] - p[3] * tail); ctx.lineTo(p[0], p[1] + 0.1);
    }
    ctx.strokeStyle = rgba(f.c[j], (a * 0.22).toFixed(3)); ctx.lineWidth = 4.2; ctx.stroke();
    ctx.strokeStyle = rgba(f.c[j], (a * 0.95).toFixed(3)); ctx.lineWidth = 1.3; ctx.stroke();
  }
  // white-hot heads while it is young
  if (u < 0.5) {
    ctx.fillStyle = "rgba(255,255,255," + ((1 - u * 2) * 0.9).toFixed(3) + ")"; ctx.beginPath();
    for (i = 0; i < f.p.length; i++) { p = f.p[i]; ctx.moveTo(p[0] + 0.9, p[1]); ctx.arc(p[0], p[1], 0.9, 0, 6.283); }
    ctx.fill();
  }
  ctx.restore(); return true;
}
function drawTree(ctx, x, base, h, t) {
  // soft warm glow on the ground round the tree
  var gg = ctx.createRadialGradient(x, base - h * 0.3, h * 0.05, x, base - h * 0.3, h * 0.75);
  gg.addColorStop(0, "rgba(255,200,120,0.16)"); gg.addColorStop(1, "rgba(255,190,100,0)");
  ctx.fillStyle = gg; ctx.fillRect(x - h * 0.8, base - h * 1.1, h * 1.6, h * 1.2);
  // pot and trunk
  ctx.fillStyle = "#5A3520"; ctx.fillRect(x - h * 0.035, base - h * 0.14, h * 0.07, h * 0.08);
  ctx.fillStyle = "#B3261E"; ctx.beginPath(); ctx.moveTo(x - h * 0.09, base - h * 0.08); ctx.lineTo(x + h * 0.09, base - h * 0.08); ctx.lineTo(x + h * 0.07, base); ctx.lineTo(x - h * 0.07, base); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#D8433A"; ctx.fillRect(x - h * 0.095, base - h * 0.095, h * 0.19, h * 0.03);
  // four layers of boughs, each with a scalloped, drooping edge; darker underneath, lit from the left
  var tiers = [[0.13, 0.62, 0.34], [0.33, 0.5, 0.3], [0.51, 0.38, 0.27], [0.67, 0.25, 0.27]];
  for (var i = 0; i < tiers.length; i++) {
    var y0 = base - h * tiers[i][0], w = h * tiers[i][1], top = y0 - h * tiers[i][2] - h * 0.06, n = 5 - Math.min(i, 2);
    var g = ctx.createLinearGradient(x - w / 2, top, x + w / 2, y0);
    g.addColorStop(0, "#3FA35A"); g.addColorStop(0.55, "#23733D"); g.addColorStop(1, "#164F2A");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x + w / 2, y0 - h * 0.01);
    for (var k = n; k > 0; k--) { var xa = x - w / 2 + w * k / n, xb = x - w / 2 + w * (k - 1) / n; ctx.quadraticCurveTo((xa + xb) / 2, y0 + h * 0.035, xb, y0 - h * 0.01); }
    ctx.closePath(); ctx.fill();
    // a darker band under the next layer up for depth
    ctx.fillStyle = "rgba(8,30,16,0.35)"; ctx.beginPath(); ctx.moveTo(x - w * 0.36, y0 - h * 0.1); ctx.quadraticCurveTo(x, y0 - h * 0.05, x + w * 0.36, y0 - h * 0.1); ctx.lineTo(x + w * 0.3, y0 - h * 0.13); ctx.quadraticCurveTo(x, y0 - h * 0.085, x - w * 0.3, y0 - h * 0.13); ctx.fill();
  }
  // gold garland swagged across the tree
  ctx.strokeStyle = "rgba(255,206,84,0.85)"; ctx.lineWidth = Math.max(1, h * 0.011); ctx.lineCap = "round";
  var sw = [[0.22, 0.27], [0.4, 0.21], [0.57, 0.14]];
  for (var s = 0; s < sw.length; s++) { var yy = base - h * sw[s][0], hw = h * sw[s][1]; ctx.beginPath(); ctx.moveTo(x - hw, yy - h * 0.06); ctx.quadraticCurveTo(x, yy + h * 0.03, x + hw, yy - h * 0.09); ctx.stroke(); }
  // baubles: solid with a little shine
  var bcol = ["#E53935", "#FFC107", "#1E88E5", "#8E24AA"], br = Math.max(1.8, h * 0.026);
  var bpos = [[-0.2, 0.15], [0.05, 0.14], [0.21, 0.13], [-0.09, 0.3], [0.13, 0.31], [-0.14, 0.46], [0.08, 0.47], [-0.04, 0.62], [0.09, 0.66], [-0.03, 0.8]];
  for (var b = 0; b < bpos.length; b++) {
    var bx = x + bpos[b][0] * h, by = base - bpos[b][1] * h;
    ctx.fillStyle = bcol[b % bcol.length]; ctx.beginPath(); ctx.arc(bx, by, br, 0, 6.283); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.arc(bx - br * 0.35, by - br * 0.35, br * 0.32, 0, 6.283); ctx.fill();
  }
  // small warm lights strung along each garland
  var lr = Math.max(1.1, h * 0.011), j = 0;
  for (var s2 = 0; s2 < sw.length; s2++) {
    var ly = base - h * sw[s2][0], lw = h * sw[s2][1], cnt = 7 - s2 * 2;
    for (var q = 0; q < cnt; q++, j++) {
      var u = (q + 0.5) / cnt, ax = x - lw, ay = ly - h * 0.06, cx = x, cy = ly + h * 0.03, bx2 = x + lw, by2 = ly - h * 0.09;
      var fx = (1 - u) * (1 - u) * ax + 2 * u * (1 - u) * cx + u * u * bx2, fy = (1 - u) * (1 - u) * ay + 2 * u * (1 - u) * cy + u * u * by2 - lr * 1.2;
      var on = 0.3 + 0.7 * Math.abs(Math.sin(t * 2.2 + j * 1.7));
      ctx.globalAlpha = on * 0.35; ctx.fillStyle = "#FFE7A0"; ctx.beginPath(); ctx.arc(fx, fy, lr * 2.6, 0, 6.283); ctx.fill();
      ctx.globalAlpha = 0.45 + 0.55 * on; ctx.fillStyle = j % 2 ? "#FFF6D0" : "#FFD86B"; ctx.beginPath(); ctx.arc(fx, fy, lr, 0, 6.283); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // star with a halo
  var sy = base - h * 0.98, glow = 0.75 + 0.25 * Math.sin(t * 3), sr = Math.max(7, h * 0.075);
  var sg = ctx.createRadialGradient(x, sy, 1, x, sy, sr * 3.2);
  sg.addColorStop(0, "rgba(255,240,170," + (0.75 * glow).toFixed(2) + ")"); sg.addColorStop(1, "rgba(255,220,120,0)");
  ctx.fillStyle = sg; ctx.fillRect(x - sr * 3.2, sy - sr * 3.2, sr * 6.4, sr * 6.4);
  ctx.fillStyle = "#FFE45C"; ctx.beginPath();
  for (var k = 0; k < 10; k++) { var r = k % 2 ? sr * 0.43 : sr, a = -Math.PI / 2 + k * Math.PI / 5; ctx.lineTo(x + Math.cos(a) * r, sy + Math.sin(a) * r); }
  ctx.fill();
}
function drawPresent(ctx, x, base, w, h, col, rib) {
  var pg = ctx.createLinearGradient(x, base - h, x + w, base);
  pg.addColorStop(0, "rgba(255,255,255,0.28)"); pg.addColorStop(0.5, "rgba(255,255,255,0)"); pg.addColorStop(1, "rgba(0,0,0,0.18)");
  ctx.fillStyle = col; ctx.fillRect(x, base - h, w, h); ctx.fillStyle = pg; ctx.fillRect(x, base - h, w, h);
  var rw = Math.max(3, w * 0.16);
  ctx.fillStyle = rib; ctx.fillRect(x + w / 2 - rw / 2, base - h, rw, h); ctx.fillRect(x, base - h * 0.55 - rw / 2, w, rw);
  var b = Math.max(4, w * 0.22);
  ctx.beginPath(); ctx.ellipse(x + w / 2 - b, base - h - b * 0.5, b, b * 0.6, -0.5, 0, 6.283); ctx.ellipse(x + w / 2 + b, base - h - b * 0.5, b, b * 0.6, 0.5, 0, 6.283); ctx.fill();
}
function drawPumpkin(ctx, x, base, r, t, seed) {
  ctx.fillStyle = "#FF7A00";
  ctx.beginPath(); ctx.ellipse(x - r * 0.45, base - r * 0.85, r * 0.6, r * 0.85, 0, 0, 6.283); ctx.ellipse(x + r * 0.45, base - r * 0.85, r * 0.6, r * 0.85, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = "#FF9A1F"; ctx.beginPath(); ctx.ellipse(x, base - r * 0.85, r * 0.7, r * 0.9, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = "#3E6B2A"; ctx.fillRect(x - 1.5, base - r * 1.9, 3, r * 0.3);
  var fl = 0.6 + 0.4 * Math.abs(Math.sin(t * 7 + seed) * Math.sin(t * 3.1 + seed));
  ctx.fillStyle = "rgba(255,230,120," + fl.toFixed(2) + ")";
  ctx.beginPath(); ctx.moveTo(x - r * 0.45, base - r); ctx.lineTo(x - r * 0.2, base - r * 1.25); ctx.lineTo(x - r * 0.08, base - r); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + r * 0.45, base - r); ctx.lineTo(x + r * 0.2, base - r * 1.25); ctx.lineTo(x + r * 0.08, base - r); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - r * 0.45, base - r * 0.55); ctx.quadraticCurveTo(x, base - r * 0.15, x + r * 0.45, base - r * 0.55); ctx.lineTo(x + r * 0.2, base - r * 0.45); ctx.lineTo(x, base - r * 0.55); ctx.lineTo(x - r * 0.2, base - r * 0.45); ctx.fill();
  var gl = ctx.createRadialGradient(x, base - r * 0.8, 2, x, base - r * 0.8, r * 2.4);
  gl.addColorStop(0, "rgba(255,150,40," + (0.5 * fl).toFixed(3) + ")"); gl.addColorStop(1, "rgba(255,150,40,0)");
  ctx.fillStyle = gl; ctx.fillRect(x - r * 2.4, base - r * 3.2, r * 4.8, r * 4.8);
}
function drawBat(ctx, x, y, s, t) {
  var f = Math.sin(t * 14) * 0.9;
  ctx.fillStyle = "rgba(18,12,24,0.92)"; ctx.beginPath();
  ctx.moveTo(x, y); ctx.quadraticCurveTo(x - s * 0.6, y - s * (0.3 + f * 0.5), x - s * 1.4, y - s * f * 0.6);
  ctx.quadraticCurveTo(x - s * 0.9, y + s * 0.1, x - s * 0.6, y + s * 0.25); ctx.quadraticCurveTo(x - s * 0.3, y + s * 0.05, x, y + s * 0.3);
  ctx.quadraticCurveTo(x + s * 0.3, y + s * 0.05, x + s * 0.6, y + s * 0.25); ctx.quadraticCurveTo(x + s * 0.9, y + s * 0.1, x + s * 1.4, y - s * f * 0.6);
  ctx.quadraticCurveTo(x + s * 0.6, y - s * (0.3 + f * 0.5), x, y); ctx.fill();
}
function drawWitch(ctx, x, y, d, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2) * 3); ctx.scale(d, 1);
  ctx.fillStyle = "rgba(16,10,22,0.95)"; ctx.strokeStyle = "rgba(16,10,22,0.95)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-26, 4); ctx.lineTo(18, -2); ctx.stroke();                         // broom handle
  ctx.beginPath(); ctx.moveTo(-26, 4); ctx.lineTo(-38, -2); ctx.lineTo(-40, 10); ctx.closePath(); ctx.fill();   // bristles
  ctx.beginPath(); ctx.moveTo(-6, 2); ctx.lineTo(4, 1); ctx.lineTo(2, -14); ctx.lineTo(-8, -12); ctx.closePath(); ctx.fill();   // body and cloak
  ctx.beginPath(); ctx.moveTo(-14, -2); ctx.quadraticCurveTo(-18, -8, -10, -12); ctx.lineTo(-6, -2); ctx.fill();   // cape
  ctx.beginPath(); ctx.arc(-1, -17, 3.6, 0, 6.283); ctx.fill();                                    // head
  ctx.beginPath(); ctx.moveTo(-8, -18); ctx.lineTo(6, -19); ctx.lineTo(-4, -32); ctx.closePath(); ctx.fill();   // hat
  ctx.restore();
}
function drawBunny(ctx, x, base, s, hop, dir) {
  ctx.save(); ctx.translate(x, base - hop); ctx.scale(dir, 1);
  ctx.fillStyle = "rgba(245,240,235,0.97)";
  ctx.beginPath(); ctx.ellipse(0, -s * 0.5, s * 0.75, s * 0.5, 0, 0, 6.283); ctx.fill();          // body
  ctx.beginPath(); ctx.arc(s * 0.6, -s * 0.95, s * 0.35, 0, 6.283); ctx.fill();                    // head
  ctx.beginPath(); ctx.ellipse(s * 0.5, -s * 1.55, s * 0.1, s * 0.38, -0.2, 0, 6.283); ctx.ellipse(s * 0.72, -s * 1.5, s * 0.1, s * 0.38, 0.25, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(-s * 0.75, -s * 0.55, s * 0.18, 0, 6.283); ctx.fill();                  // tail
  ctx.fillStyle = "rgba(240,160,180,0.9)"; ctx.beginPath(); ctx.ellipse(s * 0.5, -s * 1.5, s * 0.04, s * 0.25, -0.2, 0, 6.283); ctx.fill();
  ctx.fillStyle = "#333"; ctx.beginPath(); ctx.arc(s * 0.7, -s * 1.0, s * 0.05, 0, 6.283); ctx.fill();
  ctx.restore();
}
function drawEgg(ctx, x, base, s, c1, c2) {
  ctx.save(); ctx.beginPath(); ctx.ellipse(x, base - s, s * 0.75, s, 0, 0, 6.283); ctx.fillStyle = c1; ctx.fill(); ctx.clip();
  ctx.strokeStyle = c2; ctx.lineWidth = s * 0.22;
  ctx.beginPath(); for (var i = -3; i <= 3; i++) ctx.lineTo(x + i * s * 0.3, base - s + (i % 2 ? -s * 0.2 : s * 0.2)); ctx.stroke();
  ctx.restore();
}
function drawBalloon(ctx, x, y, r, col) {
  ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x, y + r * 1.2);
  ctx.quadraticCurveTo(x - 4, y + r * 2, x, y + r * 3); ctx.stroke();
  ctx.fillStyle = rgba(col, 1); ctx.beginPath(); ctx.ellipse(x, y, r * 0.85, r * 1.1, 0, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.moveTo(x - 2.5, y + r * 1.2); ctx.lineTo(x + 2.5, y + r * 1.2); ctx.lineTo(x, y + r * 1.05); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.4, r * 0.18, r * 0.3, -0.4, 0, 6.283); ctx.fill();
}
function drawBunting(ctx, x0, x1, y, sag, cols, t) {
  ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 1; ctx.beginPath();
  ctx.moveTo(x0, y); ctx.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y); ctx.stroke();
  var n = Math.max(6, Math.round((x1 - x0) / 26));
  for (var i = 0; i < n; i++) {
    var u = (i + 0.5) / n, px = x0 + (x1 - x0) * u, py = y + sag * 4 * u * (1 - u), sw = Math.sin(t * 2 + i) * 1.5;
    ctx.fillStyle = cols[i % cols.length];
    ctx.beginPath(); ctx.moveTo(px - 8, py); ctx.lineTo(px + 8, py); ctx.lineTo(px + sw, py + 16); ctx.closePath(); ctx.fill();
  }
}
function drawBonfire(ctx, x, base, s, t) {
  var gl = ctx.createRadialGradient(x, base - s * 0.5, 4, x, base - s * 0.5, s * 2.6);
  gl.addColorStop(0, "rgba(255,150,40,0.7)"); gl.addColorStop(1, "rgba(255,120,30,0)");
  ctx.fillStyle = gl; ctx.fillRect(x - s * 2.6, base - s * 3.1, s * 5.2, s * 5.2);
  ctx.strokeStyle = "rgba(70,45,30,0.95)"; ctx.lineWidth = 4; ctx.beginPath();
  ctx.moveTo(x - s * 0.9, base); ctx.lineTo(x + s * 0.5, base - s * 0.6); ctx.moveTo(x + s * 0.9, base); ctx.lineTo(x - s * 0.5, base - s * 0.6); ctx.stroke();
  var layers = [["rgba(255,80,30,0.9)", 1], ["rgba(255,160,40,0.9)", 0.72], ["rgba(255,230,120,0.95)", 0.42]];
  for (var l = 0; l < 3; l++) {
    var k = layers[l][1], w = s * 0.85 * k; ctx.fillStyle = layers[l][0]; ctx.beginPath(); ctx.moveTo(x - w, base - 2);
    for (var i = 0; i <= 6; i++) {
      var u = i / 6, px = x - w + 2 * w * u, tip = (i % 2 ? 1.6 : 0.9) * s * k * (0.85 + 0.25 * Math.sin(t * 9 + i * 2.3 + l));
      ctx.lineTo(px, base - 2 - tip * Math.sin(Math.PI * u) - 2);
    }
    ctx.lineTo(x + w, base - 2); ctx.closePath(); ctx.fill();
  }
}
function drawFestiveSky(ctx, c, dt) {
  var o = festiveNow();
  if (!o) { festive.fx = []; return; }
  festive.t += dt;
  var t = festive.t, W = SKY_W, H = SKY_H, base = HORIZON + 6, big = skyHiOn, gx = W * (big ? 0.86 : 0.8), s = big ? 1.7 : 1.4;
  if (sky.vl) { gx = sky.vl.gx; base = sky.vl.base; s = Math.min(s, 1.4); }
  festive.next -= dt;
  if (o.id === "christmas") {
    if (festive.next <= 0 && !VL.layout()) { festive.next = 0.18; festive.fx.push({ k: "flake", x: Math.random() * W, y: -4, vy: fRand(16, 30), p: Math.random() * 6, r: fRand(0.8, 2), t: 0 }); }
  } else if (o.id === "halloween") {
    if (festive.next <= 0) {
      festive.next = fRand(6, 12);
      var d = Math.random() < 0.5 ? 1 : -1;
      if (Math.random() < 0.45) festive.fx.push({ k: "witch", x: d > 0 ? -50 : W + 50, y: fRand(40, HORIZON * 0.55), vx: d * fRand(45, 65), t: 0 });
      for (var b = 0; b < 3; b++) festive.fx.push({ k: "bat", x: d > 0 ? -20 - b * 26 : W + 20 + b * 26, y: fRand(30, HORIZON * 0.7), vx: d * fRand(50, 80), p: Math.random() * 6, t: 0 });
    }
  } else if (o.id === "bonfire" || o.id === "newyear") {
    if (festive.next <= 0) {
      festive.next = o.id === "newyear" ? fRand(0.4, 1) : fRand(1, 2.2);
      // over the valley they go up from behind the hills, mostly in the open sky right of the calendar
      var vly = sky.vl && VL.layout(), side = (vly === 1 || vly === 3) && Math.random() < 0.7;
      festive.fx.push({ k: "rocket", x: side ? fRand(W * 0.68, W * 0.95) : fRand(W * 0.08, W * 0.95), y: vly ? HORIZON * 0.76 : base, vy: vly ? -fRand(95, 135) : -fRand(150, 210), top: vly ? fRand(HORIZON * 0.2, HORIZON * 0.46) : fRand(30, HORIZON * 0.5), t: 0 });
    }
    if (o.id === "bonfire" && Math.random() < dt * 8) festive.fx.push({ k: "ember", x: gx + fRand(-10, 10), y: base - 20, vx: fRand(-8, 8), vy: -fRand(25, 45), t: 0, life: fRand(1, 2) });
  } else if (o.id === "valentine" || o.id === "thanksgiving") {
    if (festive.next <= 0) {
      festive.next = o.id === "valentine" ? fRand(0.5, 1.1) : fRand(0.35, 0.8);
      if (o.id === "valentine") festive.fx.push({ k: "heart", x: Math.random() * W, y: HORIZON + 8, vy: -fRand(12, 24), p: Math.random() * 6, r: fRand(3, 7) * s, col: ["#FF8FB1", "#FF5C8A", "#FFC2D4", "#F23A5E"][Math.floor(Math.random() * 4)], t: 0 });
      else festive.fx.push({ k: "leaf", x: Math.random() * W * 1.1, y: -6, vy: fRand(14, 26), p: Math.random() * 6, r: fRand(2.4, 4.6) * s, col: ["#E0701E", "#F0B038", "#C0401E", "#F4D060"][Math.floor(Math.random() * 4)], t: 0 });
    }
  } else if (o.id === "birthday") {
    drawBunting(ctx, 0, W, 4, 10, ["#FF5252", "#FFD54F", "#4FC3F7", "#B388FF", "#69F0AE"], t);
    if (festive.next <= 0) { festive.next = fRand(1.2, 2.5); festive.fx.push({ k: "balloon", x: fRand(W * 0.45, W * 0.98), y: H + 30, vy: -fRand(18, 30), p: Math.random() * 6, r: fRand(8, 12) * s, col: FW_COLS[Math.floor(Math.random() * FW_COLS.length)], t: 0 }); }
  }
  // moving things. A burst is kept aside until the list is rebuilt, or it would be lost with the old list
  var born = [];
  festive.fx = festive.fx.filter(function (f) {
    f.t += dt;
    if (f.k === "flake") {
      f.y += f.vy * dt; f.x += Math.sin(t + f.p) * 8 * dt;
      ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      return f.y < H;
    } else if (f.k === "heart") {
      f.y += f.vy * dt; var hx = f.x + Math.sin(f.t + f.p) * 7, hr = f.r;
      ctx.globalAlpha = Math.max(0, Math.min(0.85, f.t, f.y / 40)); ctx.fillStyle = f.col; ctx.beginPath(); ctx.moveTo(hx, f.y + hr * 0.9);
      ctx.bezierCurveTo(hx - hr * 1.5, f.y - hr * 0.1, hx - hr * 0.8, f.y - hr * 1.1, hx, f.y - hr * 0.35); ctx.bezierCurveTo(hx + hr * 0.8, f.y - hr * 1.1, hx + hr * 1.5, f.y - hr * 0.1, hx, f.y + hr * 0.9);
      ctx.fill(); ctx.globalAlpha = 1;
      return f.y > 2;
    } else if (f.k === "leaf") {
      f.y += f.vy * dt; f.x += (Math.sin(f.t * 1.3 + f.p) * 15 - 5) * dt;
      ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(f.t * 2 + f.p))); ctx.rotate(f.t + f.p); ctx.fillStyle = f.col; ctx.beginPath(); ctx.moveTo(0, -f.r); ctx.quadraticCurveTo(f.r * 0.9, 0, 0, f.r); ctx.quadraticCurveTo(-f.r * 0.9, 0, 0, -f.r); ctx.fill(); ctx.restore();
      return f.y < H;
    } else if (f.k === "bat") {
      f.x += f.vx * dt; f.y += Math.sin(f.t * 3 + f.p) * 20 * dt; drawBat(ctx, f.x, f.y, 6 * s, f.t + f.p);
      return f.x > -80 && f.x < W + 80;
    } else if (f.k === "witch") {
      f.x += f.vx * dt; drawWitch(ctx, f.x, f.y, f.vx > 0 ? 1 : -1, f.t);
      return f.x > -80 && f.x < W + 80;
    } else if (f.k === "rocket") {
      f.y += f.vy * dt;
      ctx.strokeStyle = "rgba(255,220,160,0.8)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x, f.y + 10); ctx.stroke();
      if (f.y <= f.top) { born.push(festiveFirework(f.x, f.y, Math.random() < 0.4)); return false; }
      return true;
    } else if (f.k === "shell") {
      return drawShell(ctx, f, dt, c.light > 0.45);
    } else if (f.k === "ember") {
      f.x += f.vx * dt; f.y += f.vy * dt; var ea = Math.max(0, 1 - f.t / f.life);
      ctx.fillStyle = "rgba(255,190,80," + ea.toFixed(3) + ")"; ctx.fillRect(f.x, f.y, 1.6, 1.6);
      return f.t < f.life;
    } else if (f.k === "balloon") {
      f.y += f.vy * dt; drawBalloon(ctx, f.x + Math.sin(f.t + f.p) * 6, f.y, f.r, f.col);
      return f.y > -60;
    }
    return false;
  });
  if (born.length) festive.fx = festive.fx.concat(born);
  if (festive.fx.length > 400) festive.fx.splice(0, festive.fx.length - 400);
}

/* Painted decorations (tree, presents, pumpkins, eggs, bonfire). Each is painted once, kept as a picture and reused. */
var festArt = (function () {
let seed = 7, X = null; const rn = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rn(), TAU = Math.PI * 2, cl = v => Math.max(0, Math.min(1, v));
function mk(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function lin(g, x0, y0, x1, y1, ...st) { const d = g.createLinearGradient(x0, y0, x1, y1); st.forEach((c, i) => d.addColorStop(i / (st.length - 1), c)); return d; }
function rect(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function poly(g, pts, c) { g.fillStyle = c; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fill(); }
function disc(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function oval(g, x, y, a, b, c, t) { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, t || 0, 0, TAU); g.fill(); }
function rrect(g, x, y, w, h, r, c) { g.fillStyle = c; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill(); }
function trunk(g, x, top, foot, w) {                      // bark, lit from one side, spreading a little into the snow
  g.fillStyle = lin(g, x - w / 2, 0, x + w / 2, 0, '#8a5c3a', '#5f3b24', '#2e1a11'); g.beginPath(); g.moveTo(x - w * 0.42, top); g.lineTo(x + w * 0.42, top); g.lineTo(x + w * 0.5, foot - w * 0.35); g.quadraticCurveTo(x + w * 0.56, foot, x + w * 0.85, foot + 1); g.lineTo(x - w * 0.85, foot + 1); g.quadraticCurveTo(x - w * 0.56, foot, x - w * 0.5, foot - w * 0.35); g.fill();
  g.strokeStyle = 'rgba(28,14,8,.55)'; g.lineWidth = Math.max(0.6, w * 0.06); for (const k of [-0.22, 0.04, 0.26]) { g.beginPath(); g.moveTo(x + k * w, top); g.quadraticCurveTo(x + k * w * 1.4, (top + foot) / 2, x + k * w * 1.1, foot - 1); g.stroke(); } g.lineWidth = 1;
}
function ln(g, c, w, ...p) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.stroke(); }
function ball(g, x, y, r, a, b, c) { const d = g.createRadialGradient(x + r * 0.38, y - r * 0.42, r * 0.1, x, y, r * 1.05); d.addColorStop(0, a); d.addColorStop(0.55, b); d.addColorStop(1, c); g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
function parcel(g, x, y, w, h, c, d, rb) {                 // a wrapped present with a bow; x = left, y = foot
  oval(g, x + w / 2 - 3, y, w * 0.66, 3, 'rgba(24,30,74,.34)'); rrect(g, x, y - h, w, h, 1.2, c); rect(g, x + w * 0.8, y - h + 0.6, w * 0.2, h - 1.2, d); rect(g, x + 0.6, y - h + 0.4, w - 1.2, 1.3, 'rgba(255,255,255,.4)');
  rect(g, x + w * 0.42, y - h, w * 0.15, h, rb); rect(g, x, y - h * 0.6, w, h * 0.13, rb); rect(g, x + w * 0.52, y - h, w * 0.05, h, 'rgba(0,0,0,.2)'); rect(g, x, y - h * 0.5, w, h * 0.035, 'rgba(0,0,0,.2)');
  const b = Math.min(w, h) * 0.2, cx = x + w * 0.495, cy = y - h; for (const k of [-1, 1]) { oval(g, cx + k * b, cy - b * 0.62, b * 1.02, b * 0.6, rb, -k * 0.45); oval(g, cx + k * b, cy - b * 0.58, b * 0.5, b * 0.24, 'rgba(0,0,0,.28)', -k * 0.45); } disc(g, cx, cy - b * 0.35, b * 0.42, rb); oval(g, cx - b * 0.1, cy - b * 0.5, b * 0.16, b * 0.12, 'rgba(255,255,255,.55)');
}
function bushyTree(g, x, y, h, pot) {
  const w = h * 0.86, L = [], half = u => w / 2 * Math.pow(1 - u, 0.92) * (0.93 + 0.07 * Math.cos(u * 42)), Y = u => y - h * 0.115 - u * h * 0.865;
  if (!pot) oval(g, x - 10, y + 3, w * 0.6, h * 0.045, 'rgba(24,30,74,.42)'); trunk(g, x, y - h * 0.2, pot ? y - 21 : y + 4, h * 0.075);
  poly(g, [[x, y - h * 0.98], [x + w * 0.4, y - h * 0.13], [x - w * 0.4, y - h * 0.13]], '#0a2a22');
  const sprig = (sx, sy, an, l, c, d) => { for (let i = -3; i <= 3; i++) { const a = an + i * 0.2, q = l * (1 - Math.abs(i) * 0.13); g.strokeStyle = i > 1 ? d : c; g.lineWidth = 1.3; g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + Math.cos(a) * q * 0.6, sy + Math.sin(a) * q * 0.45, sx + Math.cos(a) * q, sy + Math.sin(a) * q); g.stroke(); } };
  g.lineCap = 'round'; const rows = 40;
  for (let r = 0; r < rows; r++) { const u = r / rows, n = Math.max(3, Math.round(half(u) / 3.1)), tier = (u * 9.5) % 1;
    for (let i = 0; i <= n; i++) { const a = i / n * 2 - 1 + rr(-0.05, 0.05), hw = half(u) * (1.02 - tier * 0.16), px = x + a * hw * 0.9, py = Y(u) + rr(-3, 3) + (1 - a * a) * 4, an = Math.PI / 2 - a * 1.05 + rr(-0.2, 0.2), lit = cl(0.5 - a * 0.36 + rr(-0.2, 0.2) - tier * 0.22 + u * 0.12);
      const c = `rgb(${18 + lit * 52 | 0},${62 + lit * 92 | 0},${46 + lit * 46 | 0})`, d = `rgb(${8 + lit * 22 | 0},${36 + lit * 46 | 0},${32 + lit * 28 | 0})`; sprig(px, py, an, (8.5 - u * 3.6) * h / 200, c, d); } }
  sprig(x, y - h * 0.94, -Math.PI / 2, 9, '#3f9a62', '#2a7a4c');
  /* gold tinsel in swags */
  for (let k = 0; k < 6; k++) { const u = 0.08 + k * 0.148, hw = half(u) * 0.95, p = []; for (let i = 0; i <= 26; i++) { const a = i / 26 * 2 - 1; p.push([x + a * hw, Y(u) - (a + 1) * -h * 0.022 - h * 0.022 + (1 - a * a) * h * 0.045]); } ln(g, 'rgba(60,34,6,.5)', 2.6, ...p.map(q => [q[0], q[1] + 1.2])); ln(g, '#c98f2b', 1.8, ...p); g.setLineDash([1.6, 2.4]); ln(g, '#ffe9a6', 1.3, ...p.map(q => [q[0], q[1] - 0.4])); g.setLineDash([]); }
  /* baubles */
  const BC = [['#ff8d92', '#c4202f', '#5c0914'], ['#ffe7a0', '#cf942a', '#6a420c'], ['#a9c9ff', '#2f62c4', '#0d2360'], ['#dcb4ff', '#7d3fb8', '#321154'], ['#ffffff', '#b9c0d2', '#5c6580']], done = [];
  for (let i = 0; i < 400 && done.length < 48; i++) { const u = rr(0.03, 0.88), a = rr(-0.86, 0.86), bx = x + a * half(u), by = Y(u), r = rr(2.7, 4.7) * h / 200; if (done.some(q => Math.hypot(q[0] - bx, q[1] - by) < 13 * h / 200)) continue; done.push([bx, by]); const c = BC[done.length % 5]; disc(g, bx + 0.6, by + 1, r, 'rgba(0,14,12,.45)'); ball(g, bx, by, r, c[0], c[1], c[2]); rect(g, bx - 0.8, by - r - 1.2, 1.6, 1.6, '#d8b05c'); oval(g, bx + r * 0.36, by - r * 0.44, r * 0.24, r * 0.15, 'rgba(255,255,255,.85)', 0.6); }
  const LC = ['255,70,88', '255,214,70', '90,176,255', '255,130,220', '160,255,130', '255,246,220']; for (let i = 0; i < 112; i++) { const u = Math.pow(rr(0, 0.93), 1.15), a = rr(-0.92, 0.92); L.push({ x: x + a * half(u), y: Y(u) + rr(-3, 3), c: LC[i % 6], p: rn() * 6.3, s: rr(1.2, 3), f: rr(0.5, 2), q: rn() * 6.3 }); }
  return { L, x, y, h, star: [x, y - h * 1.03] };
}
const crown = (g, x, y, rx, ry, cols, n) => { for (let k = 0; k < cols.length; k++) for (let i = 0; i < (n || 16); i++) { const a = rn() * TAU, d = Math.sqrt(rn()) * (1 - k * 0.16), s = rr(0.26, 0.4) * rx * (1 - k * 0.12); disc(g, x + Math.cos(a) * d * rx * 0.8 - k * rx * 0.10, y + Math.sin(a) * d * ry * 0.8 - k * ry * 0.13, s, cols[k]); } };
const stem = (g, x, y, h, w, c, c2) => { poly(g, [[x - w, y], [x - w * 0.55, y - h * 0.4], [x - w * 0.5, y - h], [x + w * 0.5, y - h], [x + w * 0.55, y - h * 0.4], [x + w, y]], c); poly(g, [[x + w * 0.1, y], [x + w * 0.1, y - h], [x + w * 0.5, y - h], [x + w * 0.55, y - h * 0.4], [x + w, y]], c2); };
/* ---------- flame: hot gas rising through rolling turbulence. Tongues climb, lean, pinch off and fade, instead of just flickering ---------- */
const FNOISE = (() => { const S = 256, o = new Float32Array(S * S); let sd = 4711; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, sm = u => u * u * (3 - 2 * u);
  for (const [n, a] of [[16, 0.68], [32, 0.32]]) { const L = []; for (let i = 0; i < n * n; i++) L.push(R()); const q = S / n; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const X = Math.floor(x / q), Y = Math.floor(y / q), u = sm(x / q - X), v = sm(y / q - Y), X1 = (X + 1) % n, Y1 = (Y + 1) % n; o[y * S + x] += a * ((L[Y * n + X] * (1 - u) + L[Y * n + X1] * u) * (1 - v) + (L[Y1 * n + X] * (1 - u) + L[Y1 * n + X1] * u) * v); } }
  let lo = 1, hi = 0; for (const v of o) { if (v < lo) lo = v; if (v > hi) hi = v; } for (let i = 0; i < o.length; i++) o[i] = (o[i] - lo) / (hi - lo); return o; })();
const fnz = (a, b) => FNOISE[((b * 16 | 0) & 255) << 8 | ((a * 16 | 0) & 255)];
/* heat 0..1 over a w by h patch, row 0 at the top; s is the size of the fire's features in pixels */
function flameField(out, w, h, t, s, lean) {
  const k = 1 / s, half = w / 2, top = new Float32Array(w);
  for (let x = 0; x < w; x++) { const u = Math.abs((x + 0.5) / half - 1), e = Math.max(0, 1 - Math.pow(u, 2.3)); top[x] = e * (0.32 + 0.36 * fnz(x * k * 0.75, t * 0.62) + 0.30 * fnz(x * k * 1.7 + 5, t * 1.05 + 3)); }
  for (let y = 0; y < h; y++) { const up = (h - y - 0.5) / h, Y = y * k, low = Math.max(0, 1 - up * h / (s * 0.5)), hi = Math.max(0, up - 0.74) / 0.26; for (let x = 0; x < w; x++) {
    const wx = (fnz(x * k * 0.55 + 3, Y * 0.62 + t * 1.25) - 0.5) * up * s * 2.1 + (lean || 0) * up * s, sx = Math.max(0, Math.min(w - 1, x + wx)), tp = top[sx | 0]; if (tp < 0.02) { out[y * w + x] = 0; continue; }
    const r = up / tp; if (r > 1.7) { out[y * w + x] = 0; continue; }
    const n = 0.62 * fnz(sx * k * 1.25, Y * 0.68 + t * 2.1) + 0.38 * fnz(sx * k * 2.6 + 7, Y * 1.35 + t * 3.4), v = 1.02 - r * 0.86 + (n - 0.5) * (0.5 + r * 1.55); q = (x + 0.5) / half - 1, z = v - low * low * (0.3 + 2.2 * q * q) - hi * hi * 1.1; out[y * w + x] = z < 0 ? 0 : z > 1 ? 1 : z; } }
}

const FRAMP = (() => { const S = [[0, 90, 10, 6, 0], [0.12, 130, 18, 8, 0], [0.24, 196, 38, 10, 150], [0.38, 236, 78, 14, 215], [0.54, 255, 130, 28, 240], [0.7, 255, 184, 58, 250], [0.85, 255, 226, 120, 255], [1, 255, 248, 214, 255]], o = new Uint8ClampedArray(1024); for (let i = 0; i < 256; i++) { const u = i / 255; let k = 0; while (k < S.length - 2 && u > S[k + 1][0]) k++; const f = Math.min(1, (u - S[k][0]) / (S[k + 1][0] - S[k][0])); for (let c = 0; c < 4; c++) o[i * 4 + c] = S[k][c + 1] + (S[k + 1][c + 1] - S[k][c + 1]) * f; } return o; })();

const kept = {}, dots = {}; let pxK = 1;
/* a picture w by h with its foot at ax, ay; painted the first time it is needed at each size */
function pic(key, w, h, ax, ay, paint) { const id = key + '@' + pxK; let p = kept[id]; if (!p) { const c = mk(w * pxK, h * pxK), g = c.getContext('2d'); g.scale(pxK, pxK); g.translate(ax, ay); seed = 7; p = kept[id] = { c, info: paint(g) }; } X.drawImage(p.c, -ax, -ay, w, h); return p.info; }
function dot(x, y, r, col, a) { let d = dots[col]; if (!d) { d = dots[col] = mk(48, 48); const q = d.getContext('2d'), e = q.createRadialGradient(24, 24, 0, 24, 24, 24); e.addColorStop(0, `rgba(${col},1)`); e.addColorStop(0.35, `rgba(${col},.42)`); e.addColorStop(1, `rgba(${col},0)`); q.fillStyle = e; q.fillRect(0, 0, 48, 48); } X.globalAlpha = Math.max(0, Math.min(1, a)); X.drawImage(d, x - r, y - r, r * 2, r * 2); X.globalAlpha = 1; }
const face = ([x, y, r, k], f) => {
    const cut = c => { X.fillStyle = c; for (const s of [-1, 1]) { X.beginPath(); if (k === 1) X.arc(x + s * r * 0.4, y - r * 0.2, r * 0.18, 0, TAU); else { X.moveTo(x + s * r * 0.4, y - r * 0.5); X.lineTo(x + s * r * 0.64, y - r * 0.06); X.lineTo(x + s * r * 0.16, y - r * (k ? 0.18 : 0.06)); X.closePath(); } X.fill(); } X.beginPath(); X.moveTo(x, y - r * 0.06); X.lineTo(x + r * 0.1, y + r * 0.12); X.lineTo(x - r * 0.1, y + r * 0.12); X.fill(); X.beginPath(); X.moveTo(x - r * 0.66, y + r * 0.2); for (let i = 1; i < 6; i++) { const u = i / 6; X.lineTo(x - r * 0.66 + u * r * 1.32, y + r * (0.22 + Math.sin(u * Math.PI) * 0.2 + (i % 2 ? 0.12 : -0.04))); } X.lineTo(x + r * 0.66, y + r * 0.2); X.quadraticCurveTo(x, y + r * 1.05, x - r * 0.66, y + r * 0.2); X.fill(); };
    X.save(); X.translate(0, -r * 0.05); cut('#7a2404'); X.restore(); cut(`rgb(255,${(214 + 34 * f) | 0},${(96 + 90 * f) | 0})`);
  };
const bunny = (x, y, s, f, c, c2, air) => { X.save(); X.translate(x, y); oval(X, 0, 0.5, 9 * s, 2 * s, 'rgba(20,70,20,.3)'); X.translate(0, -air * 13 * s); X.scale(f * s, s); X.rotate(-air * 0.25); disc(X, -9, -6, 2.700, '#fff'); oval(X, -2, -7, 8, 6.500, c); oval(X, -4 - air * 4, -2 + air, 5, 2.200, c2); oval(X, 5 + air * 3, -1.500, 3.200, 1.600, c2); disc(X, 6, -13, 4.800, c); oval(X, 4 - air * 2, -20.500, 1.700, 5, c, -0.12 - air * 0.8); oval(X, 7 - air * 2, -20.500, 1.700, 5, c, 0.12 - air * 0.8); oval(X, 4 - air * 2, -20, 0.800, 3.600, '#ffb0c0', -0.12 - air * 0.8); disc(X, 7.800, -14, 0.900, '#241820'); disc(X, 10.600, -12.200, 0.900, '#e8788c'); X.restore(); };
const EC = [['#ff9ab4', '#c83c68', '#fff2a0'], ['#8ac8ff', '#3270c0', '#ffffff'], ['#ffe066', '#d08a10', '#ff5c8a'], ['#c49aff', '#6a38b4', '#d0ff8c'], ['#98e880', '#3a9030', '#ffffff'], ['#ffb46a', '#d05c10', '#5c7cf0']];
const twig = (g, x, y, a, l, w, n) => { const x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l; ln(g, '#2c2036', w, [x, y], [x1, y1]); ln(g, 'rgba(150,122,172,.4)', w * 0.25, [x - w * 0.25, y], [x1 - w * 0.15, y1]); if (n) for (const s of [-1, 1]) twig(g, x1, y1, a + s * rr(0.28, 0.62), l * rr(0.62, 0.82), w * 0.62, n - 1); };
const stone = (f, x, y, s, a) => { oval(f, x + 5, y + 1, 15 * s, 3 * s, 'rgba(8,4,16,.45)'); f.save(); f.translate(x, y); f.rotate(a); f.scale(s, s); f.fillStyle = lin(f, -10, 0, 10, 0, '#a89cb8', '#8a7e9c', '#5e5472'); f.beginPath(); f.moveTo(-10, 0); f.lineTo(-10, -16); f.arc(0, -16, 10, Math.PI, 0); f.lineTo(10, 0); f.fill(); for (const q of [-15, -11, -7]) rect(f, -5, q, 10, 1.4, 'rgba(40,26,60,.5)'); f.restore(); };
const PUMPS = [[-46, 1, 13, 1], [-14, 3, 18, 0], [16, 4, 10, 2]], EGGS = [[-50, 2, 8, 0, 0], [-34, 5, 6.5, 1, 1], [14, 5, 7.5, 2, 2], [30, 2, 6, 3, 1], [46, 5, 8.5, 4, 0]], ff = {};
const set = {
  christmas(t) {
    dot(0, -40, 96, '255,196,110', 0.22);
    const T = pic('tree', 116, 124, 58, 116, g => { g.lineCap = g.lineJoin = 'round'; g.scale(0.52, 0.52); const T = bushyTree(g, 0, 0, 200); for (const q of [[-88, 4, 34, 30, '#b8242e', '#7c1420', '#f0c860'], [-50, 9, 26, 20, '#2f62c4', '#1a3a80', '#ffffff'], [26, 9, 30, 24, '#7d3fb8', '#4a2080', '#ffd86a'], [60, 4, 36, 34, '#238048', '#12502a', '#ffe08a'], [-18, 11, 22, 14, '#e0a030', '#a06c14', '#c4202f']]) parcel(g, ...q); return T; });
    X.save(); X.scale(0.52, 0.52); X.globalCompositeOperation = 'lighter'; for (let i = 0; i < T.L.length; i += 2) { const q = T.L[i], a = 0.45 + 0.55 * Math.sin(t * q.f * 1.6 + q.q); if (a > 0.05 && q.y > -168) dot(q.x, q.y, q.s * 3.6, q.c, a * 0.8); }
    const [x, y] = T.star, p = 0.8 + 0.2 * Math.sin(t * 2.2); X.globalCompositeOperation = 'source-over'; dot(x, y, 38, '255,226,140', 0.6 * p); X.fillStyle = lin(X, 0, y - 13, 0, y + 13, '#fff8d0', '#ffd24a', '#e89a1c'); X.beginPath(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 5.4 : 13, a = -Math.PI / 2 + k * Math.PI / 5; X.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } X.fill(); X.restore();
  },
  halloween(t, big) { big ? (X.translate(2, 0), X.scale(0.8, 0.8)) : X.translate(-24, 0);
    pic('spook', 170, 124, 84, 112, g => { const f = g; g.lineCap = 'round'; g.save(); g.scale(0.62, 0.62); seed = 41; twig(g, 72, 6, -1.72, 44, 15, 5); g.restore(); stone(g, 24, 0, 1.05, 0.07); stone(g, -66, 0, 0.85, -0.08); const pump = (x, y, r, k) => { oval(f, x + 3, y, r * 1.2, r * 0.24, 'rgba(8,4,16,.5)'); for (const [o, w, c] of [[-0.62, 0.42, '#b8480a'], [0.62, 0.42, '#a83e08'], [-0.34, 0.5, '#e06a10'], [0.34, 0.5, '#cc5a0c'], [0, 0.46, '#ff8a1e']]) oval(f, x + o * r, y - r * 0.78, r * w, r * 0.8, c); oval(f, x - r * 0.3, y - r * 1.2, r * 0.3, r * 0.2, 'rgba(255,220,150,.4)', -0.4); poly(f, [[x - r * 0.1, y - r * 1.5], [x + r * 0.05, y - r * 1.900], [x + r * 0.25, y - r * 1.850], [x + r * 0.14, y - r * 1.500]], '#4f7a34'); }; PUMPS.forEach(q => pump(...q)); for (let i = 0; i < 26; i++) oval(g, rr(-78, 78), rr(1, 9), 2.1, 1.1, ['#d2691e', '#e09a2a', '#a83a1a'][i % 3], rr(0, 3)); });
    PUMPS.forEach(([x, y, r], i) => dot(x, y - r * 0.7, r * 2.7, '255,130,36', 0.42 + 0.1 * Math.sin(t * 7 + i * 2) + 0.06 * Math.sin(t * 13 + i)));
    PUMPS.forEach(([x, y, r, k], i) => face([x, y - r * 0.78, r, k], 0.6 + 0.3 * Math.sin(t * 8 + i * 2) + 0.1 * Math.sin(t * 17 + i)));
    { const x = 25, y = -26, bl = Math.sin(t * 0.9) > 0.95; X.save(); X.translate(x, y); X.scale(0.8, 0.8); X.translate(-x, -y); oval(X, x, y - 7, 6.5, 8, '#100a18'); disc(X, x, y - 17, 5, '#100a18'); for (const s of [-1, 1]) poly(X, [[x + s * 1.2, y - 20], [x + s * 4.8, y - 25.5], [x + s * 5, y - 17]], '#100a18'); X.strokeStyle = '#100a18'; X.lineWidth = 3; X.lineCap = 'round'; X.beginPath(); X.moveTo(x + 5, y - 2); X.quadraticCurveTo(x + 15, y + 4, x + 11 + Math.sin(t * 1.7) * 3, y + 14); X.stroke(); if (!bl) for (const s of [-1, 1]) { oval(X, x + s * 2.2, y - 17.5, 1.3, 1.6, '#d4ff4a'); rect(X, x + s * 2.2 - 0.3, y - 19, 0.7, 3, '#100a18'); } X.restore(); }
  },
  thanksgiving() {
    pic('harvest', 190, 90, 100, 78, g => {
      const pump = (x, y, r) => { oval(g, x + r * 0.2, y, r * 1.25, r * 0.24, 'rgba(40,16,8,.4)'); for (const [o, w, c] of [[-0.62, 0.42, '#b8500c'], [0.62, 0.42, '#a8440a'], [-0.34, 0.5, '#dc6c12'], [0.34, 0.5, '#cc5c0e'], [0, 0.46, '#f08820']]) oval(g, x + o * r, y - r * 0.78, w * r, r * 0.8, c); oval(g, x - r * 0.24, y - r * 1.12, r * 0.16, r * 0.3, 'rgba(255,220,150,.42)', 0.3); ln(g, '#5c7030', r * 0.22, [x, y - r * 1.5], [x + r * 0.16, y - r * 1.92]); };
      oval(g, 0, 3, 62, 5, 'rgba(30,24,10,.4)'); rrect(g, -36, -24, 46, 27, 3, '#d8ac4a'); rect(g, -34, -24, 42, 5, '#f0cc70'); for (let i = 0; i < 46; i++) { const a = -34 + rr(0, 42), b = -rr(0, 22); ln(g, i % 2 ? '#b08430' : '#f2d684', 0.8, [a, b], [a + rr(-5, 5), b + rr(-1, 1)]); } for (const q of [-24, -4]) rect(g, q, -24, 1.8, 27, '#8c5f2a');
      pump(-14, -24, 13); pump(-46, 5, 12); pump(24, 5, 17); pump(50, 6, 10);
    });
  },
  bonfire(t) {
    const fl = 0.8 + 0.1 * Math.sin(t * 7.3) + 0.07 * Math.sin(t * 12.9 + 1); dot(0, -30, 88, '255,130,40', 0.55 * fl);
    pic('pyre', 100, 60, 50, 50, f => { f.lineCap = 'round'; f.scale(0.62, 0.62); const fx = 0, fy = 0; oval(f, fx, fy, 70, 11, '#241a16'); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; oval(f, Math.cos(a) * 68, Math.sin(a) * 10.5, 4.2, 2.8, '#767c94'); oval(f, Math.cos(a) * 68 - 1, Math.sin(a) * 10.5 - 1, 2.2, 1.2, '#a8aec4'); } for (let i = 0; i < 38; i++) { const a = i / 37 * 2 - 1, x0 = a * 58 + rr(-3, 3), x1 = a * 6 + rr(-6, 6), y1 = -64 + Math.abs(a) * 12 + rr(-6, 9), w = rr(3, 5.5); ln(f, ['#5a3722', '#7a4c2c', '#8f5e38'][i % 3], w, [x0, 3 * (1 - a * a)], [x1, y1]); ln(f, 'rgba(255,190,120,.3)', w * 0.3, [x0 - w * 0.25, 0], [x1 - w * 0.25, y1]); } });
    if (!ff.c) { ff.c = mk(66, 76); ff.g = ff.c.getContext('2d'); ff.im = ff.g.createImageData(66, 76); ff.v = new Float32Array(66 * 76); } flameField(ff.v, 66, 76, t, 12.5, Math.sin(t * 0.5) * 0.35); const d = ff.im.data; for (let i = 0, o = 0; i < ff.v.length; i++, o += 4) { const q = (ff.v[i] * 255 | 0) << 2; d[o] = FRAMP[q]; d[o + 1] = FRAMP[q + 1]; d[o + 2] = FRAMP[q + 2]; d[o + 3] = FRAMP[q + 3]; } ff.g.putImageData(ff.im, 0, 0); X.drawImage(ff.c, -38, -89, 76, 90);
  },
  easter(t, big) { big ? (X.translate(4, 0), X.scale(0.8, 0.8)) : X.translate(-20, 0);
    pic('spring', 180, 118, 90, 106, g => { g.lineCap = 'round'; oval(g, 0, 4, 84, 7, 'rgba(60,120,50,.55)'); const x = 40, r = 33; oval(g, x + 4, 2, r, 4, 'rgba(20,70,20,.3)'); stem(g, x, 2, 62, 6.5, '#8a6248', '#66452f'); crown(g, x, -68, r, r * 0.86, ['#cc6090', '#f08eb2', '#ffb8d0', '#ffe4ee'], 20); for (let i = 0; i < 90; i++) { const a = rr(-84, 84), q = 7 * Math.sqrt(1 - (a / 88) ** 2); const y = 4 + rr(-q, q); ln(g, ['#4a9038', '#6cb84a', '#98d862'][i % 3], 1.3, [a, y], [a + rr(-2, 2), y - rr(4, 9)]); } for (let i = 0; i < 22; i++) { const a = rr(-80, 80), y = rr(-1, 8), c = ['#ffe066', '#ffffff', '#ff9ab4'][i % 3]; for (let k = 0; k < 5; k++) disc(g, a + Math.cos(k * 1.257) * 1.5, y - 4 + Math.sin(k * 1.257) * 1.5, 1, c); disc(g, a, y - 4, 0.8, '#e09a10'); } const egg = (x, y, r, c, k) => { oval(g, x + 2, y + 1, r * 1.15, r * 0.28, 'rgba(20,70,20,.35)'); g.save(); g.beginPath(); g.moveTo(x, y - r * 2.500); g.bezierCurveTo(x + r * 0.900, y - r * 2.500, x + r * 1.150, y, x, y); g.bezierCurveTo(x - r * 1.150, y, x - r * 0.900, y - r * 2.500, x, y - r * 2.500); const d = g.createRadialGradient(x - r * 0.35, y - r * 1.700, r * 0.1, x, y - r, r * 1.700); d.addColorStop(0, '#fff'); d.addColorStop(0.3, c[0]); d.addColorStop(1, c[1]); g.fillStyle = d; g.fill(); g.clip(); g.globalAlpha = 0.85; if (k % 3 === 0) for (const q of [0.7, 1.4]) { g.strokeStyle = c[2]; g.lineWidth = r * 0.22; g.beginPath(); for (let i = -6; i <= 6; i++) { const X1 = x + i * r * 0.18, Y1 = y - r * q + (i % 2 ? r * 0.13 : -r * 0.13); i === -6 ? g.moveTo(X1, Y1) : g.lineTo(X1, Y1); } g.stroke(); } else if (k % 3 === 1) for (let a = 0; a < 5; a++) for (let b = -3; b <= 3; b++) disc(g, x + b * r * 0.42 + (a % 2) * r * 0.21, y - r * (0.35 + a * 0.46), r * 0.11, c[2]); else for (const q of [0.55, 1.1, 1.650]) rect(g, x - r, y - r * q, r * 2, r * 0.24, c[2]); g.restore(); }; EGGS.forEach(([a, y, r, c, k]) => egg(a, y, r, EC[c], k)); });
    const c = (t * 0.55) % 14, d = c < 7 ? 1 : -1, n = Math.floor(c % 7), u = (c % 7) - n, h = u < 0.55 ? 0 : (u - 0.55) / 0.45; bunny(d * ((n + h) * 16 - 56) - 4, 9, 0.95, d, '#f4ece2', '#d8c8b8', u < 0.55 ? 0 : Math.sin(h * Math.PI));
  } };
return { has: id => !!set[id], draw(ctx, id, gx, base, s, t) { const m = ctx.getTransform ? ctx.getTransform() : null; pxK = Math.max(1, Math.min(4, Math.ceil((m ? Math.abs(m.a) : (ctx === sky.ctx ? SKY_PX : 1)) * s * 2) / 2)); X = ctx; ctx.save(); ctx.translate(gx, base); ctx.scale(s, s); set[id](t, s > 1.6 && ctx === sky.ctx); ctx.restore(); X = null; } };
})();
/* The things standing on the ground (tree and presents, pumpkins, bonfire, bunny and eggs). Drawn after the
   radio has taken its slice of the sky, so the radio screen can place them where they fit, not cut off. */
function festiveGround(ctx, o, gx, base, s, t) {
  if (!o) return;
  if (festArt.has(o.id)) { try { festArt.draw(ctx, o.id, gx, base, s, t); return; } catch (e) { if (!festArt.bad) { festArt.bad = true; console.log('festArt ' + e.message); } } }
  if (o.id === "christmas") {
    drawTree(ctx, gx, base, 96 * s, t);
    drawPresent(ctx, gx - 52 * s, base, 20 * s, 15 * s, "#FF1744", "#FFE57F");
    drawPresent(ctx, gx + 30 * s, base, 16 * s, 12 * s, "#2979FF", "#FFFFFF");
    drawPresent(ctx, gx - 30 * s, base, 13 * s, 10 * s, "#AA00FF", "#FFD740");
  } else if (o.id === "halloween") {
    drawPumpkin(ctx, gx - 34 * s, base, 13 * s, t, 1); drawPumpkin(ctx, gx + 8 * s, base, 17 * s, t, 2.4);
  } else if (o.id === "bonfire") {
    drawBonfire(ctx, gx, base, 22 * s, t);
  } else if (o.id === "easter") {
    ctx.fillStyle = "rgba(80,160,70,0.9)";
    for (var g = 0; g < 14; g++) { var gx2 = gx - 70 * s + g * 10 * s; ctx.beginPath(); ctx.moveTo(gx2 - 4 * s, base); ctx.lineTo(gx2, base - (9 + (g % 3) * 3) * s); ctx.lineTo(gx2 + 4 * s, base); ctx.fill(); }
    drawEgg(ctx, gx - 40 * s, base, 9 * s, "#FF4081", "#FFFF8D"); drawEgg(ctx, gx + 30 * s, base, 8 * s, "#40C4FF", "#FFFFFF"); drawEgg(ctx, gx + 50 * s, base, 7 * s, "#76FF03", "#EA80FC");
    var cyc = (t % 10) / 10, dir = cyc < 0.5 ? 1 : -1, u = cyc < 0.5 ? cyc * 2 : (1 - cyc) * 2;
    drawBunny(ctx, gx - 60 * s + u * 100 * s, base, 13 * s, Math.abs(Math.sin(t * 5)) * 9 * s, dir);
  }
}
function festiveSkyGround() {
  var o = festiveNow();
  if (!o || !sky.ctx || sky.vl) return;   // the scenes put them in the picture themselves
  var big = skyHiOn;
  sky.ctx.setTransform(SKY_PX, 0, 0, SKY_PX, 0, 0);
  festiveGround(sky.ctx, o, SKY_W * (big ? 0.86 : 0.8), HORIZON + 6, big ? 1.7 : 1.4, festive.t);
}

/* ---------- the layer over the whole screen: lights, bunting, bats, confetti round the edges ---------- */
var fl = { cv: null, ctx: null, last: 0, t: 0, bits: [], next: 0, confettiUntil: 0 };
function festiveLayerSize() {
  if (!fl.cv) return;
  // half the screen's dots: it is only lights and bunting round the edges, and a smaller layer is much
  // less work for the Portal to put on screen every frame, which keeps the skies under it smooth
  var w = Math.round(window.innerWidth / 2), h = Math.round(window.innerHeight / 2);
  if (fl.cv.width !== w || fl.cv.height !== h) { fl.cv.width = w; fl.cv.height = h; }
}
function festiveConfetti(seconds) { fl.confettiUntil = Date.now() + (seconds || 6) * 1000; }
function festiveLayerFrame(ts) {
  window.requestAnimationFrame(festiveLayerFrame);
  var busy = !!document.querySelector(".screen.open");   // twinkle slowly behind a full screen
  if (ts - fl.last < (busy ? (fl.bits.length ? 70 : 400) : 50)) return;   // keep any falling snow smooth over a full screen
  var dt = Math.min(0.5, (ts - fl.last) / 1000); fl.last = ts;
  var o = festiveNow(), ctx = fl.ctx;
  if (!o) { if (fl.drawn) { ctx.clearRect(0, 0, fl.cv.width, fl.cv.height); fl.drawn = false; fl.bits = []; } return; }
  if (standby.on) return;   // the screensaver has the sky scene instead
  festiveLayerSize();
  var W = fl.cv.width, H = fl.cv.height, k = H / 800; fl.t += dt; var t = fl.t;
  ctx.clearRect(0, 0, W, H); fl.drawn = true;
  if (o.id === "christmas" || o.day === "newyear") {
    // a string of twinkling lights along the top edge
    var n = Math.round(W / (46 * k)), cols = ["#FF5252", "#FFD54F", "#4FC3F7", "#B388FF", "#69F0AE"];
    ctx.strokeStyle = "rgba(40,60,40,0.9)"; ctx.lineWidth = 1.5 * k; ctx.beginPath();
    for (var i = 0; i <= n; i++) {
      var x = i * W / n, y = 4 * k + Math.abs(Math.sin(i * Math.PI / 2)) * 0;
      var sagY = 4 * k + 10 * k * Math.sin(((i % 2) + 0.5) * Math.PI / 2);
      if (i === 0) ctx.moveTo(x, 4 * k); else ctx.quadraticCurveTo(x - W / n / 2, 18 * k, x, 4 * k);
    }
    ctx.stroke();
    for (var j = 0; j < n; j++) {
      var bx = (j + 0.5) * W / n, by = 13 * k, on = 0.35 + 0.65 * Math.abs(Math.sin(t * 1.8 + j * 2.1));
      ctx.globalAlpha = on * 0.35; ctx.fillStyle = cols[j % cols.length]; ctx.beginPath(); ctx.arc(bx, by + 4 * k, 9 * k, 0, 6.283); ctx.fill();
      ctx.globalAlpha = on; ctx.beginPath(); ctx.ellipse(bx, by + 4 * k, 3.2 * k, 4.8 * k, 0, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (o.id === "easter" || o.id === "birthday" || FW_FLAG[o.day]) {
    var bc = o.day === "july4" ? ["#D8303F", "#FFFFFF", "#3558B0"] : o.day === "canada" ? ["#D8303F", "#FFFFFF"] : o.id === "easter" ? ["#F8BBD0", "#FFF59D", "#B3E5FC", "#C5E1A5", "#E1BEE7"] : ["#FF5252", "#FFD54F", "#4FC3F7", "#B388FF", "#69F0AE"];
    var m = Math.max(4, Math.round(W / (220 * k)));
    for (var q = 0; q < m; q++) {
      var x0 = q * W / m, x1 = (q + 1) * W / m, cnt = 7;
      ctx.strokeStyle = "rgba(255,255,255,0.55)"; ctx.lineWidth = 1.2 * k; ctx.beginPath(); ctx.moveTo(x0, 2 * k); ctx.quadraticCurveTo((x0 + x1) / 2, 34 * k, x1, 2 * k); ctx.stroke();
      for (var p = 0; p < cnt; p++) {
        var u = (p + 0.5) / cnt, px = x0 + (x1 - x0) * u, py = 2 * k + 32 * k * 2 * u * (1 - u), sw = Math.sin(t * 2 + p + q) * 2 * k;
        ctx.fillStyle = bc[(p + q) % bc.length]; ctx.globalAlpha = 0.92;
        ctx.beginPath(); ctx.moveTo(px - 10 * k, py); ctx.lineTo(px + 10 * k, py); ctx.lineTo(px + sw, py + 20 * k); ctx.closePath(); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
  // moving bits that pass over the screen now and then
  fl.next -= dt;
  if (fl.next <= 0) {
    fl.next = o.id === "halloween" ? fRand(10, 20) : fRand(25, 50);
    var d = Math.random() < 0.5 ? 1 : -1;
    if (o.id === "halloween") for (var b = 0; b < 4; b++) fl.bits.push({ k: "bat", x: d > 0 ? -40 - b * 50 * k : W + 40 + b * 50 * k, y: fRand(60, 260) * k, vx: d * fRand(160, 240) * k, p: Math.random() * 6, t: 0 });
    if (o.id === "birthday") festiveConfetti(6);
    if (o.id === "christmas") for (var s2 = 0; s2 < 24; s2++) fl.bits.push({ k: "flake", x: Math.random() * W, y: -fRand(0, 300) * k, vy: fRand(30, 55) * k, p: Math.random() * 6, r: fRand(1.5, 3.5) * k, t: 0 });
  }
  if (Date.now() < fl.confettiUntil && Math.random() < 0.9) {
    for (var c2 = 0; c2 < 3; c2++) fl.bits.push({ k: "conf", x: Math.random() * W, y: -10, vy: fRand(120, 220) * k, vx: fRand(-30, 30) * k, r: Math.random() * 6, col: FW_COLS[Math.floor(Math.random() * FW_COLS.length)], t: 0 });
  }
  fl.bits = fl.bits.filter(function (f) {
    f.t += dt;
    if (f.k === "bat") { f.x += f.vx * dt; f.y += Math.sin(f.t * 3 + f.p) * 40 * k * dt; drawBat(ctx, f.x, f.y, 11 * k, f.t + f.p); return f.x > -200 && f.x < W + 200; }
    if (f.k === "flake") { f.y += f.vy * dt; f.x += Math.sin(f.t + f.p) * 14 * k * dt; ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill(); return f.y < H + 10; }
    if (f.k === "conf") {
      f.y += f.vy * dt; f.x += f.vx * dt; f.r += dt * 6;
      ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r); ctx.fillStyle = rgba(f.col, 0.9); ctx.fillRect(-4 * k, -2 * k, 8 * k, 4 * k); ctx.restore();
      return f.y < H + 10;
    }
    return false;
  });
  if (fl.bits.length > 500) fl.bits.splice(0, fl.bits.length - 500);
}
function startFestive() {
  fl.cv = $("festive");
  if (!fl.cv || !fl.cv.getContext || !window.requestAnimationFrame) return;
  fl.ctx = fl.cv.getContext("2d");
  festiveLayerSize();
  window.addEventListener("resize", festiveLayerSize);
  var o = festiveNow();
  if (o && o.id === "birthday") festiveConfetti(8);
  window.requestAnimationFrame(festiveLayerFrame);
  // at midnight the occasion may change: refresh the greeting and date
  setInterval(function () { var id = (festiveNow() || {}).id || ""; if (id !== fl.lastId) { fl.lastId = id; festiveRefreshText(); } }, 60000);
}

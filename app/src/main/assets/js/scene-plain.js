/* THE PLAIN SKY: nothing but sky, with the same painted clouds, sun, moon and weather as the scenes. */
var OPEN = (function () {
  var K = VL.kit, VS = VL.st, TAU = 6.2832, src = [], lit = [], next = [], key = "", want = "", todo = null, t = 40, bolts = null, cl = K.cl, mxn = K.mxn, asked = false;
  // x, height up the sky, size, speed, which cloud: the far ones first
  var FAR = [[.08, .50, .46, .8, 0], [.62, .44, .40, .7, 1], [.34, .60, .50, .9, 2], [.86, .58, .44, .75, 0], [.18, .36, .36, .7, 2], [.48, .52, .42, .8, 1]];
  var NEAR = [[.55, .10, .92, 1, 2], [.02, .26, .80, 1.15, 0], [.80, .30, .70, .9, 1], [.30, .04, .84, 1.1, 1], [.66, .48, 1.0, 1.25, 0], [.12, .55, .94, 1.2, 2], [.42, .34, .76, 1.05, 0]];
  function ask() { if (asked) return; asked = true; [1, 2, 3].forEach(function (n) { var i = new Image(); i.onload = function () { src.push(i); want = ""; }; i.src = "scenes/coast/cloud" + n + ".webp"; }); }
  function light(im, n, w, wet) {
    var c = document.createElement("canvas"), g; c.width = im.width; c.height = im.height; g = c.getContext("2d"); g.drawImage(im, 0, 0);
    function mul(col, a) { if (a < .01) return; g.globalCompositeOperation = "multiply"; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalAlpha = 1; }
    mul("rgb(49,62,98)", n * .88); mul("rgb(128,140,162)", wet); mul("rgb(255,190,150)", w * .8); if (w > .02) { g.globalCompositeOperation = "soft-light"; g.fillStyle = "rgba(255,120,70," + (.4 * w).toFixed(3) + ")"; g.fillRect(0, 0, c.width, c.height); }
    g.globalCompositeOperation = "destination-in"; g.drawImage(im, 0, 0); return c;
  }
  function relight(n, w, wet) {   // coloured for the time and weather once, one cloud a picture, then swapped in
    var r = function (v) { return Math.round(v * 16) / 16; }, k = [r(n), r(w), wet, src.length].join(); if (k !== want && !todo) { want = k; key = [r(n), r(w), wet]; todo = src.slice(); next = []; }
    while (todo) { if (!todo.length) { lit = next; todo = null; break; } next.push(light(todo.shift(), key[0], key[1], key[2])); if (lit.length) break; }
  }
  function bolt(w, h) { var x = w * (.15 + Math.random() * .7), y = -5, p = [[x, y]], o = [p], i, j, a, q, d, s = h / 420; while (y < h * .8) { y += (14 + Math.random() * 20) * s; x += (Math.random() - .5) * 44 * s; p.push([x, y]); } for (i = 0; i < 4; i++) { a = p[2 + Math.floor(Math.random() * Math.max(1, p.length - 5))]; q = [a]; d = Math.random() < .5 ? -1 : 1; for (j = 0; j < 6; j++) { a = [a[0] + d * (5 + Math.random() * 18) * s, a[1] + (8 + Math.random() * 15) * s]; q.push(a); } o.push(q); } return o; }
  function paint(now, dt) {
    ask(); K.bits(); if (!src.length) return false;
    var c = skyClock(now), kind = K.SKYDAY[sky.kind] ? sky.kind : "cloud", pct = sky.cover === null || sky.cover === undefined ? SKY_COVER[kind] : sky.cover, cover = cl(Math.max(pct, kind === "sun" ? 0 : SKY_COVER[kind] * .6) / 100);
    var rain = kind === "rain" || kind === "storm", snow = kind === "snow", fog = kind === "fog", night = 1 - c.light, warm = c.glow * (1 - cover * .6) * (rain || snow || fog ? .3 : 1);
    relight(night * (1 - warm * .5), warm, kind === "storm" ? 1 : rain ? .75 : snow || fog ? .25 : kind === "cloud" ? .3 : 0); if (!lit.length) return false;
    sky.t += dt; t += dt; sky.vl = null;
    var C = sky.ctx, w = C.canvas.width, h = C.canvas.height, sh = SKY_PX, i, x, y, a, g, r, p, q, flat = function () { C.setTransform(1, 0, 0, 1, 0, 0); C.globalAlpha = 1; C.globalCompositeOperation = "source-over"; };
    flat();
    var dk = K.SKYDARK[kind] || SKY_NIGHT[kind], top = mix(mix(dk[0], K.SKYDAY[kind][0], c.light), [58, 62, 128], warm * .85), bot = mix(mix(dk[1], K.SKYDAY[kind][1], c.light), [255, 168, 104], warm * .95);
    g = C.createLinearGradient(0, 0, 0, h); g.addColorStop(0, K.rgbs(top)); g.addColorStop(.88, K.rgbs(bot)); g.addColorStop(1, K.rgbs(mix(bot, [255, 255, 255], c.light * (rain ? .06 : .16)))); C.fillStyle = g; C.fillRect(0, 0, w, h);
    var starA = Math.pow(night, 3) * (1 - Math.min(.92, cover)); if (starA > .02) { C.fillStyle = "#fff"; for (i = 0; i < VS.stars.length; i++) { q = VS.stars[i]; p = Math.abs(Math.sin(t * q[4] + q[3])); C.globalAlpha = starA * (.3 + .7 * p); r = q[2] * (q[5] ? 1.5 : 1) * Math.max(1, sh * .75); x = q[0] * w; y = q[1] * h * .95; C.beginPath(); C.arc(x, y, r, 0, TAU); C.fill(); if (q[5] && p > .82) { a = r * (2 + 14 * (p - .82)); C.fillRect(x - a, y - .5, 2 * a, 1); C.fillRect(x - .5, y - a, 1, 2 * a); } } C.globalAlpha = 1; }
    // the sun or moon, in step with the real day
    var b = skyBodyAt(c.f), bx = b.x * sh, by = b.y * sh, dim = 1 - cover * (rain || snow || fog ? .95 : .55); sky.bodyX = b.x; sky.f = c.f; r = 27 * sh;
    if (c.day) {
      C.globalAlpha = dim; g = C.createRadialGradient(bx, by, 0, bx, by, r * 4.4); g.addColorStop(0, "rgba(255,244,200,.95)"); g.addColorStop(.24, "rgba(255," + Math.round(mxn(236, 190, warm)) + "," + Math.round(mxn(170, 110, warm)) + ",.5)"); g.addColorStop(.5, "rgba(255," + Math.round(mxn(232, 160, warm)) + "," + Math.round(mxn(170, 90, warm)) + ",.18)"); g.addColorStop(1, "rgba(255,210,150,0)"); C.fillStyle = g; C.fillRect(bx - r * 4.4, by - r * 4.4, r * 8.8, r * 8.8);
      g = C.createRadialGradient(bx + r * .25, by - r * .25, 0, bx, by, r * 1.05); g.addColorStop(0, "#fffdf0"); g.addColorStop(1, warm > .5 ? "#ffc070" : "#ffdf7c"); C.globalAlpha = Math.min(1, dim * dim * 1.65); C.fillStyle = g; C.beginPath(); C.arc(bx, by, r, 0, TAU); C.fill();
    } else {
      r *= .9; p = moonPhase(now); a = .25 + .75 * (1 - Math.abs(p * 2 - 1)); C.globalAlpha = dim * a; g = C.createRadialGradient(bx, by, 0, bx, by, r * 4); g.addColorStop(0, "rgba(206,220,255,.5)"); g.addColorStop(.25, "rgba(180,202,250,.26)"); g.addColorStop(1, "rgba(150,175,245,0)"); C.fillStyle = g; C.fillRect(bx - r * 4, by - r * 4, r * 8, r * 8); C.globalAlpha = .2 + .8 * dim; q = K.moon(p, Math.round(r)); C.drawImage(q, bx - q.width / 2, by - q.height / 2);
    }
    C.setTransform(sh, 0, 0, sh, 0, 0); C.globalAlpha = 1; try { drawSkyLife(C, c, dt, cover, starA, kind); } catch (e) {} flat();
    // clouds: as many as there really are, the far ones smaller, lower and slower
    var unit = Math.min(w * .62, h * .95) / lit[0].width; [FAR, NEAR].forEach(function (L, n) {
      var cnt = kind === "sun" ? Math.min(n ? 1.3 : 1, cover * 7) : cover * L.length;
      L.forEach(function (d, i) { a = cl(cnt - i) * (n ? 1 : .72) * (night > .5 ? .85 : 1); if (a < .03) return; var m = lit[d[4] % lit.length], s = unit * d[2] * (rain ? 1.3 : 1), cw = m.width * s, span = w + cw * 1.3; C.globalAlpha = a; C.drawImage(m, (t * d[3] * (n ? 7 : 3) * sh * .8 + d[0] * span) % span - cw * 1.15, h * d[1] * .92 - m.height * s * .2, cw, m.height * s); });
    }); C.globalAlpha = 1;
    if (kind === "storm") {
      sky.nextFlash -= dt; if (sky.nextFlash <= 0) { sky.flash = 1; sky.nextFlash = 5 + Math.random() * 8; bolts = bolt(w, h); }
      if (sky.flash > .02 && bolts) { C.fillStyle = "rgba(190,205,240," + (sky.flash * .22).toFixed(3) + ")"; C.fillRect(0, 0, w, h); C.lineJoin = "round"; [[9, .12], [4.5, .25], [1.7, 1]].forEach(function (s) { C.strokeStyle = "rgba(226,234,255," + (s[1] * sky.flash).toFixed(3) + ")"; bolts.forEach(function (l, n) { C.lineWidth = s[0] * sh * (n ? .45 : 1); C.beginPath(); l.forEach(function (d, m) { if (m) C.lineTo(d[0], d[1]); else C.moveTo(d[0], d[1]); }); C.stroke(); }); }); sky.flash *= Math.pow(.05, dt); }
    }
    if (fog) for (i = 0; i < 7; i++) { x = (t * 9 * (1 + i * .17) * sh + i * w * .4) % (w * 2.2) - w; C.globalAlpha = night > .5 ? .09 : .3; C.drawImage(VS.puff, x, h * (.08 + (i * .37 % 1) * .7), w * 1.1, h * .36); } C.globalAlpha = 1;
    if (rain) { C.strokeStyle = night > .5 ? "rgba(170,195,240,.4)" : "rgba(226,236,250,.55)"; C.lineWidth = Math.max(1, 1.2 * sh); C.beginPath(); q = Math.round((skyHiOn ? 150 : 80) * (kind === "storm" ? 1.2 : 1)); for (i = 0; i < q; i++) { p = VS.drops[i % VS.drops.length]; y = (p[1] + t * 1.5 * p[2]) % 1.1 * h - .05 * h; x = ((p[0] - t * .13 * p[2]) % 1 + 1) % 1 * w * 1.05; r = 22 * p[2] * sh; C.moveTo(x, y); C.lineTo(x - r * .14, y + r); } C.stroke(); }
    if (snow) { C.fillStyle = "#fff"; C.globalAlpha = .92; C.beginPath(); q = skyHiOn ? 130 : 65; for (i = 0; i < q; i++) { p = VS.flakes[i]; y = (p[1] + t * .055 * (1 + p[2] * .45)) % 1.05 * h - 8; x = (p[0] * w + Math.sin(t * .8 + p[3]) * 14 * sh + t * 7 * sh) % (w + 20) - 10; r = p[2] * 1.2 * sh; C.moveTo(x + r, y); C.arc(x, y, r, 0, TAU); } C.fill(); C.globalAlpha = 1; }
    C.setTransform(sh, 0, 0, sh, 0, 0); try { drawFestiveSky(C, c, dt); } catch (e) {} flat(); C.setTransform(sh, 0, 0, sh, 0, 0);
    if (!skyHiOn) { g = C.createLinearGradient(0, 0, 0, SKY_H); g.addColorStop(0, "rgba(6,12,28," + (.14 + .2 * c.light).toFixed(3) + ")"); g.addColorStop(.42, "rgba(6,12,28," + (.06 + .24 * c.light).toFixed(3) + ")"); g.addColorStop(.58, "rgba(6,12,28,.08)"); g.addColorStop(1, "rgba(6,12,28," + (.3 + .16 * c.light).toFixed(3) + ")"); C.fillStyle = g; C.fillRect(0, 0, SKY_W, SKY_H); }
    return true;
  }
  return { paint: paint, drop: function () { src = []; lit = []; next = []; todo = null; want = ""; asked = false; } };
})();

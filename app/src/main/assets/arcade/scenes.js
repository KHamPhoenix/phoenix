/* ================= backgrounds: five scenes that take turns every minute ================= */
var Scenes = (function () {
  var ORDER = ["sunset", "city", "peaks", "space", "aurora"], cur = 0, drawn = {};
  function rnd(seed) { var x = seed; return function () { x = (x * 9301 + 49297) % 233280; return x / 233280; }; }
  function hz(H) { return H * (document.body.className.indexOf("portrait") >= 0 ? 0.72 : 0.66); }
  function stars(c, W, H, n, top, seed) { var r = rnd(seed); for (var i = 0; i < n; i++) { c.globalAlpha = .3 + r() * .7; c.fillStyle = "#fff"; var s = r() < .1 ? 2 : 1; c.fillRect(r() * W, r() * top, s, s); } c.globalAlpha = 1; }
  function sky(c, W, H, stops) { var g = c.createLinearGradient(0, 0, 0, hz(H)); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); c.fillStyle = g; c.fillRect(0, 0, W, hz(H)); c.fillStyle = "#08011A"; c.fillRect(0, hz(H), W, H); }
  function glowLine(c, col, w, blur) { c.strokeStyle = col; c.lineWidth = w; c.shadowColor = col; c.shadowBlur = blur; }
  var DRAW = {
    city: function (c, W, H) {
      var h = hz(H), r = rnd(5);
      sky(c, W, H, [[0, "#04001A"], [.55, "#1B0640"], [.85, "#4A0E66"], [1, "#B0236F"]]);
      stars(c, W, H, 140, h * .6, 3);
      c.shadowColor = "#FFB3D9"; c.shadowBlur = 60; c.fillStyle = "#FFD3EC"; c.beginPath(); c.arc(W * .78, h * .26, Math.min(W, H) * .07, 0, 7); c.fill(); c.shadowBlur = 0;
      [[.62, "#1A0838", .7], [.45, "#0C0322", 1]].forEach(function (layer, li) {   // two rows of tower blocks
        var x = -20;
        while (x < W) {
          var bw = 40 + r() * 90, bh = h * (.12 + r() * layer[0]); c.fillStyle = layer[1];
          c.fillRect(x, h - bh, bw, bh);
          if (r() < .3) { c.fillRect(x + bw / 2 - 2, h - bh - 30, 4, 30); c.fillStyle = "#FF3B3B"; c.shadowColor = "#FF3B3B"; c.shadowBlur = 10; c.fillRect(x + bw / 2 - 3, h - bh - 34, 6, 6); c.shadowBlur = 0; }
          if (li === 1) { glowLine(c, r() < .5 ? "#21F3FF" : "#FF2E97", 2, 12); c.strokeRect(x + 1, h - bh + 1, bw - 2, bh); c.shadowBlur = 0; }
          for (var wy = h - bh + 10; wy < h - 8; wy += 14) for (var wx = x + 7; wx < x + bw - 8; wx += 12)
            if (r() < (li ? .35 : .18)) { c.fillStyle = ["#FFE53B", "#21F3FF", "#FF2E97", "#FFC9A0"][Math.floor(r() * 4)]; c.globalAlpha = li ? .9 : .5; c.fillRect(wx, wy, 5, 7); c.globalAlpha = 1; }
          x += bw + r() * 8;
        }
      });
    },
    peaks: function (c, W, H) {
      var h = hz(H), r = rnd(9);
      sky(c, W, H, [[0, "#06022A"], [.5, "#2A0A5E"], [.8, "#7A1A73"], [1, "#FF7A3D"]]);
      stars(c, W, H, 90, h * .45, 8);
      var R = Math.min(W, H) * .3, g = c.createLinearGradient(0, h - R * 1.6, 0, h);
      g.addColorStop(0, "#FFE53B"); g.addColorStop(.6, "#FF5A7A"); g.addColorStop(1, "#B2189E");
      c.fillStyle = g; c.shadowColor = "#FF8A3D"; c.shadowBlur = 80; c.beginPath(); c.arc(W / 2, h - R * .55, R, Math.PI, 0); c.fill(); c.shadowBlur = 0;
      for (var i = 0; i < 6; i++) { c.fillStyle = "#2A0A5E"; c.fillRect(W / 2 - R, h - R * .55 - R * .05 - i * R * .1, R * 2, 3 + i * 1.5); }
      function range(base, amp, col, edge, seed) {   // wireframe mountains
        var rr = rnd(seed), pts = [[0, h]], x = 0;
        while (x < W) { x += 60 + rr() * 120; pts.push([x, h - base - rr() * amp]); x += 60 + rr() * 120; pts.push([x, h - base * .3 - rr() * amp * .3]); }
        pts.push([W, h]);
        c.fillStyle = col; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.fill();
        glowLine(c, edge, 2, 14); c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke();
        c.shadowBlur = 0; c.globalAlpha = .35; c.lineWidth = 1;
        for (var k = 1; k < pts.length - 1; k++) { c.beginPath(); c.moveTo(pts[k][0], pts[k][1]); c.lineTo(pts[k][0] + (pts[k + 1][0] - pts[k][0]) * .5, h); c.stroke(); }
        c.globalAlpha = 1;
      }
      range(h * .22, h * .22, "#1A0640", "#B266FF", 4);
      range(h * .1, h * .14, "#0C0226", "#21F3FF", 6);
      function palm(x, s, flip) {   // palm tree silhouette
        c.fillStyle = "#05010F"; c.strokeStyle = "#05010F"; c.lineWidth = 10 * s; c.lineCap = "round";
        c.beginPath(); c.moveTo(x, h); c.quadraticCurveTo(x + flip * 40 * s, h - 160 * s, x + flip * 20 * s, h - 300 * s); c.stroke();
        var tx = x + flip * 20 * s, ty = h - 300 * s;
        for (var f = 0; f < 7; f++) { var a = -Math.PI + f * Math.PI / 6; c.lineWidth = 7 * s;
          c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(tx + Math.cos(a) * 80 * s, ty + Math.sin(a) * 40 * s - 30 * s, tx + Math.cos(a) * 140 * s, ty + Math.sin(a) * 30 * s + 50 * s); c.stroke(); }
      }
      palm(W * .06, H / 800, 1); palm(W * .94, H / 800 * .9, -1); palm(W * .15, H / 800 * .6, 1);
    },
    space: function (c, W, H) {
      var h = hz(H), r = rnd(13);
      sky(c, W, H, [[0, "#02010C"], [.7, "#0A0428"], [1, "#24105A"]]);
      [["rgba(178,102,255,.35)", .25, .3, .5], ["rgba(33,243,255,.25)", .7, .2, .45], ["rgba(255,46,151,.3)", .5, .45, .55]].forEach(function (n) {   // nebula clouds
        var g = c.createRadialGradient(W * n[1], h * n[2], 0, W * n[1], h * n[2], W * n[3]); g.addColorStop(0, n[0]); g.addColorStop(1, "rgba(0,0,0,0)");
        c.fillStyle = g; c.fillRect(0, 0, W, h);
      });
      stars(c, W, H, 320, h, 21);
      var px = W * .14, py = h * .7, pr = Math.min(W, H) * .12;   // ringed planet
      var pg = c.createLinearGradient(px - pr, py - pr, px + pr, py + pr); pg.addColorStop(0, "#FFB13B"); pg.addColorStop(.5, "#FF5A7A"); pg.addColorStop(1, "#5A1A7A");
      c.save(); c.translate(px, py); c.rotate(-.35);
      glowLine(c, "rgba(255,229,59,.8)", 3, 10); c.beginPath(); c.ellipse(0, 0, pr * 2.1, pr * .5, 0, Math.PI, 2 * Math.PI); c.stroke();
      c.shadowBlur = 40; c.shadowColor = "#FF5A7A"; c.fillStyle = pg; c.beginPath(); c.arc(0, 0, pr, 0, 7); c.fill(); c.shadowBlur = 0;
      c.globalAlpha = .25; c.fillStyle = "#fff"; for (var b = -2; b < 3; b++) c.fillRect(-pr, b * pr * .3, pr * 2, pr * .06); c.globalAlpha = 1;
      c.restore(); c.save(); c.beginPath(); c.arc(px, py, pr, 0, 7); c.rect(W, 0, -W, H); c.clip("evenodd");
      c.translate(px, py); c.rotate(-.35); glowLine(c, "rgba(255,229,59,.9)", 3, 10); c.beginPath(); c.ellipse(0, 0, pr * 2.1, pr * .5, 0, 0, Math.PI); c.stroke(); c.restore();
      c.shadowBlur = 0;
      c.fillStyle = "#C9CCE8"; c.shadowColor = "#21F3FF"; c.shadowBlur = 20; c.beginPath(); c.arc(W * .86, h * .74, pr * .32, 0, 7); c.fill(); c.shadowBlur = 0;
      var hg = c.createLinearGradient(0, h - 60, 0, h); hg.addColorStop(0, "rgba(255,138,61,0)"); hg.addColorStop(1, "rgba(255,138,61,.45)"); c.fillStyle = hg; c.fillRect(0, h - 60, W, 60);
    },
    aurora: function (c, W, H) {
      var h = hz(H), r = rnd(17);
      sky(c, W, H, [[0, "#010414"], [.6, "#06163A"], [1, "#0B3B5C"]]);
      stars(c, W, H, 200, h * .8, 31);
      c.globalCompositeOperation = "lighter";
      [["rgba(95,224,138,", .62, 0], ["rgba(61,245,208,", .72, 1.3], ["rgba(178,102,255,", .5, 2.6]].forEach(function (a) {   // curtains of light
        for (var x = 0; x < W; x += 3) {
          var y = h * (a[1] + .08 * Math.sin(x / W * 6 + a[2]) + .04 * Math.sin(x / W * 17 + a[2] * 2)), len = h * (.18 + .1 * Math.sin(x / W * 9 + a[2]));
          var g = c.createLinearGradient(0, y - len, 0, y + 20); g.addColorStop(0, a[0] + "0)"); g.addColorStop(.8, a[0] + ".42)"); g.addColorStop(1, a[0] + "0)");
          c.fillStyle = g; c.fillRect(x, y - len, 3, len + 20);
        }
      });
      c.globalCompositeOperation = "source-over";
      var pts = [[0, h]], x = 0, rr = rnd(23);
      while (x < W) { x += 80 + rr() * 140; pts.push([x, h - h * (.08 + rr() * .2)]); x += 60 + rr() * 100; pts.push([x, h - h * (.02 + rr() * .06)]); }
      pts.push([W, h]);
      c.fillStyle = "#0A1E3A"; c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.fill();
      glowLine(c, "#BFF6FF", 2, 12); c.beginPath(); pts.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.stroke(); c.shadowBlur = 0;
      c.fillStyle = "rgba(255,255,255,.7)";   // snow caps
      for (var k = 1; k < pts.length - 1; k += 2) { var p = pts[k]; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] - 22, p[1] + 26); c.lineTo(p[0] + 22, p[1] + 26); c.fill(); }
    }
  };
  function draw(name) {
    var el = $("th-" + name), cv = el && el.querySelector("canvas.art");
    if (!cv) return;
    var W = window.innerWidth, H = window.innerHeight, key = W + "x" + H;
    if (drawn[name] === key) return;
    cv.width = W; cv.height = H;
    var c = cv.getContext("2d");
    try { DRAW[name](c, W, H); } catch (e) {  }
    drawn[name] = key;
  }
  function show(i) {
    var prev = $("th-" + ORDER[cur]);
    cur = (i + ORDER.length) % ORDER.length;
    var next = $("th-" + ORDER[cur]);
    draw(ORDER[cur]);
    if (prev === next) return;
    prev.classList.add("going"); prev.classList.remove("on"); next.classList.add("on");
    setTimeout(function () { prev.classList.remove("going"); }, 2600);
  }
  window.addEventListener("resize", function () { setTimeout(function () { draw(ORDER[cur]); }, 120); });
  var picked = false, NAMES = { sunset: "Sunset", city: "Neon City", peaks: "Mountains", space: "Space", aurora: "Northern Lights" };
  setInterval(function () { if (!document.hidden && !picked) show(cur + 1); }, 60000);
  function step(by) { picked = true; show(cur + by); toast("Background: " + NAMES[ORDER[cur]]); }   // chosen by hand: it stays put
  return { show: show, next: function () { show(cur + 1); }, step: step };
})();


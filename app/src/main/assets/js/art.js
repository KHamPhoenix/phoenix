/* The moving pictures behind the buttons. Each is drawn live: nothing here copies any app's own logo. */
function faRGB(h) { h = String(h || "#F5B544").replace("#", ""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
function faC(c, a) { return "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + a + ")"; }
function faRnd(seed) { var x = seed * 9301 + 49297; return function () { x = (x * 9301 + 49297) % 233280; return x / 233280; }; }
function artMake(ctx, motif, n) {
  var own = String(motif || "").split("|"), key = own[0];
  var a = { ctx: ctx, motif: key, col: faRGB(own[1]), t: n * 1.7, bits: [], r: faRnd(n * 37 + key.length * 11 + 3) };
  for (var i = 0; i < 40; i++) a.bits.push({ x: a.r(), y: a.r(), s: a.r(), p: a.r() * 6.283, v: a.r() });
  return a;
}
function drawArt(a, dt) {
  var x = a.ctx, W = x.canvas.width, H = x.canvas.height, c = a.col, t = (a.t += dt), b = a.bits, i, k, ph, px, py, g, r;
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = "source-over"; x.shadowBlur = 0;
  x.fillStyle = "#151920"; x.fillRect(0, 0, W, H);
  g = x.createRadialGradient(W * 0.5, H * 1.05, 4, W * 0.5, H * 1.05, H * 1.25);
  g.addColorStop(0, faC(c, 0.16)); g.addColorStop(1, faC(c, 0)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.lineCap = "round"; x.lineJoin = "round"; x.globalAlpha = 0.85;
  switch (a.motif) {
    case "radio":        // radio waves rolling out from a mast
      for (k = 0; k < 4; k++) { ph = (t * 0.35 + k / 4) % 1; x.strokeStyle = faC(c, (1 - ph) * 0.55); x.lineWidth = H * 0.03;
        x.beginPath(); x.arc(W * 0.12, H * 0.62, H * (0.1 + ph * 0.9), -0.9, 0.9); x.stroke(); }
      break;
    case "bars":  // equaliser bars
      for (i = 0; i < 9; i++) { var hh = H * (0.15 + 0.32 * (0.5 + 0.5 * Math.sin(t * (2 + b[i].v * 2.5) + b[i].p)));
        x.fillStyle = faC(c, 0.28 + 0.2 * b[i].s); x.fillRect(W * (0.08 + i * 0.1), H - hh - H * 0.06, W * 0.06, hh); }
      break;
    case "film":        // film strip running past with a play glow
      var off = (t * W * 0.18) % (W * 0.2);
      x.fillStyle = faC(c, 0.16); x.fillRect(0, H * 0.3, W, H * 0.4);
      x.fillStyle = faC(c, 0.35);
      for (px = -W * 0.2 + off; px < W; px += W * 0.2) { x.fillRect(px, H * 0.33, W * 0.08, H * 0.06); x.fillRect(px, H * 0.61, W * 0.08, H * 0.06); }
      g = x.createRadialGradient(W / 2, H / 2, 2, W / 2, H / 2, H * 0.45); g.addColorStop(0, faC(c, 0.18 + 0.08 * Math.sin(t * 2))); g.addColorStop(1, faC(c, 0));
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      break;
    case "globe":      // a wireframe globe turning
      r = H * 0.62; x.strokeStyle = faC(c, 0.35); x.lineWidth = H * 0.018;
      x.beginPath(); x.arc(W / 2, H * 0.55, r, 0, 6.283); x.stroke();
      for (k = 0; k < 6; k++) { ph = ((t * 0.12 + k / 6) % 1) * 3.1416; var rx = Math.abs(Math.cos(ph)) * r;
        x.globalAlpha = 0.35 + 0.4 * Math.sin(ph); x.beginPath(); x.ellipse(W / 2, H * 0.55, rx, r, 0, 0, 6.283); x.stroke(); }
      x.globalAlpha = 1;
      for (k = -2; k <= 2; k++) { py = H * 0.55 + k * r * 0.38; var hw = Math.sqrt(Math.max(0, r * r - (py - H * 0.55) * (py - H * 0.55)));
        x.beginPath(); x.moveTo(W / 2 - hw, py); x.lineTo(W / 2 + hw, py); x.stroke(); }
      break;
    case "grid":       // neon grid rolling towards you under a sun
      var hz = H * 0.48; g = x.createLinearGradient(0, hz - H * 0.35, 0, hz); g.addColorStop(0, "rgba(255,200,60,.55)"); g.addColorStop(1, faC(c, 0.5));
      x.fillStyle = g; x.beginPath(); x.arc(W / 2, hz, H * 0.3, 3.1416, 0); x.fill();
      x.strokeStyle = faC(c, 0.55); x.lineWidth = H * 0.012;
      for (k = 0; k < 8; k++) { ph = (k / 8 + t * 0.35) % 1; py = hz + (H - hz) * ph * ph; x.globalAlpha = ph; x.beginPath(); x.moveTo(0, py); x.lineTo(W, py); x.stroke(); }
      x.globalAlpha = 0.6; for (k = -6; k <= 6; k++) { x.beginPath(); x.moveTo(W / 2 + k * W * 0.04, hz); x.lineTo(W / 2 + k * W * 0.3, H); x.stroke(); }
      break;
    case "spots":      // stage spotlights sweeping
      for (k = 0; k < 3; k++) { var ang = Math.sin(t * 0.7 + k * 2.1) * 0.45, sx = W * (0.2 + k * 0.3);
        g = x.createLinearGradient(sx, 0, sx, H); g.addColorStop(0, faC(c, 0.5)); g.addColorStop(1, faC(c, 0));
        x.fillStyle = g; x.beginPath(); x.moveTo(sx, -2); x.lineTo(sx + Math.sin(ang) * H - W * 0.12, H); x.lineTo(sx + Math.sin(ang) * H + W * 0.12, H); x.closePath(); x.fill(); }
      break;
    case "aurora":          // ribbons of light, like an aurora
      for (k = 0; k < 3; k++) { x.strokeStyle = faC(c, 0.32 - k * 0.07); x.lineWidth = H * (0.12 - k * 0.025); x.beginPath();
        for (px = 0; px <= W; px += W / 24) { py = H * (0.4 + k * 0.15) + Math.sin(px / W * 5 + t * (0.9 + k * 0.3) + k) * H * 0.12; if (px === 0) x.moveTo(px, py); else x.lineTo(px, py); }
        x.stroke(); }
      break;
    case "squares":          // squares turning inside each other
      x.save(); x.translate(W / 2, H / 2); x.lineWidth = H * 0.025;
      for (k = 0; k < 4; k++) { x.rotate(t * 0.25 * (k % 2 ? -1 : 1) + k * 0.2); x.strokeStyle = faC(c, 0.45 - k * 0.08); r = H * (0.18 + k * 0.13); x.strokeRect(-r, -r, r * 2, r * 2); }
      x.restore();
      break;
    case "rings":      // a play button sending out rings
      for (k = 0; k < 3; k++) { ph = (t * 0.45 + k / 3) % 1; x.strokeStyle = faC(c, (1 - ph) * 0.5); x.lineWidth = H * 0.025;
        x.beginPath(); x.arc(W / 2, H / 2, H * (0.12 + ph * 0.6), 0, 6.283); x.stroke(); }
      x.fillStyle = faC(c, 0.5); x.beginPath(); x.moveTo(W / 2 - H * 0.07, H * 0.4); x.lineTo(W / 2 + H * 0.1, H / 2); x.lineTo(W / 2 - H * 0.07, H * 0.6); x.fill();
      break;
    case "bounce":         // dots bouncing in a row
      for (i = 0; i < 6; i++) { py = H * 0.72 - Math.abs(Math.sin(t * 2.4 + i * 0.55)) * H * 0.4;
        x.fillStyle = faC(c, 0.45); x.beginPath(); x.arc(W * (0.15 + i * 0.14), py, H * 0.06, 0, 6.283); x.fill(); }
      break;
    case "blocks":           // blocks sliding together and apart
      ph = 0.5 + 0.5 * Math.sin(t * 0.9);
      for (k = 0; k < 4; k++) { var bx = W / 2 + (k % 2 ? 1 : -1) * W * (0.06 + 0.22 * ph) - W * 0.08, by = H / 2 + (k < 2 ? -1 : 1) * H * (0.08 + 0.18 * ph) - H * 0.1;
        x.fillStyle = faC(c, 0.22 + k * 0.06); x.fillRect(bx, by, W * 0.16, H * 0.2); }
      break;
    case "rays":         // rays turning like a dial
      x.save(); x.translate(W / 2, H / 2); x.rotate(t * 0.5);
      for (k = 0; k < 10; k++) { x.rotate(0.628); x.fillStyle = faC(c, k % 2 ? 0.14 : 0.3); x.beginPath(); x.moveTo(0, 0); x.lineTo(W, -H * 0.12); x.lineTo(W, H * 0.12); x.fill(); }
      x.restore();
      break;
    case "waves":            // waves of different lengths
      for (k = 0; k < 4; k++) { x.strokeStyle = faC(c, 0.4 - k * 0.07); x.lineWidth = H * 0.03; x.beginPath();
        for (px = 0; px <= W; px += W / 30) { py = H * (0.25 + k * 0.17) + Math.sin(px / W * (4 + k * 2) - t * (1.5 + k * 0.4)) * H * 0.06; if (px === 0) x.moveTo(px, py); else x.lineTo(px, py); }
        x.stroke(); }
      break;
    case "scan":          // a scan line moving down over soft lines
      x.fillStyle = faC(c, 0.1); for (py = 0; py < H; py += H / 14) x.fillRect(0, py, W, H * 0.03);
      py = (t * H * 0.35) % (H * 1.3) - H * 0.15; g = x.createLinearGradient(0, py - H * 0.15, 0, py + H * 0.15);
      g.addColorStop(0, faC(c, 0)); g.addColorStop(0.5, faC(c, 0.5)); g.addColorStop(1, faC(c, 0)); x.fillStyle = g; x.fillRect(0, py - H * 0.15, W, H * 0.3);
      break;
    case "sweep":      // a glow sweeping across, play button breathing
      px = ((t * 0.3) % 1.4 - 0.2) * W; g = x.createLinearGradient(px - W * 0.25, 0, px + W * 0.25, 0);
      g.addColorStop(0, faC(c, 0)); g.addColorStop(0.5, faC(c, 0.35)); g.addColorStop(1, faC(c, 0)); x.fillStyle = g; x.fillRect(0, 0, W, H);
      break;
    case "notes":          // notes drifting upwards
      for (i = 0; i < 7; i++) { py = H * (1.1 - ((b[i].y + t * (0.08 + b[i].v * 0.08)) % 1.2)); px = W * b[i].x + Math.sin(t + b[i].p) * W * 0.04;
        x.fillStyle = faC(c, 0.45); x.beginPath(); x.ellipse(px, py, H * 0.05, H * 0.038, -0.4, 0, 6.283); x.fill();
        x.strokeStyle = faC(c, 0.45); x.lineWidth = H * 0.015; x.beginPath(); x.moveTo(px + H * 0.045, py); x.lineTo(px + H * 0.045, py - H * 0.14); x.stroke(); }
      break;
    case "wave":       // a sound wave scrolling
      x.strokeStyle = faC(c, 0.5); x.lineWidth = H * 0.025;
      for (px = W * 0.04; px < W; px += W * 0.045) { var amp = H * 0.32 * Math.abs(Math.sin(px / W * 9 - t * 2.2)) * (0.4 + 0.6 * Math.abs(Math.sin(px / W * 3 + t * 0.6)));
        x.beginPath(); x.moveTo(px, H / 2 - amp); x.lineTo(px, H / 2 + amp); x.stroke(); }
      break;
    case "record":      // a record turning
      spin(W / 2, H / 2, H * 0.38, t * 2);
      break;
    case "stars":        // a field of stars drifting by, near ones faster
      for (i = 0; i < 34; i++) { px = ((b[i].x + t * (0.01 + b[i].s * 0.05)) % 1) * W; x.fillStyle = faC(i % 3 ? [255, 255, 255] : c, 0.25 + 0.6 * Math.abs(Math.sin(t * (1 + b[i].v) + b[i].p)));
        x.beginPath(); x.arc(px, H * b[i].y, H * (0.008 + b[i].s * 0.016), 0, 6.283); x.fill(); }
      break;
    case "pixels":       // a pixel tank and a flying robot taking shots at each other
      var u = Math.max(2, Math.round(H * 0.035)), draw = function (rows, ox, oy, al) { x.fillStyle = faC(c, al); rows.forEach(function (row, j) { for (var q = 0; q < row.length; q++) if (row[q] === "#") x.fillRect(Math.round(ox + q * u), Math.round(oy + j * u), u, u); }); };
      var tx = W * (0.5 + 0.42 * Math.sin(t * 0.35)), bx = W * (0.5 + 0.4 * Math.sin(t * 0.6 + 2)), by = H * (0.16 + 0.05 * Math.sin(t * 2));
      for (i = 0; i < 14; i++) { x.fillStyle = faC(c, 0.15 + 0.25 * b[i].s); x.fillRect(b[i].x * W, (b[i].y * H + t * 8 * (1 + b[i].v)) % H, u * 0.6, u * 0.6); }
      draw(["...#...", "...#...", ".#####.", "#######", "#.#.#.#"], tx - u * 3.5, H - u * 6, 0.6);
      draw(Math.floor(t * 2.5) % 2 ? [".#####.", "##.#.##", "#######", ".#.#.#.", "#.....#"] : [".#####.", "##.#.##", "#######", ".#.#.#.", ".#...#."], bx - u * 3.5, by, 0.6);
      ph = (t * 0.8) % 1; x.fillStyle = "rgba(255,229,59,.8)"; x.fillRect(tx - u / 2 + (bx - tx) * ph, H - u * 6 - (H - u * 11 - by) * ph, u, u * 2);
      if (ph < 0.3) for (i = 0; i < 10; i++) { x.fillStyle = i % 2 ? "rgba(255,229,59," + (0.8 - ph * 2.6) + ")" : faC(c, 0.8 - ph * 2.6); x.fillRect(bx + Math.cos(b[i].p) * ph * H * b[i].v * 1.6, by + u * 3 + Math.sin(b[i].p) * ph * H * b[i].v * 1.6, u, u); }
      break;
    case "bubbles":      // bubbles wobbling up
      for (i = 0; i < 14; i++) { py = H * (1.15 - ((b[i].y + t * (0.06 + b[i].v * 0.1)) % 1.3)); px = W * b[i].x + Math.sin(t * 1.5 + b[i].p) * W * 0.03; r = H * (0.03 + b[i].s * 0.07);
        x.strokeStyle = faC(c, 0.6); x.fillStyle = faC(c, 0.14); x.lineWidth = H * 0.012; x.beginPath(); x.arc(px, py, r, 0, 6.283); x.fill(); x.stroke(); }
      break;
    case "pulse":        // a heartbeat line running across
      x.strokeStyle = faC(c, 0.75); x.lineWidth = H * 0.025; x.beginPath();
      for (px = 0; px <= W; px += 2) { var beat = ((px / W * 2 - t * 0.5) % 1 + 1) % 1; py = H * 0.6 - (beat > 0.4 && beat < 0.6 ? Math.sin((beat - 0.4) * 31.4) * H * 0.3 * (1 - Math.abs(beat - 0.5) * 6) : 0); if (px) x.lineTo(px, py); else x.moveTo(px, py); }
      x.stroke();
      break;
    case "confetti":     // little squares tumbling down
      for (i = 0; i < 26; i++) { py = H * (((b[i].y + t * (0.08 + b[i].v * 0.12)) % 1.2) - 0.1); px = W * b[i].x + Math.sin(t + b[i].p) * W * 0.03; x.save(); x.translate(px, py); x.rotate(t * (1 + b[i].s * 2) + b[i].p);
        x.fillStyle = faC(i % 4 ? c : [255, 255, 255], 0.5); x.fillRect(-H * 0.03, -H * 0.015, H * 0.06, H * 0.03); x.restore(); }
      break;
    case "embers":       // sparks rising from a warm glow
      g = x.createLinearGradient(0, H * 0.4, 0, H); g.addColorStop(0, faC(c, 0)); g.addColorStop(1, faC(c, 0.35 + 0.08 * Math.sin(t * 5))); x.fillStyle = g; x.fillRect(0, 0, W, H);
      for (i = 0; i < 26; i++) { ph = (b[i].y + t * (0.15 + b[i].v * 0.2)) % 1; x.fillStyle = faC(c, (1 - ph) * 0.9); x.beginPath(); x.arc(W * b[i].x + Math.sin(t * 2 + b[i].p) * W * 0.03 * ph, H * (1 - ph), H * 0.018 * (1.3 - ph), 0, 6.283); x.fill(); }
      break;
    default:
      g = x.createRadialGradient(W * (0.5 + 0.3 * Math.sin(t * 0.5)), H / 2, 2, W / 2, H / 2, H); g.addColorStop(0, faC(c, 0.3)); g.addColorStop(1, faC(c, 0));
      x.fillStyle = g; x.fillRect(0, 0, W, H);
  }
  x.globalAlpha = 1;
  function spin(cx, cy, rr, ang) {
    x.fillStyle = "#0B0D12"; x.beginPath(); x.arc(cx, cy, rr, 0, 6.283); x.fill();
    x.strokeStyle = faC(c, 0.25); x.lineWidth = 1; for (var q = 0.4; q < 1; q += 0.12) { x.beginPath(); x.arc(cx, cy, rr * q, 0, 6.283); x.stroke(); }
    x.strokeStyle = faC(c, 0.6); x.lineWidth = rr * 0.08; x.beginPath(); x.arc(cx, cy, rr * 0.75, ang, ang + 0.9); x.stroke();
    x.fillStyle = faC(c, 0.7); x.beginPath(); x.arc(cx, cy, rr * 0.24, 0, 6.283); x.fill();
  }
}

var ART_NAMES = [["radio", "Radio waves"], ["bars", "Sound bars"], ["notes", "Notes"], ["wave", "Sound wave"], ["record", "Record"], ["film", "Film strip"], ["spots", "Spotlights"], ["sweep", "Sweep"], ["globe", "Globe"], ["grid", "Neon grid"], ["pixels", "Pixel battle"], ["aurora", "Aurora"], ["waves", "Waves"], ["stars", "Stars"], ["bubbles", "Bubbles"], ["embers", "Embers"], ["confetti", "Confetti"], ["bounce", "Bouncing"], ["squares", "Squares"], ["blocks", "Blocks"], ["rays", "Rays"], ["rings", "Rings"], ["scan", "Scan line"], ["pulse", "Heartbeat"]];
var ART_W = 240, ART_H = 150, arts = { home: [], group: [], look: [] }, artLast = 0, artGap = 0, artSeen = { at: 0, on: true };
/* gives every [data-art] button inside a box its own little canvas; the value is "picture|colour" */
function startArt(where, box) {
  arts[where] = [].map.call(box.querySelectorAll("[data-art]"), function (b, i) {
    b.insertAdjacentHTML("afterbegin", '<canvas class="art" width="' + ART_W + '" height="' + ART_H + '" aria-hidden="true"></canvas>');
    return artMake(b.firstChild.getContext("2d"), b.getAttribute("data-art"), i);
  });
}
function artFrame(ts) {
  requestAnimationFrame(artFrame);
  if (ts - artLast < artGap - 4) return;
  var dt = Math.min(0.1, (ts - artLast) / 1000), open = document.querySelector(".screen.open"); artLast = ts;
  if (standby.on || (open && !arts[open.id])) return;                // nothing to see: rest
  if (Date.now() - artSeen.at > 700) { artSeen.at = Date.now(); artSeen.on = !Native || Native.inFront(); }
  if (!artSeen.on) return;
  var began = performance.now(), list = arts[open ? open.id : "home"];
  for (var i = 0; i < list.length; i++) drawArt(list[i], dt);
  var took = performance.now() - began;                                   // ease off if this is hard work
  if (took > 12 && artGap < 66) artGap += 16; else if (took < 6 && artGap > 30) artGap -= 16; else if (!artGap) artGap = 33;
}

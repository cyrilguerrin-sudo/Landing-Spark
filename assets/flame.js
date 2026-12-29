// La flamme de Spark, la même que dans l'app (GuardianDrawing.kt / SparkGuardian.swift) :
// gelée en trois couches qui ondulent, bords laiteux, joues roses ; elle flotte, respire et cligne.
// SparkFlame(canvas, { size, pull, talking }) ; un tap la fait sourire (onPoke) ; talking() vrai = sa bouche bouge. Avec « pull », elle vit en bas
// de la page : tirer vers le haut la fait sortir en s'étirant, elle redescend en ressort au lâcher.
window.SparkFlame = function (canvas, options) {
  var ctx = canvas.getContext("2d");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TOP = "#FFE7A8", MID = "#FF9A3C", BOTTOM = "#EE4A16", CORE = "#FFE08A", INK = "#7A1A06", CHEEK = "#FF6F91", TONGUE = "#FF6B8B";
  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }

  var size, W, H, dpr, rest;
  function layout() {
    size = options.size();
    W = size * 1.6;
    H = size * (options.pull ? 1.95 : 1.4);   // place pour la lueur, et pour qu'elle sorte quand on tire
    rest = H - size * 0.18;                   // sa base, au-dessus de son ombre
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px"; canvas.style.height = H + "px";
    canvas.parentElement.style.height = size * 1.26 + "px";
  }

  // Silhouette « feu de camp » (GuardianFlameShape).
  function flamePath(x0, y0, w, h, t, flicker, phase) {
    function px(x) { return x0 + x * w; }
    function py(y) { return y0 + y * h; }
    function wave(speed, offset, amount) {
      return (Math.sin(t * speed + offset + phase) + 0.3 * Math.sin(t * speed * 2.2 + offset)) * amount * flicker;
    }
    var mx = 0.46 + wave(2.5, 0, 0.03), my = wave(3, 1, 0.03);
    var lx = 0.1 + wave(2.8, 2, 0.02), ly = 0.36 + wave(3.4, 3, 0.025);
    var rx = 0.86 + wave(2.6, 4, 0.02), ry = 0.28 + wave(3.2, 5, 0.025);
    var p = new Path2D();
    p.moveTo(px(0.5), py(1));
    p.bezierCurveTo(px(0.2), py(1), px(0.02), py(0.88), px(0.02), py(0.72));
    p.bezierCurveTo(px(0.02), py(0.56), px(lx - 0.06), py(ly + 0.1), px(lx), py(ly));
    p.bezierCurveTo(px(lx + 0.05), py(ly - 0.02), px(0.2), py(0.33), px(0.25), py(0.32));
    p.bezierCurveTo(px(0.27), py(0.18), px(mx - 0.1), py(my + 0.07), px(mx), py(my));
    p.bezierCurveTo(px(mx + 0.1), py(my + 0.05), px(0.66), py(0.15), px(0.7), py(0.25));
    p.bezierCurveTo(px(0.74), py(0.3), px(rx - 0.06), py(ry + 0.02), px(rx), py(ry));
    p.bezierCurveTo(px(rx + 0.08), py(ry + 0.12), px(0.99), py(0.58), px(0.98), py(0.72));
    p.bezierCurveTo(px(0.98), py(0.9), px(0.8), py(1), px(0.5), py(1));
    p.closePath();
    return p;
  }
  function vertical(y0, y1, stops) {
    var g = ctx.createLinearGradient(0, y0, 0, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }
  // Bord lumineux qui s'estompe vers l'intérieur : des traits superposés.
  function softEdge(path, alpha, width) {
    var steps = 12;
    ctx.save(); ctx.clip(path);
    ctx.strokeStyle = "rgba(255,255,255," + (1 - Math.pow(1 - alpha, 1 / steps)) + ")";
    for (var i = 1; i <= steps; i++) { ctx.lineWidth = width * 2 * i / steps; ctx.stroke(path); }
    ctx.restore();
  }
  function jelly(cx, bottom, t, flicker) {
    var h = size, w = h * 0.82, x = cx - w / 2, y = bottom - h;
    var outer = flamePath(x, y, w, h, t, flicker, 0);
    ctx.fillStyle = vertical(y, bottom, [[0, rgba(TOP, 0.55)], [0.55, rgba(MID, 0.5)], [1, rgba(BOTTOM, 0.7)]]);
    ctx.fill(outer);
    softEdge(outer, 0.85, h * 0.05);

    var mw = w * 0.76, mh = h * 0.76, my = y + h - mh - h * 0.04;
    var middle = flamePath(cx - mw / 2, my, mw, mh, t, flicker, 1.2);
    ctx.fillStyle = vertical(my, my + mh, [[0, rgba(MID, 0.85)], [1, rgba(BOTTOM, 0.9)]]);
    ctx.fill(middle);
    softEdge(middle, 0.55, h * 0.03);

    var cw = w * 0.54, ch = h * 0.52, cy = y + h - ch - h * 0.07;
    var g = ctx.createRadialGradient(cx, cy + ch * 0.75, 0, cx, cy + ch * 0.75, h * 0.34);
    g.addColorStop(0, CORE); g.addColorStop(0.5, rgba(CORE, 0.85)); g.addColorStop(1, rgba(MID, 0.6));
    ctx.fillStyle = g;
    ctx.fill(flamePath(cx - cw / 2, cy, cw, ch, t, flicker * 0.6, 2.4));

    ctx.strokeStyle = rgba(BOTTOM, 0.3); ctx.lineWidth = Math.max(1, h * 0.004);
    ctx.stroke(outer);
  }

  function oval(color, x, y, w, h) {
    ctx.beginPath(); ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fillStyle = color; ctx.fill();
  }
  function arc(x, y, w, h, upward, width) {
    var yy = upward ? y + h / 2 : y - h / 2;
    ctx.beginPath(); ctx.moveTo(x - w / 2, yy);
    ctx.quadraticCurveTo(x, upward ? y - h * 1.5 : y + h * 1.5, x + w / 2, yy);
    ctx.lineWidth = width; ctx.lineCap = "round"; ctx.strokeStyle = INK; ctx.stroke();
  }
  function face(cx, bottom, t, motion) {
    var h = size, x = cx + Math.sin(t * 0.6) * h * 0.01 * motion;
    var eyeY = bottom - h * 0.345, mouthY = bottom - h * 0.262;
    var blink = !reduceMotion && t % 4 < 0.13 ? 0.1 : 1;
    [-1, 1].forEach(function (side) {
      ctx.save();
      ctx.translate(x + side * h * 0.135, eyeY + h * 0.065); ctx.scale(1, 0.55);
      var c = ctx.createRadialGradient(0, 0, 0, 0, 0, h * 0.045);
      c.addColorStop(0, rgba(CHEEK, 0.4)); c.addColorStop(0.55, rgba(CHEEK, 0.3)); c.addColorStop(1, rgba(CHEEK, 0));
      ctx.fillStyle = c; ctx.fillRect(-h * 0.05, -h * 0.05, h * 0.1, h * 0.1);
      ctx.restore();
      var ex = x + side * h * 0.0875;
      if (mood === "joyful") { arc(ex, eyeY, h * 0.07, h * 0.03, true, h * 0.02); return; }
      if (mood === "amazed") oval(INK, ex, eyeY, h * 0.077, h * 0.099 * blink);
      else oval(INK, ex, eyeY, h * 0.055, h * 0.08 * blink);
      if (blink === 1) oval("rgba(255,255,255,0.9)", ex - h * 0.0085, eyeY - h * 0.019, h * 0.018, h * 0.018);
    });
    if (mood === "joyful") {
      var mw = h * 0.11, mh = h * 0.07, top = mouthY - mh / 2 + h * 0.005, p = new Path2D();
      p.moveTo(x - mw / 2, top); p.lineTo(x + mw / 2, top);
      p.bezierCurveTo(x + mw / 2, top + mh * 1.3, x - mw / 2, top + mh * 1.3, x - mw / 2, top); p.closePath();
      ctx.save(); ctx.fillStyle = INK; ctx.fill(p); ctx.clip(p);
      oval(TONGUE, x, top + mh * 0.86, h * 0.055, h * 0.03); ctx.restore();
    } else if (mood === "amazed") oval(INK, x, mouthY + h * 0.01, h * 0.045, h * 0.055);
    else if (options.talking && options.talking() && !reduceMotion) oval(INK, x, mouthY + h * 0.005, h * 0.05, h * (0.018 + 0.03 * Math.abs(Math.sin(t * 11))));
    else arc(x, mouthY, h * 0.055, h * 0.02, false, h * 0.016);
  }
  function glow(x, y, r, stops, squash) {
    ctx.save(); ctx.translate(x, y); ctx.scale(1, squash);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2); ctx.restore();
  }

  // État : humeur, tap (écrasement), tirage (ressort).
  var mood = "happy", moodUntil = 0, squish = 0, squishV = 0, pull = 0, pullV = 0, pulling = false;
  function setMood(m, ms) { mood = m; moodUntil = ms ? performance.now() + ms : 0; }
  function spring(x, v, dt) { v += (-170 * x - 16 * v) * dt; return [x + v * dt, v]; }

  var last = performance.now(), visible = true, running = false;
  function frame(now) {
    running = false;
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var t = reduceMotion ? 0 : now / 1000, motion = reduceMotion ? 0 : 1;
    if (moodUntil && now > moodUntil) { mood = pulling ? "amazed" : "happy"; moodUntil = 0; }
    if (!pulling) { var p = spring(pull, pullV, dt); pull = p[0]; pullV = p[1]; }
    var q = spring(squish, squishV, dt); squish = q[0]; squishV = q[1];

    var float = Math.sin(t * 1.7) * motion, lift = Math.max(0, pull), stretch = lift / size;
    var cx = W / 2, bottom = rest - size * 0.05 * (float + 1) / 2 - lift * 0.55;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    glow(cx, bottom - size * 0.45, size * 0.72 * (1 + Math.sin(t * 1.4) * 0.05 * motion),
      [[0.14, rgba(MID, 0.4)], [0.57, rgba(BOTTOM, 0.16)], [1, rgba(BOTTOM, 0)]], 1);
    glow(cx, rest + size * 0.06, size * 0.31 * (1 - float * 0.08), [[0, rgba(BOTTOM, 0.4)], [0.5, rgba(BOTTOM, 0.25)], [1, rgba(BOTTOM, 0)]], 0.2);

    ctx.save();
    ctx.translate(cx, bottom);
    ctx.scale((1 - Math.sin(t * 2.2) * 0.015 * motion) * (1 - stretch * 0.12) * (1 + squish * 0.12),
              (1 + Math.sin(t * 2.2) * 0.025 * motion) * (1 + stretch * 0.3) * (1 - squish * 0.15));
    ctx.translate(-cx, -bottom);
    jelly(cx, bottom, t, motion * (mood === "joyful" ? 1.4 : 1));
    face(cx, bottom, t, motion);
    ctx.restore();
    if (visible && (!reduceMotion || pulling || Math.abs(pull) > 0.3 || Math.abs(squish) > 0.01 || moodUntil)) tick();
  }
  function tick() { if (!running) { running = true; requestAnimationFrame(frame); } }

  layout(); tick();
  window.addEventListener("resize", function () { layout(); tick(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[entries.length - 1].isIntersecting || pulling;
      if (visible) { last = performance.now(); tick(); }
    }).observe(canvas);
  }

  canvas.addEventListener("click", function () {
    squish = 1; squishV = 0; setMood("joyful", 1400);
    if (navigator.vibrate) navigator.vibrate(10);
    if (options.onPoke) options.onPoke();
    tick();
  });
  if (!options.pull) return;

  // Tirer tout en bas de la page (le rebond natif est coupé en CSS).
  function atBottom() { return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2; }
  var lastY = null, raw = 0;
  window.addEventListener("touchstart", function (e) {
    if (e.touches.length === 1) { lastY = e.touches[0].clientY; raw = Math.max(0, pull); }
  }, { passive: true });
  window.addEventListener("touchmove", function (e) {
    if (lastY === null || e.touches.length !== 1) return;
    var y = e.touches[0].clientY, dy = y - lastY; lastY = y;
    if (!pulling && !(dy < 0 && atBottom())) return;
    raw = Math.max(0, raw - dy); pulling = raw > 0;
    if (pulling) {
      e.preventDefault();
      var max = size * 0.55; pull = max * (1 - Math.exp(-raw / max)); pullV = 0;
      if (mood !== "joyful") mood = "amazed";
      visible = true; tick();
    } else if (mood === "amazed") mood = "happy";
  }, { passive: false });
  function release() {
    lastY = null; raw = 0;
    if (!pulling) return;
    pulling = false;
    // Relâchée après un bon tirage : elle est toute contente.
    if (pull > size * 0.12) { setMood("joyful", 1200); if (navigator.vibrate) navigator.vibrate(12); } else setMood("happy");
    tick();
  }
  window.addEventListener("touchend", release, { passive: true });
  window.addEventListener("touchcancel", release, { passive: true });
};

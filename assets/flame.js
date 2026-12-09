// La flamme de Spark, dessinée comme dans l'app (SparkGuardian.swift + GuardianFlameShape.swift) :
// trois couches qui ondulent, liseré lumineux, halo, elle flotte, respire et cligne des yeux.
// Un tap la fait sourire. Tirer la page vers le haut tout en bas la fait sortir (façon Snapchat),
// tirer vers le bas tout en haut fait glisser la page sur du noir uni ; elle revient en ressort au lâcher.
(function () {
  var canvas = document.getElementById("flame");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var page = document.getElementById("page");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var C = {
    deep: "#7A0A1E", red: "#D3192F", ember: "#F04227", flame: "#FF5A1F",
    amber: "#FF861D", gold: "#FFB21A", core: "#FFD66B"
  };
  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }

  // Taille : 420 comme sur Home, plus petite sur un écran étroit ou court.
  var size, W, H, dpr, baseY;
  function layout() {
    size = Math.max(240, Math.min(420, window.innerWidth * 0.86, window.innerHeight * 0.5));
    W = size * 1.6;
    H = size * 1.9; // place au-dessus pour qu'elle sorte quand on tire
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    // Bas de la flamme un peu sous le bord : elle sort la tête du bas.
    baseY = H + size * 0.1;
    canvas.parentElement.style.height = size * 1.02 + "px";
  }

  // Silhouette « feu de camp » (mêmes points que GuardianFlameShape).
  function flamePath(x0, y0, w, h, t, flicker, phase) {
    function px(x) { return x0 + x * w; }
    function py(y) { return y0 + y * h; }
    function wave(speed, offset, amount) {
      return (Math.sin(t * speed + offset + phase) + 0.3 * Math.sin(t * speed * 2.2 + offset)) * amount * flicker;
    }
    var mx = 0.46 + wave(2.5, 0, 0.03), my = 0 + wave(3, 1, 0.03);
    var lx = 0.1 + wave(2.8, 2, 0.02), ly = 0.36 + wave(3.4, 3, 0.025);
    var rx = 0.86 + wave(2.6, 4, 0.02), ry = 0.28 + wave(3.2, 5, 0.025);
    ctx.beginPath();
    ctx.moveTo(px(0.5), py(1));
    ctx.bezierCurveTo(px(0.2), py(1), px(0.02), py(0.88), px(0.02), py(0.72));
    ctx.bezierCurveTo(px(0.02), py(0.56), px(lx - 0.06), py(ly + 0.1), px(lx), py(ly));
    ctx.bezierCurveTo(px(lx + 0.05), py(ly - 0.02), px(0.2), py(0.33), px(0.25), py(0.32));
    ctx.bezierCurveTo(px(0.27), py(0.18), px(mx - 0.1), py(my + 0.07), px(mx), py(my));
    ctx.bezierCurveTo(px(mx + 0.1), py(my + 0.05), px(0.66), py(0.15), px(0.7), py(0.25));
    ctx.bezierCurveTo(px(0.74), py(0.3), px(rx - 0.06), py(ry + 0.02), px(rx), py(ry));
    ctx.bezierCurveTo(px(rx + 0.08), py(ry + 0.12), px(0.99), py(0.58), px(0.98), py(0.72));
    ctx.bezierCurveTo(px(0.98), py(0.9), px(0.8), py(1), px(0.5), py(1));
    ctx.closePath();
  }

  // Une couche : dégradé vertical, liseré clair en haut à droite, ombre douce en bas.
  function layer(cx, bottom, t, motion, phase, colors, sx, sy) {
    var w = size * 0.82 * sx, h = size * sy, x0 = cx - w / 2, y0 = bottom - h;
    flamePath(x0, y0, w, h, t, motion, phase);
    var g = ctx.createLinearGradient(0, y0, 0, bottom);
    g.addColorStop(0, colors[0]); g.addColorStop(1, colors[1]);
    ctx.fillStyle = g;
    ctx.fill();

    ctx.save();
    ctx.clip();
    var rim = ctx.createLinearGradient(x0 + w, y0, x0, bottom);
    rim.addColorStop(0, "rgba(255,255,255,0.7)");
    rim.addColorStop(0.5, "rgba(255,255,255,0.15)");
    rim.addColorStop(1, "rgba(255,255,255,0)");
    ctx.strokeStyle = rim;
    ctx.lineWidth = size * 0.025;
    ctx.stroke();
    var shade = ctx.createLinearGradient(0, y0 + h * 0.6, 0, bottom);
    shade.addColorStop(0, rgba(C.deep, 0));
    shade.addColorStop(1, rgba(C.deep, 0.25));
    ctx.fillStyle = shade;
    ctx.fill();
    ctx.restore();
  }

  function ellipse(x, y, w, h) {
    ctx.beginPath();
    ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
  }

  function arc(x, y, w, h, upward, lineWidth) {
    // Petit arc : vers le bas (sourire) ou vers le haut (^).
    var top = y - h / 2, bot = y + h / 2;
    var yy = upward ? bot : top;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, yy);
    ctx.quadraticCurveTo(x, upward ? top - h : bot + h, x + w / 2, yy);
    ctx.lineWidth = lineWidth;
    ctx.lineCap = "round";
    ctx.strokeStyle = C.deep;
    ctx.stroke();
  }

  function face(cx, bottom, t, motion, mood) {
    var s = size;
    var look = Math.sin(t * 0.6) * s * 0.01 * motion;
    var x = cx + look;
    ctx.fillStyle = C.deep;
    if (mood === "joyful") {
      var ey = bottom - s * 0.365, my = bottom - s * 0.285;
      arc(x - s * 0.095, ey, s * 0.07, s * 0.03, true, s * 0.02);
      arc(x + s * 0.095, ey, s * 0.07, s * 0.03, true, s * 0.02);
      // Bouche grande ouverte, langue rouge.
      var mw = s * 0.11, mh = s * 0.07, mx0 = x - mw / 2, mt = my - mh / 2;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(mx0, mt);
      ctx.lineTo(mx0 + mw, mt);
      ctx.bezierCurveTo(mx0 + mw, mt + mh * 1.3, mx0, mt + mh * 1.3, mx0, mt);
      ctx.closePath();
      ctx.fillStyle = C.deep;
      ctx.fill();
      ctx.clip();
      ellipse(x, mt + mh - s * 0.005 - s * 0.015, s * 0.055, s * 0.03);
      ctx.fillStyle = C.red;
      ctx.fill();
      ctx.restore();
      return;
    }
    var eyeY = bottom - s * 0.34;
    var blink = !reduceMotion && (t % 4) < 0.13 ? 0.1 : 1;
    if (mood === "amazed") {
      [-1, 1].forEach(function (side) {
        var ex = x + side * s * 0.0975, ew = s * 0.075, eh = s * 0.095 * blink;
        ellipse(ex, eyeY, ew, eh); ctx.fillStyle = C.deep; ctx.fill();
        if (blink === 1) {
          ellipse(ex - ew / 2 + s * 0.012 + s * 0.015, eyeY - eh / 2 + s * 0.014 + s * 0.015, s * 0.03, s * 0.03);
          ctx.fillStyle = "#fff"; ctx.fill();
          ellipse(ex + ew / 2 - s * 0.014 - s * 0.007, eyeY + eh / 2 - s * 0.016 - s * 0.007, s * 0.014, s * 0.014);
          ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fill();
        }
      });
      ellipse(x, bottom - s * 0.2775, s * 0.045, s * 0.055);
      ctx.fillStyle = C.deep; ctx.fill();
      return;
    }
    // Content : yeux ovales, petit sourire.
    [-1, 1].forEach(function (side) {
      ellipse(x + side * s * 0.0875, eyeY, s * 0.055, s * 0.08 * blink);
      ctx.fillStyle = C.deep; ctx.fill();
    });
    arc(x, bottom - s * 0.26, s * 0.055, s * 0.02, false, s * 0.016);
  }

  // État : humeur, tap (écrasement), tirage (ressort).
  var mood = "happy", moodUntil = 0;
  var squish = 0, squishV = 0;
  var pull = 0, pullV = 0, pulling = false;   // sortie de la flamme (px)
  var drag = 0, dragV = 0, dragging = false;  // page tirée vers le bas en haut (px)

  function setMood(m, ms) { mood = m; moodUntil = ms ? performance.now() + ms : 0; }

  function spring(x, v, dt) {
    // Ressort amorti vers 0 (rebond léger, comme un spring iOS).
    var k = 170, c = 16;
    v += (-k * x - c * v) * dt;
    return [x + v * dt, v];
  }

  var last = performance.now(), visible = true, running = false;
  function frame(now) {
    running = false;
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    var t = reduceMotion ? 0 : now / 1000;
    var motion = reduceMotion ? 0 : 1;

    if (moodUntil && now > moodUntil) { mood = pulling ? "amazed" : "happy"; moodUntil = 0; }
    if (!pulling) { var p = spring(pull, pullV, dt); pull = p[0]; pullV = p[1]; }
    if (!dragging) { var d = spring(drag, dragV, dt); drag = d[0]; dragV = d[1]; }
    var q = spring(squish, squishV, dt); squish = q[0]; squishV = q[1];
    if (page) page.style.transform = Math.abs(drag) > 0.3 ? "translateY(" + drag.toFixed(1) + "px)" : "";

    var energy = mood === "joyful" ? 1.4 : 1;
    var float = Math.sin(t * 1.7) * motion;
    var floatOffset = -size * 0.05 * (float + 1) / 2;
    var lift = Math.max(0, pull);
    var stretch = lift / size;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    var cx = W / 2;
    var bottom = baseY + floatOffset - lift * 0.55; // bas de la flamme (un peu sous le bord)
    var center = bottom - size * 0.5;

    // Halo.
    var hs = 1 + Math.sin(t * 1.4) * 0.06 * motion;
    var hr = size * 0.72 * hs, hy = center + size * 0.05 - floatOffset;
    var halo = ctx.createRadialGradient(cx, hy, size * 0.1 * hs, cx, hy, hr);
    halo.addColorStop(0, rgba(C.gold, 0.5));
    halo.addColorStop(0.45, rgba(C.flame, 0.3));
    halo.addColorStop(0.75, rgba(C.red, 0.1));
    halo.addColorStop(1, rgba(C.red, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(cx - hr, hy - hr, hr * 2, hr * 2);

    // Flamme : respire (ancre en bas), s'étire quand on la tire, s'écrase au tap.
    var sx = (1 - Math.sin(t * 2.2) * 0.015 * motion) * (1 - stretch * 0.12) * (1 + squish * 0.12);
    var sy = (1 + Math.sin(t * 2.2) * 0.025 * motion) * (1 + stretch * 0.3) * (1 - squish * 0.15);
    ctx.save();
    ctx.translate(cx, bottom);
    ctx.scale(sx, sy);
    ctx.translate(-cx, -bottom);
    var m = motion * energy;
    layer(cx, bottom, t, m, 0, [C.red, C.ember], 1, 1);
    layer(cx, bottom - size * 0.05, t, m, 1.2, [C.flame, C.amber], 0.8, 0.8);
    layer(cx, bottom - size * 0.09, t, m * 0.6, 2.4, [C.gold, C.core], 0.64, 0.6);
    face(cx, bottom, t, m, mood);
    ctx.restore();

    if (visible && (!reduceMotion || pulling || dragging || Math.abs(pull) > 0.3 || Math.abs(drag) > 0.3 || Math.abs(squish) > 0.01)) tick();
  }
  function tick() { if (!running) { running = true; requestAnimationFrame(frame); } }

  layout();
  tick();
  window.addEventListener("resize", function () { layout(); tick(); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting || pulling || dragging;
      if (visible) { last = performance.now(); tick(); }
    }).observe(canvas);
  }

  // Tap : elle sourit et s'écrase un peu, comme une gelée.
  function poke() {
    squish = 1; squishV = 0;
    setMood("joyful", 1400);
    if (navigator.vibrate) navigator.vibrate(10);
    tick();
  }
  canvas.addEventListener("click", function (e) {
    var r = canvas.getBoundingClientRect();
    var x = e.clientX - r.left, y = e.clientY - r.top;
    if (Math.abs(x - W / 2) < size * 0.45 && y > H - size * 1.1) poke();
  });

  // Tirer aux bords de la page (le rebond natif est coupé en CSS : overscroll-behavior none).
  function atTop() { return window.scrollY <= 0; }
  function atBottom() { return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2; }
  function resist(x, max) { return max * (1 - Math.exp(-x / max)); }

  var lastY = null, rawPull = 0, rawDrag = 0;
  window.addEventListener("touchstart", function (e) {
    if (e.touches.length !== 1) return;
    lastY = e.touches[0].clientY;
    rawPull = Math.max(0, pull); rawDrag = Math.max(0, drag);
  }, { passive: true });

  window.addEventListener("touchmove", function (e) {
    if (lastY === null || e.touches.length !== 1) return;
    var y = e.touches[0].clientY, dy = y - lastY;
    lastY = y;

    if ((pulling || (dy < 0 && atBottom())) && !dragging) {
      rawPull = Math.max(0, rawPull - dy);
      pulling = rawPull > 0;
      if (pulling) {
        e.preventDefault();
        pull = resist(rawPull, size * 0.55); pullV = 0;
        if (mood !== "joyful") mood = "amazed";
        visible = true; tick();
      } else if (mood === "amazed") { mood = "happy"; }
      return;
    }
    if (dragging || (dy > 0 && atTop())) {
      rawDrag = Math.max(0, rawDrag + dy);
      dragging = rawDrag > 0;
      if (dragging) {
        e.preventDefault();
        drag = resist(rawDrag, 130); dragV = 0;
        tick();
      }
    }
  }, { passive: false });

  function release() {
    lastY = null;
    if (pulling) {
      pulling = false;
      // Relâchée après un bon tirage : elle est toute contente.
      if (pull > size * 0.12) { setMood("joyful", 1200); if (navigator.vibrate) navigator.vibrate(12); }
      else setMood("happy");
    }
    dragging = false;
    rawPull = rawDrag = 0;
    tick();
  }
  window.addEventListener("touchend", release, { passive: true });
  window.addEventListener("touchcancel", release, { passive: true });
})();

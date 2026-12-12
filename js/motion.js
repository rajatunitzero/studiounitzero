/* Studio Unit Zero — motion layer for Home + Contact. No dependencies. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var raf = window.requestAnimationFrame;

  /* scroll-scrubbed word reveal (words light up as the block crosses the screen) */
  document.querySelectorAll("[data-scrub]").forEach(function (el) {
    var words = el.textContent.trim().split(/\s+/);
    el.setAttribute("aria-label", el.textContent.trim());
    el.innerHTML = words.map(function (w) {
      return '<span class="w" aria-hidden="true">' + w + "</span>";
    }).join(" ");
    var spans = el.querySelectorAll(".w");
    if (reduce) { spans.forEach(function (s) { s.classList.add("on"); }); return; }
    var ticking = false;
    var update = function () {
      ticking = false;
      var r = el.getBoundingClientRect(), vh = window.innerHeight;
      var p = (vh * 0.85 - r.top) / (vh * 0.55 + r.height * 0.6);
      p = Math.max(0, Math.min(1, p));
      var n = Math.round(p * spans.length);
      spans.forEach(function (s, i) { s.classList.toggle("on", i < n); });
    };
    var on = function () { if (!ticking) { ticking = true; raf(update); } };
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    update();
  });

  /* in-view triggers for the new elements */
  var targets = document.querySelectorAll(".marker, .unveil, [data-stagger], .page-head__title");
  if (reduce || !("IntersectionObserver" in window)) {
    targets.forEach(function (t) { t.classList.add("is-in"); });
  } else {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting) { (e.target.__t || e.target).classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.1 });
    targets.forEach(function (t) {
      /* a clipped element never reports as visible, so watch its parent */
      var w = t.classList.contains("unveil") ? t.parentElement : t;
      w.__t = t;
      io.observe(w);
    });
  }

  /* gentle parallax on the contact picture */
  var par = document.querySelector("[data-parallax] img");
  if (par && !reduce) {
    var box = par.parentElement, tick = false;
    var run = function () {
      tick = false;
      var r = box.getBoundingClientRect(), vh = window.innerHeight;
      if (r.bottom < -50 || r.top > vh + 50) return;
      var c = (r.top + r.height / 2 - vh / 2) / vh;
      par.style.setProperty("--y", (c * -28).toFixed(1) + "px");
      par.style.setProperty("--s", "1.1");
    };
    var go = function () { if (!tick) { tick = true; raf(run); } };
    window.addEventListener("scroll", go, { passive: true });
    window.addEventListener("resize", go);
    run();
  }
})();

/* ═══ Home — extra animation layer ═══════════════════════════════════════ */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var home = document.querySelector("[data-cover]");
  if (!home) return;
  var raf = window.requestAnimationFrame;
  var word = home.querySelector(".cover-word");

  /* loader curtain, once per browser session */
  var seen = false;
  try { seen = sessionStorage.getItem("suz-intro") === "1"; sessionStorage.setItem("suz-intro", "1"); } catch (e) {}
  var reveal = function () { if (word) word.classList.add("go"); };
  if (reduce || seen) { reveal(); }
  else {
    var ld = document.createElement("div");
    ld.className = "loader";
    ld.innerHTML = '<div class="loader__in"><img src="img/brand/logo.png" alt="" width="1080" height="206"><div class="loader__bar"></div><div class="loader__n">000</div></div>';
    document.body.appendChild(ld);
    var n = ld.querySelector(".loader__n"), t0 = performance.now(), D = 1300;
    var step = function (t) {
      var p = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - p, 3);
      n.textContent = ("00" + Math.round(e * 100)).slice(-3);
      ld.style.setProperty("--p", e);
      if (p < 1) raf(step);
      else { ld.classList.add("out"); setTimeout(reveal, 350); setTimeout(function () { ld.remove(); }, 1000); }
    };
    raf(step);
  }

  /* scroll progress + cover fade */
  var bar = document.createElement("div"); bar.className = "progress"; document.body.appendChild(bar);
  var ui = home.querySelectorAll(".cover-word, .cover-ui");
  var hs = document.querySelector("[data-hs]"), track = document.querySelector("[data-hs-track]");
  var bw = document.querySelector("[data-bigword]"), bws = bw && bw.firstElementChild;
  var pinned = false, travel = 0;

  var layout = function () {
    if (!hs) return;
    pinned = !reduce && window.innerWidth >= 900 && window.matchMedia("(pointer: fine)").matches;
    hs.classList.toggle("hs--pinned", pinned);
    track.style.transform = "";
    if (pinned) {
      travel = Math.max(0, track.scrollWidth - window.innerWidth + 40);
      hs.style.setProperty("--hs-h", (travel + window.innerHeight) + "px");
    }
  };
  var fit = function () { /* keep the giant word inside the screen at full tracking */
    if (!bws) return;
    bws.style.setProperty("--bw", "0em");
  };

  var tick = false;
  var frame = function () {
    tick = false;
    var y = window.scrollY, vh = window.innerHeight;
    var max = document.documentElement.scrollHeight - vh;
    bar.style.transform = "scaleX(" + (max > 0 ? y / max : 0) + ")";
    if (!reduce) {
      var f = Math.max(0, 1 - y / (vh * 0.7));
      ui.forEach(function (el) { el.style.opacity = f; el.style.transform = "translateY(" + ((1 - f) * -30) + "px)"; });
      if (pinned) {
        var r = hs.getBoundingClientRect();
        var p = Math.max(0, Math.min(1, -r.top / (hs.offsetHeight - vh)));
        track.style.transform = "translate3d(" + (-p * travel) + "px,0,0)";
      }
      if (bw) {
        var b = bw.getBoundingClientRect();
        var q = Math.max(0, Math.min(1, (vh - b.top) / (vh * 0.9)));
        /* tracking collapses from wide to tight as the word scrolls in */
        bws.style.setProperty("--bw", ((1 - q) * 0.32 - 0.02).toFixed(3) + "em");
      }
    }
  };
  var on = function () { if (!tick) { tick = true; raf(frame); } };
  window.addEventListener("scroll", on, { passive: true });
  window.addEventListener("resize", function () { layout(); on(); });
  window.addEventListener("load", function () { layout(); on(); });
  layout(); frame();

  /* custom cursor with magnetic grow on links */
  if (!reduce && window.matchMedia("(pointer: fine)").matches) {
    var c = document.createElement("div"); c.className = "cursor"; document.body.appendChild(c);
    var x = 0, yy = 0, tx = 0, ty = 0;
    window.addEventListener("pointermove", function (e) { tx = e.clientX; ty = e.clientY; c.classList.add("on"); }, { passive: true });
    document.addEventListener("pointerleave", function () { c.classList.remove("on"); });
    var loop = function () { x += (tx - x) * 0.2; yy += (ty - yy) * 0.2; c.style.transform = "translate3d(" + x + "px," + yy + "px,0)"; raf(loop); };
    loop();
    document.addEventListener("pointerover", function (e) { c.classList.toggle("big", !!e.target.closest("a, button, .hs__item, .approach__row")); });
  }
})();

/* ═══ About: focus slider — scroll moves the open item (or click to choose) ═══ */
(function () {
  "use strict";
  var sec = document.querySelector("[data-focus]");
  if (!sec) return;
  var items = Array.prototype.slice.call(sec.querySelectorAll(".focus__item"));
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var current = 0, manualUntil = 0;
  var open = function (n) {
    if (n === current) return; current = n;
    items.forEach(function (it, i) { it.classList.toggle("is-active", i === n); it.querySelector(".focus__head").setAttribute("aria-expanded", String(i === n)); });
  };
  items.forEach(function (it, i) {
    it.querySelector(".focus__head").addEventListener("click", function () { manualUntil = Date.now() + 2500; open(i); });
  });
  var pinned = function () { return window.getComputedStyle(sec).height !== "auto" && window.innerWidth > 820 && !reduce; };
  var tick = false;
  var run = function () {
    tick = false;
    if (!pinned() || Date.now() < manualUntil) return;
    var r = sec.getBoundingClientRect(), vh = window.innerHeight;
    var p = Math.max(0, Math.min(.999, -r.top / (sec.offsetHeight - vh)));
    open(Math.floor(p * items.length));
  };
  var go = function () { if (!tick) { tick = true; requestAnimationFrame(run); } };
  window.addEventListener("scroll", go, { passive: true });
  window.addEventListener("resize", go);
})();

/* ═══ Home: sketch turns into a 3D model that assembles, orbits and comes apart ═══
   Dependency-free 3D drawer (painter's algorithm on flat faces, sketch-style
   white and grey with ink lines, hatching, cast shadows, figures and trees). */
(function () {
  "use strict";
  var sec = document.querySelector("[data-facade]");
  var cv = document.querySelector("[data-fx-canvas]");
  if (!sec || !cv) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sketch = document.querySelector("[data-fx-sketch]");
  var stage = cv.parentElement, ctx = cv.getContext("2d");

  /* ── model ──────────────────────────────────────────────────────────── */
  var F = [], T = [], PEOPLE = [];
  var add = function (pts, g, o) { var f = { p: pts, g: g }; if (o) for (var k in o) f[k] = o[k]; F.push(f); return f; };
  var box = function (x0, x1, y0, y1, z0, z1, g, o) {
    var P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    [[3, 2, 6, 7], [0, 1, 5, 4], [4, 5, 6, 7], [0, 1, 2, 3], [0, 4, 7, 3], [1, 5, 6, 2]].forEach(function (q) {
      add(q.map(function (i) { return P[i]; }), g, o);
    });
  };
  var slab = function (x0, x1, z0, z1, yf, th, g, o) {
    var a = yf(x0), b = yf(x1);
    add([[x0, a, z0], [x1, b, z0], [x1, b, z1], [x0, a, z1]], g, o);
    add([[x0, a - th, z0], [x1, b - th, z0], [x1, b - th, z1], [x0, a - th, z1]], g, o);
    add([[x0, a - th, z1], [x1, b - th, z1], [x1, b, z1], [x0, a, z1]], g, o);
    add([[x0, a - th, z0], [x1, b - th, z0], [x1, b, z0], [x0, a, z0]], g, o);
    add([[x0, a - th, z0], [x0, a - th, z1], [x0, a, z1], [x0, a, z0]], g, o);
    add([[x1, b - th, z0], [x1, b - th, z1], [x1, b, z1], [x1, b, z0]], g, o);
  };
  var ry = function (x) { return x < 4 ? 3.9 + (x + 16) * 0.08 : 3.9 + 20 * 0.08 + 0.95 + (x - 4) * 0.08; };

  for (var x = -15; x < 15; x += 1.5) add([[x, .8, -6], [x + 1.5, .8, -6], [x + 1.5, .8, 6], [x, .8, 6]], "plinth", { tile: 1 });
  box(-15, 15, .3, .8, -6, 6, "plinth", { side: 1 });
  for (var px = -14; px <= 14; px += 4.667) [-5.4, 5.4].forEach(function (pz) { box(px - .15, px + .15, 0, .3, pz - .15, pz + .15, "pier"); });
  box(-12, -5, .8, 3.8, -3.2, 2.4, "core");
  box(-4.4, -3.6, .8, 3.8, -3.2, 2.4, "core");
  box(-1.5, 3.6, .8, 3.8, -3.4, -3.0, "core");
  box(.2, 3.2, .8, 1.35, -1.2, 1.0, "core");
  for (var sx = 8.6; sx < 13; sx += .55) box(sx, sx + .2, .8, 3.7, -4.6, -4.5, "screen");
  box(8.4, 13.2, 3.5, 3.8, -4.7, -4.4, "screen");
  var glass = function (pts) {
    var f = add(pts, "glass", { glass: 1, l: [] }), a = pts[0], b = pts[1];
    for (var i = 1; i < 8; i++) { var t = i / 8; f.l.push([[a[0] + (b[0] - a[0]) * t, a[1], a[2] + (b[2] - a[2]) * t], [a[0] + (b[0] - a[0]) * t, pts[3][1], a[2] + (b[2] - a[2]) * t]]); }
  };
  glass([[4, .8, 5.2], [13.4, .8, 5.2], [13.4, 3.9, 5.2], [4, 3.9, 5.2]]);
  glass([[13.4, .8, 5.2], [13.4, .8, -5.2], [13.4, 3.9, -5.2], [13.4, 3.9, 5.2]]);
  glass([[-5, .8, 5.2], [3.6, .8, 5.2], [3.6, 3.9, 5.2], [-5, 3.9, 5.2]]);
  for (var cx = -5; cx <= 13.5; cx += 1.55) box(cx, cx + .14, .8, ry(cx) - .3, 5.2, 5.34, "column");
  [-5, 0, 5].forEach(function (cz) { box(13.3, 13.45, .8, ry(13.3) - .3, cz, cz + .14, "column"); });
  for (var rx = -16; rx < 16; rx += 2) slab(rx, rx + 2, -7.5, 7.5, ry, .3, "roof");
  for (var fx = -15.6; fx < 16; fx += 1.15) slab(fx, fx + .14, -7.3, 7.3, function (x) { return ry(x) - .3; }, .5, "rafter");
  var cl = add([[4, ry(3.99), -7.3], [4, ry(3.99), 7.3], [4, ry(4.01) - .3, 7.3], [4, ry(4.01) - .3, -7.3]], "clere", { glass: 1, l: [] });
  for (var lz = -7; lz <= 7; lz += .7) cl.l.push([[4, ry(3.99), lz], [4, ry(4.01) - .3, lz]]);
  [[-10, -2], [-1, 1.5], [8, -1.5]].forEach(function (s) { var x0 = s[0], z0 = s[1], y = function (x) { return ry(x) + .015; }; add([[x0, y(x0), z0], [x0 + 2, y(x0 + 2), z0], [x0 + 2, y(x0 + 2), z0 + 3], [x0, y(x0), z0 + 3]], "sky", { flat: 1, bias: -.6 }); });

  /* orchard + grove, scattered deterministically */
  var rnd = function (n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
  for (var ti = 0; ti < 46; ti++) {
    var a = rnd(ti) * 6.2832, rr = 30 + rnd(ti + 90) * 22, tx = Math.cos(a) * rr * 1.3, tz = Math.sin(a) * rr * .9;
    if (Math.abs(tx) < 24 && Math.abs(tz) < 14) continue;
    T.push([tx, tz, 2.2 + rnd(ti + 20) * 1.6, .035 + rnd(ti + 50) * .04]);
  }
  /* figures: x, z, y, height */
  [[-9.5, 4.2, .8, 1.72], [-8.6, 4.3, .8, 1.66], [-2.2, 1.6, .8, 1.74], [-1.5, 1.7, .8, 1.62], [4.5, 2.4, .8, 1.7], [6.8, 1.0, .8, 1.78], [7.4, 1.1, .8, 1.7], [10.6, 3.2, .8, 1.1], [-13, 8.6, 0, 1.7], [-12.2, 8.7, 0, 1.64]].forEach(function (p) { PEOPLE.push(p); });

  var EX = { roof: [0, 8.5, 0], rafter: [0, 5.2, 0], clere: [0, 8.5, 0], sky: [0, 8.5, 0], column: [0, 2.2, 5], glass: [0, 0, 8], screen: [3, 0, -6], core: [0, 0, -5], plinth: [0, -2.4, 0], pier: [0, -4.6, 0] };
  var ORD = { plinth: 0, pier: 0, core: .15, screen: .3, column: .4, glass: .55, rafter: .7, roof: .85, clere: .85, sky: .85 };

  /* ── camera + draw ──────────────────────────────────────────────────── */
  var W = 0, H = 0, dpr = 1;
  var size = function () {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = stage.clientWidth; H = stage.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  };
  var cross = function (a, b, c) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    return [nx / l, ny / l, nz / l];
  };
  var hull = function (pts) {
    pts = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], up = [], i;
    for (i = 0; i < pts.length; i++) { while (lo.length > 1 && cr(lo[lo.length - 2], lo[lo.length - 1], pts[i]) <= 0) lo.pop(); lo.push(pts[i]); }
    for (i = pts.length - 1; i >= 0; i--) { while (up.length > 1 && cr(up[up.length - 2], up[up.length - 1], pts[i]) <= 0) up.pop(); up.push(pts[i]); }
    lo.pop(); up.pop(); return lo.concat(up);
  };
  /* bounds of each shadow-casting group (x0,x1,y0,y1,z0,z1) */
  var SH = [["plinth", -15, 15, .3, .8, -6, 6], ["core", -12, -5, .8, 3.8, -3.2, 2.4], ["core", -1.5, 3.6, .8, 3.8, -3.4, -3], ["roof", -16, 16, 3.9, 9, -7.5, 7.5]];

  var draw = function (az, el, grpE, dist, lightAz, alpha) {
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    var ink = dark ? "236,235,230" : "20,22,26";
    var A = az * Math.PI / 180, E = el * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), ce = Math.cos(E), se = Math.sin(E);
    var f = Math.min(H * 1.75, W * .95), D = dist, tx = 0, ty = 2.8, tz = 0, cx = W * .5, cy = H * .58;
    var proj = function (p) {
      var x = p[0] - tx, y = p[1] - ty, z = p[2] - tz;
      var x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
      var y2 = y * ce - z1 * se, z2 = y * se + z1 * ce, d = D - z2;
      return [cx + f * x1 / d, cy - f * y2 / d, d];
    };
    var la = lightAz * Math.PI / 180, L = [Math.sin(la) * .6, .85, Math.cos(la) * .6], lm = Math.hypot(L[0], L[1], L[2]); L = [L[0] / lm, L[1] / lm, L[2] / lm];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = "round"; ctx.lineCap = "round";
    var off = function (g) { var o = EX[g] || [0, 0, 0], e = grpE(g); return [o[0] * e, o[1] * e, o[2] * e]; };

    /* soft ground patch, then cast shadows */
    [1, .72, .46].forEach(function (k, i) {
      var gp = []; for (var gi = 0; gi < 30; gi++) { var ga = gi / 30 * 6.2832; gp.push(proj([Math.cos(ga) * 31 * k, 0, Math.sin(ga) * 16 * k])); }
      ctx.fillStyle = "rgba(" + ink + ",.035)"; ctx.beginPath(); gp.forEach(function (q, j) { j ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.fill();
    });
    var gshadow = function (x, y, z) { var k = y / L[1]; return [x - L[0] * k, 0, z - L[2] * k]; };
    SH.forEach(function (b) {
      var o = off(b[0]), pts = [];
      [b[1], b[2]].forEach(function (X) { [b[3], b[4]].forEach(function (Y) { [b[5], b[6]].forEach(function (Z) { var s = gshadow(X + o[0], Y + o[1], Z + o[2]); pts.push([s[0], s[2]]); }); }); });
      var h = hull(pts); ctx.fillStyle = "rgba(" + ink + (b[0] === "roof" ? ",.11)" : ",.09)"); ctx.beginPath();
      h.forEach(function (q, i) { var pp = proj([q[0], 0, q[1]]); i ? ctx.lineTo(pp[0], pp[1]) : ctx.moveTo(pp[0], pp[1]); }); ctx.closePath(); ctx.fill();
    });

    var items = [];
    F.forEach(function (fc) {
      var o = off(fc.g);
      var P = fc.p.map(function (q) { return proj([q[0] + o[0], q[1] + o[1], q[2] + o[2]]); });
      var d = 0, near = false; P.forEach(function (q) { d += q[2]; if (q[2] < 6) near = true; }); if (near) return;
      items.push({ t: 0, f: fc, P: P, d: d / P.length + (fc.bias || 0), o: o });
    });
    T.forEach(function (t) { var q = proj([t[0], t[2] * .85, t[1]]); if (q[2] > D - 3) items.push({ t: 1, q: q, r: t[2], a: t[3], d: q[2] }); });
    PEOPLE.forEach(function (p) { var o = off(p[2] > .5 ? "plinth" : "pier"), q = proj([p[0], p[2] + o[1] * (p[2] > .5 ? 1 : 0), p[1]]); if (q[2] > 10) items.push({ t: 2, q: q, h: p[3], d: q[2] - .4 }); });
    items.sort(function (a, b) { return b.d - a.d; });

    items.forEach(function (it) {
      if (it.t === 1) {
        var rr = f * it.r / it.q[2], bx = it.q[0], by = it.q[1];
        ctx.fillStyle = "rgba(" + ink + "," + it.a + ")";
        ctx.beginPath(); ctx.moveTo(bx, by - rr * 3.6);
        [[.55, 1.7], [.95, .5]].forEach(function (s) { ctx.lineTo(bx + rr * s[0], by - rr * s[1]); ctx.lineTo(bx + rr * s[0] * .35, by - rr * s[1]); });
        ctx.lineTo(bx + rr * .2, by); ctx.lineTo(bx - rr * .2, by);
        [[.95, .5], [.55, 1.7]].forEach(function (s) { ctx.lineTo(bx - rr * s[0] * .35, by - rr * s[1]); ctx.lineTo(bx - rr * s[0], by - rr * s[1]); });
        ctx.closePath(); ctx.fill(); return;
      }
      if (it.t === 2) {
        var hh = f * it.h / it.q[2], x0 = it.q[0], y0 = it.q[1], w = hh * .2;
        ctx.fillStyle = dark ? "rgb(40,44,52)" : "#fff"; ctx.strokeStyle = "rgba(" + ink + ",.85)"; ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x0 - w * .8, y0); ctx.lineTo(x0 - w * .75, y0 - hh * .48); ctx.lineTo(x0 - w * 1.05, y0 - hh * .62);
        ctx.lineTo(x0 - w * .7, y0 - hh * .82); ctx.lineTo(x0 - w * .3, y0 - hh * .84);
        ctx.lineTo(x0 + w * .3, y0 - hh * .84); ctx.lineTo(x0 + w * .7, y0 - hh * .82); ctx.lineTo(x0 + w * 1.05, y0 - hh * .62);
        ctx.lineTo(x0 + w * .75, y0 - hh * .48); ctx.lineTo(x0 + w * .8, y0); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(x0, y0 - hh * .93, hh * .07, 0, 6.2832); ctx.fill(); ctx.stroke(); return;
      }
      var fc = it.f, P = it.P;
      ctx.beginPath(); P.forEach(function (q, i) { i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath();
      if (fc.glass) {
        ctx.fillStyle = dark ? "rgba(140,170,230,.10)" : "rgba(110,140,190,.10)"; ctx.fill();
        ctx.strokeStyle = "rgba(" + ink + ",.45)"; ctx.lineWidth = .8; ctx.stroke();
        ctx.strokeStyle = "rgba(" + ink + ",.28)"; ctx.lineWidth = .6; ctx.beginPath();
        (fc.l || []).forEach(function (ln) { var a = proj([ln[0][0] + it.o[0], ln[0][1] + it.o[1], ln[0][2] + it.o[2]]), b = proj([ln[1][0] + it.o[0], ln[1][1] + it.o[1], ln[1][2] + it.o[2]]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); });
        ctx.stroke(); return;
      }
      var n = cross(fc.p[0], fc.p[1], fc.p[2]);
      var dot = Math.abs(n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
      var sh = fc.flat ? 1 : dot;
      var v = dark ? Math.round(22 + sh * 40) : Math.round(206 + sh * 49);
      if (fc.g === "core" || fc.g === "screen" || fc.g === "column") v = dark ? Math.round(28 + sh * 34) : Math.round(186 + sh * 62);
      if (fc.g === "rafter") v = dark ? Math.round(44 + sh * 36) : Math.round(170 + sh * 56);
      ctx.fillStyle = "rgb(" + v + "," + v + "," + v + ")"; ctx.fill();
      /* pencil hatching on faces turned from the light */
      if (!fc.tile && sh < .5 && fc.g === "core") {
        var xs = P.map(function (q) { return q[0]; }), ys = P.map(function (q) { return q[1]; });
        var x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
        if ((x1 - x0) * (y1 - y0) > 900) {
          ctx.save(); ctx.clip(); ctx.strokeStyle = "rgba(" + ink + "," + (.12 + (.5 - sh) * .2) + ")"; ctx.lineWidth = .6; ctx.beginPath();
          for (var hx = x0 - (y1 - y0); hx < x1; hx += 6) { ctx.moveTo(hx, y1); ctx.lineTo(hx + (y1 - y0), y0); }
          ctx.stroke(); ctx.restore();
        }
      }
      ctx.strokeStyle = "rgba(" + ink + (fc.tile ? ",.18)" : ",.85)"); ctx.lineWidth = fc.tile ? .6 : (fc.g === "column" || fc.g === "pier" ? 1 : 1.15); ctx.stroke();
    });
    cv.style.opacity = alpha;
  };

  /* ── scroll choreography ────────────────────────────────────────────── */
  var ease = function (t) { return t * t * (3 - 2 * t); };
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
  var KF = [ /* p, az, el, explode, dist */
    [0.00, -20, -1, 1, 40],
    [0.14, -20, -1, 1, 40],
    [0.30, 64, 2, 1, 58],
    [0.52, 14, 8, 0, 44],
    [0.64, -20, 13, 0, 44],
    [0.80, -50, 27, 1, 60],
    [0.92, -28, 8, 0, 44],
    [1.00, -20, -1, 0, 40]
  ];
  var cam = function (p) {
    for (var i = 1; i < KF.length; i++) if (p <= KF[i][0]) {
      var a = KF[i - 1], b = KF[i], t = ease((p - a[0]) / (b[0] - a[0] || 1)), r = [];
      for (var k = 1; k < 5; k++) r.push(a[k] + (b[k] - a[k]) * t);
      return r;
    }
    return KF[KF.length - 1].slice(1);
  };

  var render = function (p) {
    var c = cam(p), e = c[2];
    var tR = clamp((p - .14) / .16);
    if (sketch) {
      var push = 1 + .05 * clamp(p / .14);
      sketch.style.transform = "translate(-50%,-50%) perspective(1600px) rotateY(" + (-82 * ease(tR)).toFixed(2) + "deg) scale(" + (push - .06 * ease(tR)).toFixed(3) + ")";
      sketch.style.opacity = String(1 - clamp((tR - .55) / .45));
    }
    var grpE = function (g) { var d = (1 - (ORD[g] || 0)) * .5; return ease(clamp((e - d) / .5)); };
    draw(c[0], c[1], grpE, c[3], -55 + p * 120, reduce ? 1 : clamp((tR - .35) / .5));
  };

  size();
  var go;
  window.addEventListener("resize", function () { size(); go(); });
  if (reduce) { render(1); return; }
  var tick = false;
  var run = function () {
    tick = false;
    var r = sec.getBoundingClientRect(), vh = window.innerHeight;
    render(clamp(-r.top / (sec.offsetHeight - vh)));
  };
  go = function () { if (!tick) { tick = true; requestAnimationFrame(run); } };
  window.addEventListener("scroll", go, { passive: true });
  run();
  window.__fx = render;
})();

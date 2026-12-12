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

/* ═══ The Linear Threshold: sketch rotates into a 3D model, then comes apart ═══
   A small dependency-free 3D drawer (painter's algorithm on flat faces, drawn in
   the white-and-grey line style of the sketch). The model is a stylised build
   from the project's sketch and exploded diagram, not exact CAD geometry. */
(function () {
  "use strict";
  var sec = document.querySelector("[data-facade]");
  var cv = document.querySelector("[data-fx-canvas]");
  if (!sec || !cv) return;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var sketch = document.querySelector("[data-fx-sketch]");
  var stage = cv.parentElement, ctx = cv.getContext("2d");

  /* ── model ──────────────────────────────────────────────────────────── */
  var F = [];                      /* faces */
  var T = [];                      /* trees */
  var LBL = [];                    /* labels */
  var add = function (pts, g, o) { var f = { p: pts, g: g }; if (o) for (var k in o) f[k] = o[k]; F.push(f); return f; };
  var box = function (x0, x1, y0, y1, z0, z1, g, o) {
    var P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    [[3, 2, 6, 7], [0, 1, 5, 4], [4, 5, 6, 7], [0, 1, 2, 3], [0, 4, 7, 3], [1, 5, 6, 2]].forEach(function (q) {
      add(q.map(function (i) { return P[i]; }), g, o);
    });
  };
  /* sloped slab following yf(x) */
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

  /* suspended plinth, piers and decking */
  for (var x = -15; x < 15; x += 1.5) {
    add([[x, .8, -6], [x + 1.5, .8, -6], [x + 1.5, .8, 6], [x, .8, 6]], "plinth", { tile: 1 });
  }
  box(-15, 15, .3, .8, -6, 6, "plinth", { side: 1 });
  for (var px = -14; px <= 14; px += 4.667) { [-5.4, 5.4].forEach(function (pz) { box(px - .15, px + .15, 0, .3, pz - .15, pz + .15, "pier"); }); }
  /* service core + wall panel + bench */
  box(-12, -5, .8, 3.8, -3.2, 2.4, "core");
  box(-4.4, -3.6, .8, 3.8, -3.2, 2.4, "core");
  box(-1.5, 3.6, .8, 3.8, -3.4, -3.0, "core");
  box(.2, 3.2, .8, 1.35, -1.2, 1.0, "core");
  /* timber screen */
  for (var sx = 8.6; sx < 13; sx += .55) box(sx, sx + .2, .8, 3.7, -4.6, -4.5, "screen");
  box(8.4, 13.2, 3.5, 3.8, -4.7, -4.4, "screen");
  /* perimeter glazing, with mullions */
  var glass = function (pts) {
    var f = add(pts, "glass", { glass: 1, l: [] });
    var a = pts[0], b = pts[1];
    for (var i = 1; i < 8; i++) { var t = i / 8; f.l.push([[a[0] + (b[0] - a[0]) * t, a[1], a[2] + (b[2] - a[2]) * t], [a[0] + (b[0] - a[0]) * t, pts[3][1], a[2] + (b[2] - a[2]) * t]]); }
  };
  glass([[4, .8, 5.2], [13.4, .8, 5.2], [13.4, 3.9, 5.2], [4, 3.9, 5.2]]);
  glass([[13.4, .8, 5.2], [13.4, .8, -5.2], [13.4, 3.9, -5.2], [13.4, 3.9, 5.2]]);
  glass([[-5, .8, 5.2], [3.6, .8, 5.2], [3.6, 3.9, 5.2], [-5, 3.9, 5.2]]);
  /* steel portico columns (reach the roof) */
  for (var cx = -5; cx <= 13.5; cx += 1.55) box(cx, cx + .14, .8, ry(cx) - .3, 5.2, 5.34, "column");
  [-5, 0, 5].forEach(function (cz) { box(13.3, 13.45, .8, ry(13.3) - .3, cz, cz + .14, "column"); });
  /* roof: sheet, rafters, clerestory, skylights */
  for (var rx = -16; rx < 16; rx += 2) { var xe = Math.min(rx + 2, 4) === rx + 2 || rx >= 4 ? rx + 2 : 4; slab(rx, rx + 2, -7.5, 7.5, ry, .3, "roof"); }
  for (var fx = -15.6; fx < 16; fx += 1.15) { var nx = fx + .14; slab(fx, nx, -7.3, 7.3, function (x) { return ry(x) - .3; }, .5, "rafter"); }
  var cl = add([[4, ry(3.999) - .3, -7.5], [4, ry(3.999) - .3, 7.5], [4, ry(4.001) - .3, 7.5], [4, ry(4.001) - .3, -7.5]], "clere", { glass: 1, l: [] });
  cl.p = [[4, ry(3.99), -7.3], [4, ry(3.99), 7.3], [4, ry(4.01) - .3, 7.3], [4, ry(4.01) - .3, -7.3]];
  for (var lz = -7; lz <= 7; lz += .7) cl.l.push([[4, ry(3.99), lz], [4, ry(4.01) - .3, lz]]);
  [[-10, -2], [-1, 1.5], [8, -1.5]].forEach(function (s) { var x0 = s[0], z0 = s[1]; var y = function (x) { return ry(x) + .015; }; add([[x0, y(x0), z0], [x0 + 2, y(x0 + 2), z0], [x0 + 2, y(x0 + 2), z0 + 3], [x0, y(x0), z0 + 3]], "sky", { flat: 1, bias: -.6 }); });
  /* orchard grid */
  for (var tx = -36; tx <= 36; tx += 9) for (var tz = -30; tz <= 30; tz += 9) { if (Math.abs(tz) < 11 && Math.abs(tx) < 22) continue; T.push([tx + ((tz * 7) % 3), tz + ((tx * 5) % 3), 2.6 + ((tx + tz) % 4) * .2]); }

  /* explode offsets per group: [dx, dy, dz] at e = 1 */
  var EX = { roof: [0, 8.5, 0], rafter: [0, 5.2, 0], clere: [0, 8.5, 0], sky: [0, 8.5, 0], column: [0, 2.2, 5], glass: [0, 0, 8], screen: [3, 0, -6], core: [0, 0, -5], plinth: [0, -2.4, 0], pier: [0, -4.6, 0] };
  var ANCH = [
    ["Exploded roof structure", "rafter", [-3, 0, -2]],
    ["Zinc roofing with daylight openings", "roof", [-9, 0, 0]],
    ["High-ventilation clerestory", "clere", [4, 0, 3]],
    ["Steel portico supports", "column", [8, 3, 5.3]],
    ["Perimeter glazing system", "glass", [9, 2, 5.2]],
    ["Reinforced concrete service core", "core", [-8, 2, -3]],
    ["Suspended plinth", "plinth", [5, .3, 6]]
  ];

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
  var LIGHT = (function () { var l = [-.45, .8, .5], m = Math.hypot(l[0], l[1], l[2]); return [l[0] / m, l[1] / m, l[2] / m]; })();

  var draw = function (az, el, e, dist, shiftX, alpha) {
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    var ink = dark ? "236,235,230" : "20,22,26";
    var A = az * Math.PI / 180, E = el * Math.PI / 180, ca = Math.cos(A), sa = Math.sin(A), ce = Math.cos(E), se = Math.sin(E);
    var f = H * 1.15 * (dist.f || 1), D = dist.d, tx = 0, ty = 2.6, tz = 0;
    var cx = W * (.5 + shiftX), cy = H * .56;
    var proj = function (p) {
      var x = p[0] - tx, y = p[1] - ty, z = p[2] - tz;
      var x1 = x * ca + z * sa, z1 = -x * sa + z * ca;
      var y2 = y * ce - z1 * se, z2 = y * se + z1 * ce, d = D - z2;
      return [cx + f * x1 / d, cy - f * y2 / d, d];
    };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.lineJoin = "round"; ctx.lineCap = "round";

    /* ground shadow patch */
    var gp = []; for (var gi = 0; gi < 28; gi++) { var ga = gi / 28 * 6.2832; gp.push(proj([Math.cos(ga) * 30, 0, Math.sin(ga) * 15])); }
    ctx.fillStyle = "rgba(" + ink + ",.055)";
    ctx.beginPath(); gp.forEach(function (q, i) { i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.fill();

    var items = [];
    F.forEach(function (fc) {
      var o = EX[fc.g] || [0, 0, 0], ox = o[0] * e, oy = o[1] * e, oz = o[2] * e;
      var P = fc.p.map(function (q) { return proj([q[0] + ox, q[1] + oy, q[2] + oz]); });
      var d = 0, near = false; P.forEach(function (q) { d += q[2]; if (q[2] < 6) near = true; }); if (near) return; d = d / P.length + (fc.bias || 0);
      items.push({ t: 0, f: fc, P: P, d: d, o: [ox, oy, oz] });
    });
    T.forEach(function (t) {
      var q = proj([t[0], t[2] * .8, t[1]]); if (q[2] > 16) items.push({ t: 1, q: q, r: t[2], d: q[2] });
    });
    items.sort(function (a, b) { return b.d - a.d; });

    items.forEach(function (it) {
      if (it.t) {
        var rr = f * it.r / it.q[2], bx = it.q[0], by = it.q[1];
        ctx.fillStyle = "rgba(" + ink + ",.07)";
        ctx.beginPath(); ctx.moveTo(bx, by - rr * 3.4); ctx.lineTo(bx + rr * .8, by - rr * .5); ctx.lineTo(bx + rr * .25, by - rr * .5); ctx.lineTo(bx + rr * .3, by); ctx.lineTo(bx - rr * .3, by); ctx.lineTo(bx - rr * .25, by - rr * .5); ctx.lineTo(bx - rr * .8, by - rr * .5); ctx.closePath(); ctx.fill();
        return;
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
      var sh = fc.flat ? 1 : Math.max(0, n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);
      sh = Math.abs(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]) * .5 + .5 * sh;
      var v = dark ? Math.round(24 + sh * 34) : Math.round(214 + sh * 41);
      if (fc.g === "core" || fc.g === "screen" || fc.g === "column") v = dark ? Math.round(30 + sh * 30) : Math.round(196 + sh * 52);
      if (fc.g === "rafter") v = dark ? Math.round(44 + sh * 36) : Math.round(176 + sh * 50);
      ctx.fillStyle = "rgb(" + v + "," + v + "," + v + ")"; ctx.fill();
      ctx.strokeStyle = "rgba(" + ink + (fc.tile ? ",.18)" : ",.85)"); ctx.lineWidth = fc.tile ? .6 : (fc.g === "column" || fc.g === "pier" ? 1 : 1.15); ctx.stroke();
    });

    /* labels (exploded state) */
    if (e > .6 && W > 640) {
      var la = Math.min(1, (e - .6) / .4);
      ctx.font = "500 " + Math.max(10, Math.round(H * .019)) + "px 'Glacial Indifference', Helvetica, sans-serif";
      if ("letterSpacing" in ctx) ctx.letterSpacing = ".08em";
      var pts = ANCH.map(function (a) { var o = EX[a[1]] || [0, 0, 0]; var q = proj([a[2][0] + o[0] * e, a[2][1] + o[1] * e, a[2][2] + o[2] * e]); return { t: a[0], x: q[0], y: q[1] }; });
      pts.sort(function (a, b) { return a.y - b.y; });
      var lx = W * .955, top = H * .1, step = (H * .8) / (pts.length - 1 || 1);
      ctx.textAlign = "right"; ctx.textBaseline = "middle";
      pts.forEach(function (p, i) {
        var ly = top + i * step, tw = ctx.measureText(p.t).width;
        ctx.strokeStyle = "rgba(" + ink + "," + (.5 * la) + ")"; ctx.lineWidth = .8;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(lx - tw - 10, ly); ctx.lineTo(lx, ly); ctx.stroke();
        ctx.fillStyle = "rgba(" + ink + "," + la + ")"; ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, 6.2832); ctx.fill();
        ctx.fillStyle = "rgba(" + ink + "," + (.85 * la) + ")"; ctx.fillText(p.t.toUpperCase(), lx, ly - 9);
      });
    }
    cv.style.opacity = alpha;
  };

  /* ── scroll choreography ────────────────────────────────────────────── */
  var ease = function (t) { return t * t * (3 - 2 * t); };
  var KF = [ /* p, az, el, explode, dist, shift */
    [0.00, -20, -1, 0, 40, 0],
    [0.18, -20, -1, 0, 40, 0],
    [0.34, 60, 1, 0, 42, 0],
    [0.50, 14, 10, 0, 44, 0],
    [0.62, -30, 22, 1, 60, -.1],
    [0.78, -52, 28, 1, 62, -.1],
    [0.92, -24, 5, 0, 44, 0],
    [1.00, -20, -1, 0, 40, 0]
  ];
  var cam = function (p) {
    for (var i = 1; i < KF.length; i++) if (p <= KF[i][0]) {
      var a = KF[i - 1], b = KF[i], t = ease((p - a[0]) / (b[0] - a[0] || 1)), r = [];
      for (var k = 1; k < 6; k++) r.push(a[k] + (b[k] - a[k]) * t);
      return r;
    }
    return KF[KF.length - 1].slice(1);
  };
  var caps = [
    ["Sketch", "From sketch to model.", "A light-touch pavilion within a dense mango orchard, first found in a drawing."],
    ["Model", "Turned in three dimensions.", "The drawing rotates into an open pavilion on a suspended plinth, threaded through the orchard grid."],
    ["Exploded", "Taken apart.", "Roof structure, clerestory, steel portico, service core, glazing and plinth, each read on its own."],
    ["Resolved", "The Linear Threshold.", "Chikkamagaluru, Karnataka · 5000 sft"]
  ];
  var cap = sec.querySelector("[data-cap]"), ck = sec.querySelector("[data-cap-k]"), ct = sec.querySelector("[data-cap-t]"), cp = sec.querySelector("[data-cap-p]"), cn = sec.querySelector("[data-count-n]");
  var shown = 0, swapT = null;
  var setCap = function (n) {
    if (n === shown) return; shown = n;
    cap.classList.add("swap"); clearTimeout(swapT);
    swapT = setTimeout(function () { ck.textContent = caps[n][0]; ct.textContent = caps[n][1]; cp.textContent = caps[n][2]; cn.textContent = "0" + (n + 1); cap.classList.remove("swap"); }, 260);
  };

  var render = function (p) {
    var c = cam(p);
    /* sketch plane turns away; the model takes over at the same moment */
    var tR = Math.max(0, Math.min(1, (p - .18) / .16));
    if (sketch) {
      sketch.style.transform = "translateY(-50%) perspective(1600px) rotateY(" + (-82 * ease(tR)).toFixed(2) + "deg) scale(" + (1 - .06 * ease(tR)).toFixed(3) + ")";
      sketch.style.opacity = String(1 - Math.max(0, Math.min(1, (tR - .55) / .45)));
    }
    var mA = Math.max(0, Math.min(1, (tR - .35) / .5));
    draw(c[0], c[1], c[2], { d: c[3] }, c[4], reduce ? 1 : mA);
    setCap(p < .18 ? 0 : p < .5 ? 1 : p < .8 ? 2 : 3);
  };

  size();
  window.addEventListener("resize", function () { size(); go(); });
  if (reduce) { sec.classList.add("is-static"); render(1); return; }
  var tick = false;
  var run = function () {
    tick = false;
    var r = sec.getBoundingClientRect(), vh = window.innerHeight;
    render(Math.max(0, Math.min(1, -r.top / (sec.offsetHeight - vh))));
  };
  var go = function () { if (!tick) { tick = true; requestAnimationFrame(run); } };
  window.addEventListener("scroll", go, { passive: true });
  run();
  window.__fx = render; /* handy for previews */
})();

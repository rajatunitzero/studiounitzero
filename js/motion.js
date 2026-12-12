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
    it.querySelector(".focus__head").addEventListener("click", function () { manualUntil = Date.now() + 9000; open(i); });
  });
  var timer = null;
  var play = function () {
    clearInterval(timer);
    if (reduce) return;
    timer = setInterval(function () { if (Date.now() >= manualUntil && !document.hidden) open((current + 1) % items.length); }, 4200);
  };
  sec.addEventListener("pointerenter", function () { manualUntil = Date.now() + 8000; });
  play();
})();

/* ═══ Home: architectural sketch animation ═══════════════════════════════
   Construction linework (axes, dimensions, levels, section cut, notes) and a
   pencil sketch (elevation, stacked house, axonometric, section) draw
   themselves on warm paper, take colour, hold, then draw out again. All
   geometry is procedural; no photographs. Canvas 2D, no dependencies. */
(function () {
  "use strict";
  var cv = document.querySelector("[data-fx-canvas]");
  if (!cv) return;
  var ctx = cv.getContext("2d"), stage = cv.parentNode;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var W = 0, H = 0, dpr = 1, box = {}, SK = [];
  var NOTES = ["TIMBER", "GLAZING", "LIME PLASTER", "STONE", "RCC FRAME", "STEEL", "CONCRETE", "LANDSCAPE", "PERGOLA", "SKYLIGHT"];
  var ease = function (t) { return t * t * (3 - 2 * t); };
  var clamp = function (v, a, b) { return Math.max(a == null ? 0 : a, Math.min(b == null ? 1 : b, v)); };
  var rng = function (seed) { var x = seed * 9301 + 49297; return function () { x = (x * 9301 + 49297) % 233280; return x / 233280; }; };

  /* ── sketch builders: unit square (0..1), y down ─────────────────────── */
  var build = function (kind) {
    var st = [], fl = [], R = rng(kind * 13 + 5);
    var wob = function (p) { return [p[0] + (R() - .5) * .004, p[1] + (R() - .5) * .004]; };
    var L = function (a, b, c, d, w, al) { var n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / .08)), pts = [], i; for (i = 0; i <= n; i++) pts.push(wob([a + (c - a) * i / n, b + (d - b) * i / n])); st.push({ p: pts, w: w || 1, a: al || 1 }); };
    var P = function (pts, w, al) { for (var i = 1; i < pts.length; i++) L(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], w, al); };
    var Rc = function (x, y, w, h, lw, al) { P([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], lw, al); };
    var F = function (pts, col) { fl.push({ p: pts, c: col }); };
    var hatch = function (x, y, w, h, step, al) { for (var t = step; t < w + h; t += step) { var x1 = Math.max(x, x + t - h), y1 = y + Math.min(h, t), x2 = Math.min(x + w, x + t), y2 = y + Math.max(0, t - w); L(x1, y1, x2, y2, .6, al || .6); } };
    var tree = function (x, y, s, col) {
      L(x, y, x, y - s * .5, 1.1);
      for (var k = 0; k < 3; k++) { var cx = x + (k - 1) * s * .22, cy = y - s * (.72 + (k % 2) * .1), r = s * (.3 - k * .02), pts = [], n = 16, j; for (j = 0; j <= n; j++) { var a = j / n * Math.PI * 2 + k; pts.push([cx + Math.cos(a) * r * (.88 + R() * .24), cy + Math.sin(a) * r * .86 * (.88 + R() * .24)]); } st.push({ p: pts, w: .8, a: .75 }); }
      var f = []; for (var j2 = 0; j2 < 14; j2++) { var a2 = j2 / 14 * Math.PI * 2; f.push([x + Math.cos(a2) * s * .42, y - s * .8 + Math.sin(a2) * s * .32]); } F(f, col || "rgba(105,140,80,.26)");
    };
    var person = function (x, y, h) { var hr = h * .09; var pts = [], j; for (j = 0; j <= 8; j++) pts.push([x + Math.cos(j / 8 * 6.3) * hr, y - h + hr + Math.sin(j / 8 * 6.3) * hr]); st.push({ p: pts, w: .8, a: .8 }); L(x, y - h + hr * 2, x, y - h * .42, 1); L(x, y - h * .42, x - h * .1, y, 1); L(x, y - h * .42, x + h * .1, y, 1); L(x - h * .16, y - h * .72, x + h * .16, y - h * .72, .9); };
    var gl = "rgba(224,166,58,.30)", wood = "rgba(150,100,55,.34)";

    if (kind === 0) {               /* open pavilion, sloping roof */
      L(.02, .84, .98, .84, 1.3); Rc(.08, .80, .84, .04, 1.2);
      for (var i = 0; i < 8; i++) { var cx = .12 + i * .108; L(cx, .80, cx, .34 - i * .012, 1.1); L(cx + .012, .80, cx + .012, .34 - i * .012, .8); }
      L(.04, .32, .96, .16, 1.6); L(.04, .36, .96, .20, 1.2); L(.04, .32, .04, .36, 1); L(.96, .16, .96, .20, 1);
      for (i = 0; i < 18; i++) { var rx = .06 + i * .052; L(rx, .36 - (rx - .04) * .174, rx, .32 - (rx - .04) * .174 + .02, .7, .7); }
      F([[.04, .32], [.96, .16], [.96, .20], [.04, .36]], wood);
      Rc(.62, .46, .22, .34, 1.1); hatch(.62, .46, .22, .34, .03); F([[.64, .5], [.82, .5], [.82, .8], [.64, .8]], gl);
      for (i = 0; i < 5; i++) L(.14 + i * .1, .56, .14 + i * .1, .8, .6, .6); L(.12, .56, .58, .56, .7, .6);
      tree(.04, .84, .3); tree(.96, .84, .26, "rgba(150,120,60,.26)"); person(.3, .8, .12); person(.38, .8, .11); person(.52, .8, .115);
    } else if (kind === 1) {        /* stacked cantilevering volumes */
      L(.02, .86, .98, .86, 1.3);
      Rc(.16, .64, .5, .22, 1.3); Rc(.3, .42, .62, .2, 1.3); Rc(.08, .22, .42, .2, 1.3);
      L(.3, .62, .3, .64, 1); L(.92, .62, .92, .64, 1); L(.04, .42, .56, .42, 1.8); L(.1, .62, .96, .62, 1.8);
      F([[.32, .45], [.9, .45], [.9, .6], [.32, .6]], gl); F([[.1, .25], [.34, .25], [.34, .4], [.1, .4]], gl); F([[.18, .67], [.64, .67], [.64, .84], [.18, .84]], gl);
      for (var m = 0; m < 6; m++) { L(.32 + m * .1, .45, .32 + m * .1, .6, .7, .7); } for (m = 0; m < 3; m++) L(.1 + m * .1, .25, .1 + m * .1, .4, .7, .7); for (m = 0; m < 5; m++) L(.18 + m * .1, .67, .18 + m * .1, .84, .7, .7);
      Rc(.5, .22, .06, .2, 1); hatch(.5, .22, .06, .2, .025);
      for (m = 0; m < 6; m++) { L(.72 + m * .035, .86 - m * .035, .755 + m * .035, .86 - m * .035, 1); L(.755 + m * .035, .86 - m * .035, .755 + m * .035, .825 - m * .035, 1); }
      tree(.06, .86, .34); tree(.94, .86, .3); tree(.68, .42, .16, "rgba(105,140,80,.28)"); person(.46, .86, .12); person(.56, .86, .115);
    } else if (kind === 2) {        /* axonometric terraced tower */
      var iso = function (x, z, y) { return [.5 + (x - z) * .5, .72 + (x + z) * .25 - y]; };
      var bx = function (cx, cz, w, d, y0, h) {
        var a = iso(cx - w / 2, cz - d / 2, y0 + h), b = iso(cx + w / 2, cz - d / 2, y0 + h), c = iso(cx + w / 2, cz + d / 2, y0 + h), e = iso(cx - w / 2, cz + d / 2, y0 + h);
        var a0 = iso(cx - w / 2, cz + d / 2, y0), b0 = iso(cx + w / 2, cz + d / 2, y0), c0 = iso(cx + w / 2, cz - d / 2, y0);
        P([a, b, c, e, a], 1.3); L(e[0], e[1], a0[0], a0[1], 1.3); L(c[0], c[1], b0[0], b0[1], 1.3); L(e[0] + 0, e[1], e[0], e[1] + 0, 1); P([a0, b0, c0], 1.3); L(e[0], e[1], a0[0], a0[1], 1.3);
        F([e, c, b0, a0], "rgba(224,166,58,.22)");
        for (var q = 1; q < 4; q++) { var t = q / 4; L(e[0] + (c[0] - e[0]) * t, e[1] + (c[1] - e[1]) * t, a0[0] + (b0[0] - a0[0]) * t, a0[1] + (b0[1] - a0[1]) * t, .6, .6); }
        return { top: [a, b, c, e] };
      };
      var T = [[.5, .5, .62, .5, 0, .13], [.44, .5, .5, .44, .13, .13], [.56, .52, .5, .44, .26, .13], [.46, .5, .46, .4, .39, .12]], tops = [];
      T.forEach(function (t) { tops.push(bx(t[0], t[1], t[2], t[3], t[4], t[5])); });
      tops.forEach(function (tp, idx) { var cx = (tp.top[0][0] + tp.top[2][0]) / 2, cy = (tp.top[0][1] + tp.top[2][1]) / 2; tree(cx, cy + .01, .15, idx % 2 ? "rgba(105,140,80,.26)" : "rgba(140,150,70,.26)"); });
      tree(.12, .9, .3); tree(.9, .92, .28); person(.3, .93, .07); person(.4, .96, .07); person(.62, .95, .07); person(.74, .92, .07);
      L(.04, .96, .96, .96, .8, .5);
    } else {                        /* section, poché */
      L(.02, .84, .98, .84, 1.3);
      Rc(.12, .22, .76, .62, 1.3); L(.12, .5, .88, .5, 2); L(.12, .22, .5, .12, 1.8); L(.5, .12, .88, .22, 1.8);
      Rc(.1, .22, .02, .62, 1); hatch(.1, .22, .02, .62, .02, .8); Rc(.88, .22, .02, .62, 1); hatch(.88, .22, .02, .62, .02, .8);
      Rc(.12, .49, .76, .02, 1); hatch(.12, .49, .76, .02, .02, .8); Rc(.12, .83, .76, .02, 1); hatch(.12, .83, .76, .02, .02, .8);
      F([[.12, .5], [.4, .5], [.4, .83], [.12, .83]], gl); F([[.62, .22], [.88, .22], [.88, .49], [.62, .49]], gl); F([[.12, .22], [.5, .12], [.88, .22], [.88, .24], [.12, .24]], wood);
      for (var s2 = 0; s2 < 10; s2++) { L(.42 + s2 * .02, .83 - s2 * .033, .44 + s2 * .02, .83 - s2 * .033, 1); L(.44 + s2 * .02, .83 - s2 * .033, .44 + s2 * .02, .797 - s2 * .033, 1); }
      L(.4, .5, .4, .83, .8, .6); L(.62, .24, .62, .49, .8, .6);
      for (s2 = 0; s2 < 5; s2++) L(.2 + s2 * .045, .22 + .002, .2 + s2 * .045, .17 - s2 * .005, .6, .6);
      person(.26, .83, .17); person(.7, .49, .15); person(.78, .49, .15); tree(.95, .84, .3); tree(.04, .84, .28);
    }
    var tot = 0; st.forEach(function (s3) { var l = 0; for (var q = 1; q < s3.p.length; q++) l += Math.hypot(s3.p[q][0] - s3.p[q - 1][0], s3.p[q][1] - s3.p[q - 1][1]); s3.l = l; tot += l; });
    return { st: st, fl: fl, tot: tot };
  };

  var size = function () {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = stage.clientWidth; H = stage.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.opacity = 1;
    var bw = W * .76, bh = Math.min(H * .66, bw * .66);
    box = { x: (W - bw) / 2, y: (H - bh) / 2 + H * .01, w: bw, h: bh };
  };

  var line = function (pts, k) {
    var L = 0, i, d = []; for (i = 1; i < pts.length; i++) { d.push(Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); L += d[i - 1]; }
    var want = L * k; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (i = 1; i < pts.length; i++) {
      if (want >= d[i - 1]) { ctx.lineTo(pts[i][0], pts[i][1]); want -= d[i - 1]; }
      else { var t = want / d[i - 1]; ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * t, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * t); break; }
    }
    ctx.stroke();
  };
  var ring = function (x, y, r, k) { ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); ctx.stroke(); };

  var frame = function (T) {
    var D = 12, cyc = Math.floor(T / D), u = (T % D) / D, k = cyc % 4;
    if (!SK[k]) SK[k] = build(k);
    var sk = SK[k];
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    var ink = dark ? "236,235,230" : "30,34,40", acc = dark ? "134,166,238" : "42,74,150";
    var R = rng(cyc + 7), b = box, px = Math.max(10, Math.min(12, W / 60));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);

    var draw = ease(clamp(u / .2)), pr = ease(clamp((u - .1) / .5)), col = ease(clamp((u - .5) / .18)), out = ease(clamp((u - .87) / .13));
    var la = (.5 - .22 * pr) * (1 - out), lk = draw * (1 - out * .9);
    var ax = [.1, .5, .9].map(function (f) { return b.x + b.w * (f + (R() - .5) * .06); });
    var ay = [.18, .52, .86].map(function (f) { return b.y + b.h * (f + (R() - .5) * .05); });

    /* colour washes */
    if (col > 0) {
      ctx.save(); ctx.globalAlpha = col * (1 - out) * (dark ? .8 : 1);
      sk.fl.forEach(function (f) { ctx.fillStyle = f.c; ctx.beginPath(); f.p.forEach(function (q, i) { var X = b.x + q[0] * b.w, Y = b.y + q[1] * b.h; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath(); ctx.fill(); });
      ctx.restore();
    }

    /* pencil sketch, drawn stroke by stroke */
    var want = sk.tot * pr * (1 - out), acc2 = 0, pen = null;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (var i = 0; i < sk.st.length && want > 0; i++) {
      var s = sk.st[i], kk = clamp(want / s.l);
      ctx.strokeStyle = "rgba(" + ink + "," + (.8 * s.a) + ")"; ctx.lineWidth = s.w * .95;
      line(s.p.map(function (q) { return [b.x + q[0] * b.w, b.y + q[1] * b.h]; }), kk);
      want -= s.l;
    }
    ctx.lineWidth = 1;

    ctx.strokeStyle = "rgba(" + ink + "," + la + ")"; ctx.fillStyle = "rgba(" + ink + "," + Math.min(.8, la * 1.6) + ")";
    ctx.font = "500 " + (px - 1) + "px 'Glacial Indifference', 'Gill Sans MT', Helvetica, sans-serif"; ctx.textBaseline = "middle"; ctx.textAlign = "center";

    ax.forEach(function (x, i) { line([[x, b.y - b.h * .13], [x, b.y + b.h * 1.12]], lk); if (lk > .6) { ring(x, b.y - b.h * .13 - px, px, 1); ctx.fillText("ABC"[i], x, b.y - b.h * .13 - px + .5); } });
    ay.forEach(function (y, i) { line([[b.x - b.w * .08, y], [b.x + b.w * 1.06, y]], lk * .8); if (lk > .6) { ring(b.x - b.w * .08 - px, y, px, 1); ctx.fillText(String(i + 1), b.x - b.w * .08 - px, y + .5); } });

    var dy = b.y + b.h * 1.12 + px * 1.6;
    if (dy < H - 6) {
      line([[ax[0], dy], [ax[2], dy]], lk);
      ax.forEach(function (x) { line([[x - 4, dy + 4], [x + 4, dy - 4]], lk); });
      if (lk > .7) for (var q = 0; q < 2; q++) ctx.fillText(String(Math.round((3000 + R() * 3000) / 50) * 50), (ax[q] + ax[q + 1]) / 2, dy - px * .8);
    }
    var lx = b.x + b.w * 1.06 + px * 1.4;
    if (lx < W - 30) {
      line([[lx, ay[0]], [lx, ay[2]]], lk);
      ay.forEach(function (y, i) { line([[lx - 6, y], [lx + 6, y]], lk); if (lk > .7) { ctx.textAlign = "left"; ctx.fillText("+" + (i * 3.3).toFixed(2), lx + 9, y - 1); ctx.textAlign = "center"; } });
    }
    var sx = ax[1] + (R() - .5) * b.w * .3;
    ctx.save(); ctx.setLineDash([9, 5, 2, 5]); ctx.strokeStyle = "rgba(" + acc + "," + la * 1.3 + ")"; line([[sx, b.y - b.h * .06], [sx, b.y + b.h * 1.05]], lk); ctx.restore();
    if (lk > .8) { ctx.strokeStyle = "rgba(" + acc + "," + la * 1.4 + ")"; ctx.fillStyle = "rgba(" + acc + "," + la * 1.6 + ")"; [b.y - b.h * .06 - px, b.y + b.h * 1.05 + px].forEach(function (y) { ring(sx, y, px * .85, 1); ctx.fillText("A", sx, y + .5); }); ctx.fillStyle = "rgba(" + ink + "," + Math.min(.8, la * 1.6) + ")"; }

    /* notes with leaders */
    var nk = ease(clamp((u - .45) / .2)) * (1 - out);
    if (nk > 0) {
      for (var n = 0; n < 3; n++) {
        var left = n % 2 === 0, tx = b.x + b.w * (.22 + R() * .56), ty = b.y + b.h * (.35 + R() * .45);
        var nar = W < 500, ex = left ? b.x + b.w * (nar ? .3 : .1) : b.x + b.w * (nar ? .72 : .9), ey = ty - b.h * (.12 + R() * .14);
        ctx.strokeStyle = "rgba(" + acc + "," + nk * .85 + ")"; ctx.fillStyle = "rgba(" + acc + "," + nk + ")";
        line([[tx, ty], [ex + (left ? b.w * .06 : -b.w * .06), ey], [ex, ey]], nk);
        ctx.beginPath(); ctx.arc(tx, ty, 2.4, 0, 7); ctx.fill();
        ctx.textAlign = left ? "right" : "left"; ctx.fillText(NOTES[(cyc * 3 + n * 4 + 1) % NOTES.length], ex + (left ? -5 : 5), ey - 1);
      }
      ctx.textAlign = "center";
    }

    /* sheet details */
    var sh = ease(clamp((u - .2) / .22)) * (1 - out);
    if (sh > 0) {
      var m = 14, tw = Math.min(W * .24, 150);
      ctx.save(); ctx.globalAlpha = sh;
      ctx.textAlign = "left"; ctx.fillStyle = "rgba(" + ink + ",.85)"; ctx.font = "700 " + (px + 1) + "px 'Glacial Indifference', Helvetica, sans-serif";
      ctx.fillText("STUDIO UNIT ZERO", m, m + px * .6);
      ctx.strokeStyle = "rgba(" + ink + ",.5)"; ctx.lineWidth = 1; line([[m, m + px * 1.8], [m + tw, m + px * 1.8]], 1);
      ctx.fillStyle = "rgba(" + ink + ",.22)";
      var rr = rng(cyc + 31); for (var q2 = 0; q2 < 4; q2++) ctx.fillRect(m, m + px * 2.8 + q2 * 6, tw * (.45 + rr() * .5), 2);
      ctx.fillStyle = "#e0a63a"; ctx.fillRect(m, m + px * 2.8 + 30, 16, 9);
      ctx.fillStyle = "rgba(" + ink + ",.6)"; ctx.font = "500 " + (px - 2) + "px 'Glacial Indifference', Helvetica, sans-serif"; ctx.fillText("SHEET 0" + (k + 1), m + 22, m + px * 2.8 + 35);
      if (W > 500) {
        var pw = Math.min(W * .15, 100), ph = pw * .72, pxx = W - pw - m, pyy = m + 2;
        ctx.strokeStyle = "rgba(" + ink + ",.55)"; ctx.lineWidth = 1.4;
        line([[pxx, pyy], [pxx + pw, pyy], [pxx + pw, pyy + ph], [pxx, pyy + ph], [pxx, pyy]], sh);
        ctx.lineWidth = .8;
        line([[pxx + pw * .38, pyy], [pxx + pw * .38, pyy + ph * .55]], sh); line([[pxx + pw * .38, pyy + ph * .55], [pxx + pw, pyy + ph * .55]], sh); line([[pxx + pw * .68, pyy + ph * .55], [pxx + pw * .68, pyy + ph]], sh);
        ctx.beginPath(); ctx.arc(pxx + pw * .38, pyy + ph * .8, pw * .1, -Math.PI / 2, 0); ctx.stroke();
        ctx.beginPath(); ctx.arc(pxx + pw * .68, pyy + ph * .55, pw * .09, 0, Math.PI / 2); ctx.stroke();
        ctx.fillStyle = "rgba(" + ink + ",.6)"; ctx.textAlign = "right"; ctx.fillText("PLAN 1:100", pxx + pw, pyy + ph + px * 1.1); ctx.textAlign = "left";
      }
      var by = H - m - 26; ctx.fillStyle = "rgba(" + ink + ",.2)";
      for (var z = 0; z < 5; z++) ctx.fillRect(m, by + z * 5, tw * (.35 + rr() * .6), 1.6);
      ctx.restore();
    }

    /* scale bar */
    ctx.strokeStyle = "rgba(" + ink + "," + la + ")"; ctx.fillStyle = "rgba(" + ink + "," + Math.min(.8, la * 1.6) + ")"; ctx.textAlign = "left"; ctx.textBaseline = "middle";
    ctx.font = "500 " + (px - 1) + "px 'Glacial Indifference', Helvetica, sans-serif";
    var sy = H - px * 1.6, sx0 = b.x + b.w * .45;
    if (sy > b.y + b.h * 1.12 + px * 3) { ctx.fillRect(sx0, sy - 1.5, 22, 3); ctx.fillRect(sx0 + 44, sy - 1.5, 22, 3); line([[sx0, sy], [sx0 + 88, sy]], lk); ctx.fillText("0   1   2   3  m", sx0 + 94, sy); }
  };

  size();
  window.addEventListener("resize", size);
  window.__fx = function (t) { frame(t); };
  if (reduce) { frame(12 * .6); return; }
  var T0 = performance.now();
  var loop = function (now) { if (!window.__freeze) frame(Math.max(0, (now - T0) / 1000)); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();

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

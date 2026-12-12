/* Studio Unit Zero — no dependencies.
   Nav toggle · header state · work filter · lightbox · scroll reveal */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ── mobile nav ─────────────────────────────────────────────────────── */

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("nav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
    });

    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        toggle.setAttribute("aria-expanded", "false");
        nav.classList.remove("is-open");
        toggle.focus();
      }
    });
  }

  /* ── header solid state ─────────────────────────────────────────────── */

  var header = document.querySelector(".site-header");

  if (header && document.body.classList.contains("has-hero")) {
    var setHeader = function () {
      header.classList.toggle("is-solid", window.scrollY > 60);
    };
    setHeader();
    window.addEventListener("scroll", setHeader, { passive: true });
  }

  /* ── homepage cover (timed slideshow) ──────────────────────────────────
     Crosses to the next .home-cover__img every 2-3 seconds (randomised
     per-transition so it doesn't feel mechanical). Stays on the first
     frame with reduced motion, or if there's only one image. */

  var cover = document.querySelector("[data-banner]");

  if (cover) {
    var track = cover.querySelector("[data-banner-track]");
    var slides = Array.prototype.slice.call(track.children);
    var total = slides.length;
    var counter = cover.querySelector("[data-cover-n]");
    var bar = cover.querySelector("[data-cover-bar]");
    var idx = 0, timer = null, dragging = false;

    slides.forEach(function (f) { var im = f.querySelector("img"); if (im) im.loading = "eager"; });
    if (total > 1) track.appendChild(slides[0].cloneNode(true)); /* seamless loop */
    track.querySelectorAll("img").forEach(function (im, i) { if (i === total) im.alt = ""; });

    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    var paint = function () {
      var n = ((idx % total) + total) % total;
      if (counter) counter.textContent = pad(n + 1);
      if (bar) bar.style.setProperty("--p", String((n + 1) / total));
    };
    var moveTo = function (i, animate) {
      track.style.transition = animate && !reduceMotion ? "transform .95s cubic-bezier(.22,.61,.36,1)" : "none";
      track.style.transform = "translate3d(" + (-i * 100) + "%,0,0)";
      idx = i; paint();
    };
    var next = function () {
      if (idx >= total) moveTo(0, false);
      void track.offsetWidth;
      moveTo(idx + 1, true);
      if (idx === total) {
        setTimeout(function () { if (idx === total) { moveTo(0, false); } }, 1000);
      }
    };
    var prev = function () {
      if (idx <= 0) { moveTo(total, false); void track.offsetWidth; }
      moveTo(idx - 1, true);
    };
    var schedule = function () {
      clearTimeout(timer);
      if (reduceMotion || total < 2 || document.hidden) return;
      timer = setTimeout(function () { next(); schedule(); }, 3800);
    };
    paint(); schedule();
    document.addEventListener("visibilitychange", schedule);

    var sx = null, sy = 0, swiped = false;
    cover.addEventListener("click", function (e) { if (swiped) { e.preventDefault(); e.stopPropagation(); } }, true);
    cover.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; dragging = true; });
    cover.addEventListener("pointerup", function (e) {
      if (sx === null) return;
      var dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) { swiped = true; setTimeout(function () { swiped = false; }, 350); dx < 0 ? next() : prev(); schedule(); }
    });
    cover.addEventListener("pointercancel", function () { sx = null; });
  }

  /* ── work filter ────────────────────────────────────────────────────── */

  var filters = document.querySelector("[data-filters]");

  if (filters) {
    var cards = Array.prototype.slice.call(
      document.querySelectorAll("[data-type]")
    );
    var empty = document.querySelector("[data-empty]");

    var apply = function (type, push) {
      cards.forEach(function (card) {
        card.hidden = type !== "all" && card.dataset.type !== type;
      });

      filters.querySelectorAll(".filters__btn").forEach(function (btn) {
        btn.setAttribute("aria-pressed", String(btn.dataset.filter === type));
      });

      if (empty) {
        empty.hidden = cards.some(function (c) {
          return !c.hidden;
        });
      }

      if (push) {
        var url = type === "all" ? location.pathname : "?type=" + type;
        history.pushState({ type: type }, "", url);
      }
    };

    filters.addEventListener("click", function (e) {
      var btn = e.target.closest(".filters__btn");
      if (btn) apply(btn.dataset.filter, true);
    });

    window.addEventListener("popstate", function () {
      apply(new URLSearchParams(location.search).get("type") || "all", false);
    });

    apply(new URLSearchParams(location.search).get("type") || "all", false);
  }

  /* ── lightbox ───────────────────────────────────────────────────────── */

  var dialog = document.querySelector("dialog.lightbox");

  if (dialog && typeof dialog.showModal === "function") {
    var shots = Array.prototype.slice.call(document.querySelectorAll(".zoomable"));
    var view = dialog.querySelector(".lightbox__img");
    var count = dialog.querySelector(".lightbox__count");
    var current = 0;

    var show = function (i) {
      current = (i + shots.length) % shots.length;
      var img = shots[current];
      view.src = img.dataset.full || img.currentSrc || img.src;
      view.alt = img.alt;
      if (count) count.textContent = current + 1 + " / " + shots.length;
    };

    shots.forEach(function (img, i) {
      img.addEventListener("click", function () {
        show(i);
        dialog.showModal();
      });
    });

    dialog.addEventListener("click", function (e) {
      var action = e.target.closest("[data-lb]");
      if (!action) {
        if (e.target === dialog || e.target === view) dialog.close();
        return;
      }
      if (action.dataset.lb === "close") dialog.close();
      if (action.dataset.lb === "prev") show(current - 1);
      if (action.dataset.lb === "next") show(current + 1);
    });

    dialog.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(current - 1);
      if (e.key === "ArrowRight") show(current + 1);
    });

    dialog.addEventListener("close", function () {
      view.removeAttribute("src");
    });
  }

  /* ── scroll reveal ──────────────────────────────────────────────────── */

  var targets = document.querySelectorAll(".reveal");

  if (reduceMotion || !("IntersectionObserver" in window)) {
    targets.forEach(function (el) {
      el.classList.add("is-in");
    });
  } else {
    var io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 }
    );
    targets.forEach(function (el) {
      io.observe(el);
    });
  }

  /* ── day / night theme (by the visitor's local time) ────────────────── */

  var applyTheme = function () {
    var h = new Date().getHours();
    document.documentElement.setAttribute("data-theme", h >= 6 && h < 18 ? "light" : "dark");
  };
  applyTheme();
  setInterval(applyTheme, 600000);

  /* ── header hides on scroll down, returns on scroll up ──────────────── */

  if (header && !reduceMotion) {
    var lastY = window.scrollY;
    window.addEventListener("scroll", function () {
      var y = window.scrollY, d = y - lastY;
      if (Math.abs(d) < 6) return;
      var open = nav && nav.classList.contains("is-open");
      header.classList.toggle("is-hidden", d > 0 && y > 240 && !open);
      lastY = y;
    }, { passive: true });
  }

  /* ── soft page transitions between internal pages ───────────────────── */

  if (!reduceMotion && document.body.animate) {
    document.body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease-out" });
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute("download")) return;
      var u;
      try { u = new URL(a.href, location.href); } catch (err) { return; }
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.hash) || !/\.html$|\/$/.test(u.pathname)) return;
      e.preventDefault();
      document.body.style.transition = "opacity .28s ease";
      document.body.style.opacity = "0";
      setTimeout(function () { location.href = u.href; }, 280);
    });
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) { document.body.style.opacity = ""; }
    });
  }

  /* ── studio door ──────────────────────────────────────────────────────
     Desktop: type the word "studio" (no visible link). Touch (iPad / phone): double-tap
     the picture on the Contact page. One constant below sets the target. */

  var STUDIO_CONSOLE_URL = "https://studio.studiounitzero.in";

  var openDoor = function () {
    var veil = document.createElement("div");
    veil.className = "gate-fade";
    veil.style.cssText = "position:fixed;inset:0;background:var(--paper,#fff);opacity:0;z-index:9999;transition:opacity .3s";
    document.body.appendChild(veil);
    requestAnimationFrame(function () { veil.style.opacity = "1"; });
    setTimeout(function () { location.href = STUDIO_CONSOLE_URL; }, 320);
  };

  var seq = "", seqAt = 0;
  document.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (!e.key || e.key.length !== 1) return;
    var now = Date.now();
    if (now - seqAt > 1500) seq = "";
    seqAt = now;
    seq = (seq + e.key.toLowerCase()).slice(-6);
    if (seq === "studio") { seq = ""; openDoor(); }
  });

  var gate = document.querySelector("[data-gate]");
  if (gate) {
    var lastTap = 0, lx = 0, ly = 0;
    gate.addEventListener("pointerup", function (e) {
      if (e.pointerType === "mouse") return;
      var now = Date.now();
      if (now - lastTap < 400 && Math.abs(e.clientX - lx) < 40 && Math.abs(e.clientY - ly) < 40) {
        lastTap = 0;
        openDoor();
      } else {
        lastTap = now; lx = e.clientX; ly = e.clientY;
      }
    });
    gate.addEventListener("dblclick", function () {
      if (window.matchMedia("(pointer: coarse)").matches) openDoor();
    });
  }

  /* ── welcoming call-out above the footer (all pages except Contact) ──── */

  var foot = document.querySelector(".site-footer");
  var brandLink = document.querySelector(".brand");
  if (foot && brandLink && !document.body.classList.contains("fixed")) {
    var base = (brandLink.getAttribute("href") || "index.html").replace(/index\.html$/, "");
    var cta = document.createElement("section");
    cta.className = "cta-soft";
    cta.innerHTML = '<div class="cta-soft__in"><div><h2 class="cta-soft__t">Have a project in mind?</h2><p class="cta-soft__s">We would love to hear about it.</p></div><a class="btn-pill" href="' + base + 'contact.html">Let\u2019s talk</a></div>';
    foot.parentNode.insertBefore(cta, foot);
  }


  /* ── current year ───────────────────────────────────────────────────── */

  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();

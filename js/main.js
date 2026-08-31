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

  var cover = document.querySelector("[data-cover]");

  if (cover) {
    var frames = Array.prototype.slice.call(
      cover.querySelectorAll(".home-cover__img")
    );
    var activeIndex = 0;

    var advance = function () {
      var next = (activeIndex + 1) % frames.length;
      frames[activeIndex].classList.remove("is-active");
      frames[next].classList.add("is-active");
      activeIndex = next;
      scheduleNext();
    };

    var scheduleNext = function () {
      var delay = 2000 + Math.random() * 1000; // 2-3s
      setTimeout(advance, delay);
    };

    if (!reduceMotion && frames.length > 1) {
      scheduleNext();
    }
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

  /* ── current year ───────────────────────────────────────────────────── */

  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });
})();

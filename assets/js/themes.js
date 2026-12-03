/* Shared behaviour for the EventLink-style themes
   (emerald, palace, amalfi, velvet, olive).
   The intro animation itself is pure CSS keyed off body.opening;
   <body data-open-ms="..."> sets how long it runs before the content shows.
   Optional hooks a theme can opt into from its markup:
     .intro.keep      intro stays on screen (pointer-events off) as a frame
     [data-split]     text is split into <span style="--i"> per character
     [data-scroll]    gets --p = 0..1 as it travels through the viewport
                      (data-scroll=".sel" sets it on those descendants instead)
     .track           horizontal album: dots, arrows, wheel + keys, .active panel
     .spotlight       follows the pointer via --mx / --my
   Events for motion.js: "invite:open" on document, "invite:page" on each newly active .panel.
   Listens for "invite:lang" from locale.js. */
(function () {
  "use strict";

  var WEDDING_DATE = new Date("2026-12-18T14:00:00+07:00");
  var CELEBRATION_ENDS = new Date("2026-12-20T00:00:00+07:00");

  var body = document.body;
  var intro = document.querySelector(".intro");
  var content = document.querySelector(".content");
  var track = document.querySelector(".track");
  var openMs = parseInt(body.getAttribute("data-open-ms"), 10) || 1600;

  var root = document.documentElement;
  function khmer() { return root.lang === "km"; }
  function digits(s) {
    return khmer() ? s.replace(/\d/g, function (d) { return "០១២៣៤៥៦៧៨៩"[d]; }) : s;
  }

  /* ---------- Split text into characters ---------- */
  function split(el) {
    var text = el.textContent;
    el.setAttribute("aria-label", text);
    el.textContent = "";
    // Khmer subscripts and vowel signs can't sit in a box of their own, so split by word
    (khmer() ? text.split(/(\s+)/) : text.split("")).forEach(function (ch, i) {
      var s = document.createElement("span");
      s.textContent = ch === " " ? " " : ch;
      s.setAttribute("aria-hidden", "true");
      s.style.setProperty("--i", i);
      el.appendChild(s);
    });
  }
  document.querySelectorAll("[data-split]").forEach(split);

  /* ---------- Scroll reveals ---------- */
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.15 });
  function revealAll() {
    document.querySelectorAll(".rv").forEach(function (el) { io.observe(el); });
  }

  /* ---------- Intro ---------- */
  var opened = false;
  function openIt() {
    if (opened) return;
    opened = true;
    body.classList.add("opening");
    setTimeout(function () {
      if (intro.classList.contains("keep")) intro.setAttribute("aria-hidden", "true");
      else intro.classList.add("gone");
      content.classList.add("show");
      body.classList.add("opened");
      body.classList.remove("locked");
      window.scrollTo(0, 0);
      revealAll();
      if (track) setActive(0);
      document.dispatchEvent(new CustomEvent("invite:open"));
    }, openMs);
  }
  if (intro) {
    body.classList.add("locked");
    intro.setAttribute("tabindex", "0");
    intro.setAttribute("role", "button");
    intro.addEventListener("click", openIt);
    intro.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openIt(); }
    });
    intro.focus({ preventScroll: true });
  } else {
    if (content) content.classList.add("show");
    body.classList.add("opened");
    revealAll();
    document.dispatchEvent(new CustomEvent("invite:open"));
  }

  /* ---------- Scroll progress (--p) ---------- */
  var progressEls = Array.prototype.slice.call(document.querySelectorAll("[data-scroll]"));
  var progressTargets = progressEls.map(function (el) {
    var sel = el.getAttribute("data-scroll");
    return sel ? Array.prototype.slice.call(el.querySelectorAll(sel)) : [el];
  });
  var ticking = false;
  function updateProgress() {
    ticking = false;
    var vh = window.innerHeight;
    progressEls.forEach(function (el, i) {
      var r = el.getBoundingClientRect();
      var p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height))).toFixed(4);
      progressTargets[i].forEach(function (t) { t.style.setProperty("--p", p); });
    });
  }
  if (progressEls.length) {
    window.addEventListener("scroll", function () {
      if (!ticking) { ticking = true; requestAnimationFrame(updateProgress); }
    }, { passive: true });
    window.addEventListener("resize", updateProgress);
    updateProgress();
  }

  /* ---------- Spotlight ---------- */
  var spot = document.querySelector(".spotlight");
  if (spot) {
    window.addEventListener("pointermove", function (e) {
      spot.style.setProperty("--mx", e.clientX + "px");
      spot.style.setProperty("--my", e.clientY + "px");
      spot.classList.add("follow");
    }, { passive: true });
  }

  /* ---------- Horizontal album ---------- */
  var panels = track ? Array.prototype.slice.call(track.querySelectorAll(".panel")) : [];
  var current = -1;
  var dotsWrap = document.querySelector(".pager-dots");
  var counter = document.querySelector(".pager-count");
  function setActive(i) {
    if (i === current) return;
    current = i;
    panels.forEach(function (p, j) { p.classList.toggle("active", j === i); });
    if (dotsWrap) {
      Array.prototype.forEach.call(dotsWrap.children, function (d, j) {
        d.classList.toggle("on", j === i);
        d.setAttribute("aria-current", j === i ? "step" : "false");
      });
    }
    updateCounter();
    panels[i].dispatchEvent(new CustomEvent("invite:page", { bubbles: true }));
  }
  function updateCounter() {
    if (counter) counter.textContent = digits(String(current + 1).padStart(2, "0") + " / " + String(panels.length).padStart(2, "0"));
  }
  function goTo(i) {
    i = Math.max(0, Math.min(panels.length - 1, i));
    track.scrollTo({ left: panels[i].offsetLeft, behavior: "smooth" });
  }
  if (track && panels.length) {
    if (dotsWrap) {
      panels.forEach(function (p, i) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-label", "Go to " + (p.getAttribute("data-title") || "page " + (i + 1)));
        b.addEventListener("click", function () { goTo(i); });
        dotsWrap.appendChild(b);
      });
    }
    var prev = document.querySelector(".pager-prev");
    var next = document.querySelector(".pager-next");
    if (prev) prev.addEventListener("click", function () { goTo(current - 1); });
    if (next) next.addEventListener("click", function () { goTo(current + 1); });
    track.addEventListener("scroll", function () {
      setActive(Math.round(track.scrollLeft / track.clientWidth));
    }, { passive: true });
    document.addEventListener("keydown", function (e) {
      if (!body.classList.contains("opened") || (lb && lb.classList.contains("active"))) return;
      if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); goTo(current + 1); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); goTo(current - 1); }
    });
    // Desktop mouse wheels only scroll vertically: turn a wheel flick into a page turn
    // once the panel itself has no more vertical room in that direction.
    var wheelLock = 0;
    track.addEventListener("wheel", function (e) {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      var panel = panels[current];
      var inner = panel && panel.querySelector(".panel-in");
      if (inner) {
        var atTop = inner.scrollTop <= 0;
        var atEnd = inner.scrollTop + inner.clientHeight >= inner.scrollHeight - 2;
        if ((e.deltaY > 0 && !atEnd) || (e.deltaY < 0 && !atTop)) return;
      }
      e.preventDefault();
      var now = Date.now();
      if (now - wheelLock < 700) return;
      wheelLock = now;
      goTo(current + (e.deltaY > 0 ? 1 : -1));
    }, { passive: false });
  }

  /* ---------- Countdown ---------- */
  var cd = {};
  ["days", "hours", "minutes", "seconds"].forEach(function (k) {
    cd[k] = document.querySelector('[data-cd="' + k + '"]');
  });
  function pad(n) { return String(n).padStart(2, "0"); }
  function restartAnimation(el, className) {
    el.classList.remove(className);
    void el.offsetWidth;
    el.classList.add(className);
  }
  function digitSpan(ch) {
    var span = document.createElement("span");
    span.className = "digit";
    span.appendChild(document.createElement("i")).textContent = ch;
    return span;
  }
  // each digit is its own span, so a theme can roll only the digits that changed (16 → 15 moves the 6 alone)
  function set(el, v) {
    v = digits(v);
    if (el.textContent === v) return;
    var chars = v.split("");
    var spans = el.querySelectorAll(".digit");
    if (spans.length !== chars.length) {
      el.textContent = "";
      chars.forEach(function (ch) { el.appendChild(digitSpan(ch)); });
    } else {
      chars.forEach(function (ch, i) {
        var shown = spans[i].firstChild;
        if (shown.textContent === ch) return;
        spans[i].setAttribute("data-old", shown.textContent);
        shown.textContent = ch;
        restartAnimation(spans[i], "flip");
      });
    }
    // themes can also animate the whole .num.flip (e.g. a flip-clock turn)
    restartAnimation(el, "flip");
  }
  var countdownBox = document.querySelector(".countdown");
  var countdownMessages = Array.prototype.slice.call(document.querySelectorAll("[data-cd-msg]"));
  function showMessage(now) {
    var phase = now < CELEBRATION_ENDS ? "during" : "after";
    countdownBox.hidden = true;
    countdownMessages.forEach(function (m) { m.hidden = m.getAttribute("data-cd-msg") !== phase; });
  }
  function tick() {
    var now = new Date();
    if (now >= WEDDING_DATE && countdownMessages.length) return showMessage(now);
    var diff = Math.max(0, WEDDING_DATE - now);
    set(cd.days, String(Math.floor(diff / 86400000)));
    set(cd.hours, pad(Math.floor((diff / 3600000) % 24)));
    set(cd.minutes, pad(Math.floor((diff / 60000) % 60)));
    set(cd.seconds, pad(Math.floor((diff / 1000) % 60)));
  }
  // wake just after each whole second of the countdown; a plain 1s interval drifts against
  // the clock and makes some seconds change early and others late
  function tickOnTheSecond() {
    tick();
    var remaining = WEDDING_DATE - new Date();
    setTimeout(tickOnTheSecond, remaining > 0 ? remaining % 1000 + 15 : 1000);
  }
  if (cd.days) tickOnTheSecond();

  /* ---------- Language switch (locale.js has already swapped the text) ---------- */
  document.addEventListener("invite:lang", function () {
    document.querySelectorAll("[data-split]").forEach(split);
    if (cd.days) tick();
    if (track && current >= 0) updateCounter();
  });

  /* ---------- Lightbox ---------- */
  var imgs = Array.prototype.slice.call(document.querySelectorAll(".gallery img"));
  var lb = document.querySelector(".lightbox");
  if (lb && imgs.length) {
    var lbImg = lb.querySelector("img"), lbCount = lb.querySelector(".lx-count"), cur = 0;
    var SWIPE_PX = 50;
    var show = function (i, from) {
      cur = i;
      lbImg.src = imgs[i].src;
      lbImg.alt = imgs[i].alt;
      if (lbCount) lbCount.textContent = digits((i + 1) + " / " + imgs.length);
      lbImg.classList.remove("from-left", "from-right");
      if (!from) return;
      void lbImg.offsetWidth;
      lbImg.classList.add("from-" + from);
    };
    var close = function () { lb.classList.remove("active"); };
    var step = function (n) { show((cur + n + imgs.length) % imgs.length, n > 0 ? "right" : "left"); };

    var dragStartX = null;
    lbImg.draggable = false;
    lbImg.addEventListener("pointerdown", function (e) {
      dragStartX = e.clientX;
      lbImg.setPointerCapture(e.pointerId);
      lbImg.classList.add("dragging");
    });
    lbImg.addEventListener("pointermove", function (e) {
      if (dragStartX !== null) lbImg.style.translate = (e.clientX - dragStartX) + "px 0";
    });
    var endDrag = function (e) {
      if (dragStartX === null) return;
      var dx = e.clientX - dragStartX;
      dragStartX = null;
      lbImg.classList.remove("dragging");
      lbImg.style.translate = "";
      if (Math.abs(dx) > SWIPE_PX) step(dx < 0 ? 1 : -1);
    };
    lbImg.addEventListener("pointerup", endDrag);
    lbImg.addEventListener("pointercancel", endDrag);
    imgs.forEach(function (im, i) {
      im.addEventListener("click", function () { show(i); lb.classList.add("active"); });
    });
    lb.querySelector(".lx-close").addEventListener("click", close);
    lb.querySelector(".lx-prev").addEventListener("click", function () { step(-1); });
    lb.querySelector(".lx-next").addEventListener("click", function () { step(1); });
    lb.addEventListener("click", function (e) { if (e.target === lb) close(); });
    document.addEventListener("keydown", function (e) {
      if (!lb.classList.contains("active")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") step(-1);
      else if (e.key === "ArrowRight") step(1);
    });
  }
})();

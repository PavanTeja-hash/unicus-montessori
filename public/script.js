/* Unicus Montessori v3 */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var touchy = matchMedia("(pointer: coarse)").matches || innerWidth < 760;
  var WA = "919000000000"; /* placeholder: swap for the school's WhatsApp */
  var UM = window.UM = { touchy: touchy, reduce: reduce };
  $("#yr").textContent = new Date().getFullYear();

  /* media helpers: Unsplash photos and Mixkit videos (720p with a 360p fallback) */
  function U(id, w) { return "https://images.unsplash.com/photo-" + id + "?auto=format&fit=crop&w=" + (w || 1600) + "&q=75"; }
  function loadVid(v, id) {
    if (!v || !id || v.dataset.ld) return; v.dataset.ld = "1";
    ["720", "360"].forEach(function (q) { var s = document.createElement("source"); s.src = "https://assets.mixkit.co/videos/" + id + "/" + id + "-" + q + ".mp4"; s.type = "video/mp4"; v.appendChild(s); });
    v.load();
  }
  /* entrance animation helper: switches off CSS transitions while GSAP runs, then hands control back to CSS */
  function enter(targets, vars) {
    var els = gsap.utils.toArray(targets); if (!els.length) return;
    els.forEach(function (e) { e.style.transition = "none"; });
    vars.clearProps = "transition,transform,opacity";
    return gsap.from(els, vars);
  }
  function safePlay(v) { if (!v) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); }

  if (!window.gsap) { document.body.classList.remove("is-loading"); $("#loader").classList.add("is-gone"); return; }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- smooth scroll on desktop ---------- */
  var lenis = null;
  if (!reduce && !touchy && window.Lenis) {
    lenis = new Lenis({ lerp: .1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  UM.lenis = lenis;
  function scrollY_() { return lenis ? lenis.scroll : window.scrollY; }

  /* ---------- menu links and back to top: smooth scroll ---------- */
  function easeIO(t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  var pageEls = [document.querySelector("main"), document.querySelector(".foot")], moving = false;
  function land(y) {
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo({ top: y, behavior: "instant" });
    ScrollTrigger.update();
  }
  function smoothTo(target) {
    if (moving) return;
    var y = target === 0 ? 0 : Math.max(0, target.getBoundingClientRect().top + scrollY_() - 66);
    if (reduce) { land(y); return; }
    var down = y > scrollY_(); moving = true;
    // fake smooth scroll: the page whooshes out in the travel direction, we jump, the new section whooshes in
    gsap.to(pageEls, { y: down ? -80 : 80, opacity: 0, filter: "blur(10px)", duration: .3, ease: "power2.in", onComplete: function () {
      land(y);
      gsap.fromTo(pageEls, { y: down ? 110 : -110, opacity: 0, filter: "blur(10px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: .65, ease: "power3.out", clearProps: "transform,filter,opacity", onComplete: function () { moving = false; ScrollTrigger.refresh(); } });
    } });
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var id = a.getAttribute("href"); if (id.length < 2) return;
    e.preventDefault(); closeMenu();
    if (id === "#top") { smoothTo(0); return; }
    var t = $(id); if (t) smoothTo(t);
  });

  /* ---------- nav: transparent on the hero, solid after ---------- */
  var nav = $("#nav"), prog = $("#nav-prog"), solid = null;
  function onScroll() {
    var y = scrollY_(), s = y > 40;
    if (s !== solid) { solid = s; nav.classList.toggle("is-solid", s); }
    var max = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = "scaleX(" + (max > 0 ? y / max : 0).toFixed(4) + ")";
  }
  if (lenis) lenis.on("scroll", onScroll);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  var burger = $("#burger"), mnav = $("#mnav");
  function closeMenu() { mnav.hidden = true; burger.setAttribute("aria-expanded", "false"); nav.classList.remove("is-menu"); }
  burger.addEventListener("click", function () { var o = mnav.hidden; mnav.hidden = !o; burger.setAttribute("aria-expanded", String(o)); nav.classList.toggle("is-menu", o); });

  /* ---------- hero video: always playing, no controls ---------- */
  var hv = $("#hero-vid");
  hv.muted = true; hv.defaultMuted = true; hv.setAttribute("muted", "");
  function keepPlaying() { if (hv.paused && !document.hidden) safePlay(hv); }
  safePlay(hv);
  ["pause", "stalled", "suspend", "canplay", "loadeddata"].forEach(function (n) { hv.addEventListener(n, function () { setTimeout(keepPlaying, 150); }); });
  document.addEventListener("visibilitychange", keepPlaying);
  ["pointerdown", "touchstart", "keydown", "scroll"].forEach(function (n) { addEventListener(n, keepPlaying, { passive: true, once: true }); });
  setInterval(keepPlaying, 2500);
  gsap.to(hv, { scale: 1.16, yPercent: 6, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  gsap.to(".hero__copy", { y: -70, opacity: 0, ease: "none", scrollTrigger: { trigger: ".hero", start: "45% top", end: "bottom top", scrub: true } });

  /* ---------- loader: letters drop in like toys, crayon curtains wipe away ---------- */
  var loader = $("#loader");
  var letters = $$("#loader-word span"), lpath = $("#ld-path"), lsvg = $("#ld-svg"), pen = $("#ld-pen");
  var LEN = lpath.getTotalLength();
  lpath.style.strokeDasharray = LEN + " " + (LEN + 20); lpath.style.strokeDashoffset = LEN + 10;
  gsap.set(letters, { yPercent: -170, opacity: 0 });
  function penAt(f) {
    var pt = lpath.getPointAtLength(LEN * f), m = lsvg.getScreenCTM(), box = lsvg.parentNode.getBoundingClientRect();
    var x = pt.x * m.a + m.e - box.left, y = pt.y * m.d + m.f - box.top;
    pen.style.transform = "translate(" + (x - 1.3) + "px," + (y - 9) + "px) rotate(-38deg)";
  }
  var draw = { f: 0 };
  var tl = gsap.timeline();
  tl.to(letters, { yPercent: 0, opacity: 1, duration: .95, ease: "bounce.out", stagger: .09 })
    .add(function () { penAt(0); lpath.style.visibility = "visible"; })
    .to(pen, { opacity: 1, duration: .2 }, "-=.15")
    .to(draw, { f: 1, duration: 1.15, ease: "power1.inOut", onUpdate: function () { lpath.style.strokeDashoffset = (LEN * (1 - draw.f)).toFixed(2); penAt(draw.f); } })
    .to(pen, { opacity: 0, x: "+=30", y: "-=30", duration: .35, ease: "power2.in" })
    .from(".loader__sub", { y: 12, opacity: 0, duration: .45, ease: "power3.out" }, "-=.25")
    .to(letters, { y: -22, rotation: function (i) { return i % 2 ? 8 : -8; }, duration: .2, stagger: .05, yoyo: true, repeat: 1, ease: "power2.out" }, "+=.05")
    .add(function () { openSite(); })
    .fromTo(loader, { clipPath: "inset(0% 0% 0% 0% round 0px)" }, { clipPath: "inset(0% 0% 100% 0% round 0px 0px 48px 48px)", duration: .95, ease: "power4.inOut" })
    .add(function () { loader.classList.add("is-gone"); });
  if (reduce) tl.progress(1);

  function openSite() {
    var heroBits = ".hero__kick,.hero__sub,.hero__cta";
    gsap.set(".hero__t .ln > span", { yPercent: 112 });
    gsap.set(heroBits, { opacity: 0, y: 18 });
    document.body.classList.remove("is-loading");
    if (lenis) lenis.start();
    gsap.to(".hero__t .ln > span", { yPercent: 0, duration: 1.15, stagger: .11, ease: "power4.out", delay: .25 });
    gsap.to(heroBits, { opacity: 1, y: 0, duration: .9, stagger: .07, delay: .55, ease: "power3.out" });
    gsap.from(".hero .dd", { scale: 0, opacity: 0, duration: 1, stagger: .12, delay: .6, ease: "back.out(2)" });
    ScrollTrigger.refresh();
  }

  /* ---------- headings: letters rise, grouped by word so words never break ---------- */
  function splitH(h) {
    if (h.dataset.split === "1") return; h.dataset.split = "1";
    function wrapNode(node) {
      if (node.nodeType === 3) {
        var frag = document.createDocumentFragment();
        node.nodeValue.split(/(\s+)/).forEach(function (w) {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(" ")); return; }
          var wd = document.createElement("span"); wd.style.cssText = "display:inline-block;white-space:nowrap";
          w.split("").forEach(function (c) {
            var ch = document.createElement("span"); ch.style.cssText = "display:inline-block;overflow:hidden;vertical-align:bottom;padding-bottom:.06em;margin-bottom:-.06em";
            var inn = document.createElement("span"); inn.className = "chi"; inn.style.cssText = "display:inline-block"; inn.textContent = c;
            ch.appendChild(inn); wd.appendChild(ch);
          });
          frag.appendChild(wd);
        });
        node.parentNode.replaceChild(frag, node);
      } else if (node.nodeType === 1 && node.tagName !== "BR") {
        Array.prototype.slice.call(node.childNodes).forEach(wrapNode);
      }
    }
    Array.prototype.slice.call(h.childNodes).forEach(wrapNode);
    gsap.from(h.querySelectorAll(".chi"), { yPercent: 110, rotation: 8, duration: .9, ease: "back.out(1.6)", stagger: .016, scrollTrigger: { trigger: h, start: "top 88%", once: true } });
  }
  $$(".h2").forEach(splitH);

  /* ---------- doodles draw themselves as you scroll, then drift ---------- */
  $$("main .dd:not(.hero .dd)").forEach(function (d) {
    gsap.fromTo(d, { strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: "none", scrollTrigger: { trigger: d, start: "top 92%", end: "top 45%", scrub: true } });
  });

  /* ---------- trust counters ---------- */
  $$(".count").forEach(function (el) {
    var to = Number(el.dataset.to) || 0; el.textContent = "0";
    gsap.to({ v: 0 }, { v: to, duration: 1.5, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 92%", once: true }, onUpdate: function () { el.textContent = Math.round(this.targets()[0].v); } });
  });
  gsap.from(".trust__cell", { y: 24, opacity: 0, duration: .8, stagger: .08, ease: "power3.out", scrollTrigger: { trigger: ".trust", start: "top 92%", once: true } });

  /* ---------- philosophy list ---------- */
  gsap.from("#philo-list li", { x: -40, opacity: 0, duration: .9, stagger: .1, ease: "power3.out", scrollTrigger: { trigger: "#philo-list", start: "top 85%", once: true } });
  /* hover peek: the row's photo floats up big and follows the cursor */
  (function () {
    var list = document.getElementById("philo-list");
    if (!list || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var rows = [].slice.call(list.querySelectorAll("li"));
    var peek = document.createElement("div");
    peek.className = "peek";
    peek.setAttribute("aria-hidden", "true");
    rows.forEach(function (li) {
      var src = li.querySelector("img").getAttribute("src").replace("w=600", "w=900");
      var im = document.createElement("img");
      im.src = src; im.alt = ""; im.decoding = "async";
      peek.appendChild(im);
    });
    document.body.appendChild(peek);
    var ims = [].slice.call(peek.children);
    var xTo = gsap.quickTo(peek, "x", { duration: .7, ease: "power3.out" });
    var yTo = gsap.quickTo(peek, "y", { duration: .7, ease: "power3.out" });
    var rTo = gsap.quickTo(peek, "rotation", { duration: .9, ease: "power3.out" });
    var lastX = 0, active = -1, shown = false;
    function place(e) {
      var r = list.getBoundingClientRect();
      xTo(r.right + 28 + (e.clientX - r.left) / r.width * 24);
      yTo(gsap.utils.clamp(80, innerHeight - 270, e.clientY - 125));
      rTo(gsap.utils.clamp(-9, 9, (e.clientX - lastX) * .7)); lastX = e.clientX;
    }
    function show(i) {
      if (i === active) return;
      ims.forEach(function (im, j) {
        gsap.to(im, j === i
          ? { opacity: 1, scale: 1, clipPath: "inset(0% 0% 0% 0% round 18px)", duration: .75, ease: "expo.out", overwrite: true }
          : { opacity: 0, scale: 1.12, duration: .5, ease: "power2.out", overwrite: true });
      });
      active = i;
    }
    gsap.set(peek, { xPercent: 0, yPercent: 0, scale: .4, opacity: 0 });
    gsap.set(ims, { opacity: 0, scale: 1.12, clipPath: "inset(12% 12% 12% 12% round 18px)" });
    rows.forEach(function (li, i) {
      li.addEventListener("mouseenter", function (e) {
        if (!shown) { var r = list.getBoundingClientRect(); gsap.set(peek, { x: r.right + 28, y: gsap.utils.clamp(80, innerHeight - 270, e.clientY - 125) }); lastX = e.clientX; }
        shown = true;
        gsap.to(peek, { scale: 1, opacity: 1, duration: .7, ease: "back.out(1.6)", overwrite: "auto" });
        show(i);
      });
      li.addEventListener("mousemove", place);
      li.addEventListener("mouseenter", place);
    });
    list.addEventListener("mouseleave", function () {
      shown = false; active = -1;
      gsap.to(peek, { scale: .4, opacity: 0, rotation: 0, duration: .45, ease: "power3.in", overwrite: "auto" });
      gsap.to(ims, { opacity: 0, scale: 1.12, clipPath: "inset(12% 12% 12% 12% round 18px)", duration: .45, delay: .1 });
    });
  })();

  gsap.from(".philo__lead", { y: 24, opacity: 0, duration: .9, ease: "power3.out", scrollTrigger: { trigger: ".philo__lead", start: "top 90%", once: true } });

  /* ---------- alphabet marquee, 1.25x ---------- */
  var lr = $("#letters-row");
  if (lr) {
    var copy = lr.innerHTML; lr.innerHTML = copy + copy + copy;
    var lx = 0, lw = lr.scrollWidth / 3;
    addEventListener("resize", function () { lw = lr.scrollWidth / 3; });
    gsap.ticker.add(function (t, dt) {
      var v = lenis ? Math.abs(lenis.velocity) : 0;
      lx -= (0.75 + Math.min(v, 30) * .35) * dt / 16;
      if (lx <= -lw) lx += lw;
      lr.style.transform = "translate3d(" + lx + "px,0,0)";
    });
  }

  /* ---------- programs: deal in, tilt, play video, flip ---------- */
  var cards = $$(".pc");
  enter(cards, { y: 140, rotation: function (i) { return [-9, 5, -5, 9][i] || 0; }, opacity: 0, duration: 1.15, ease: "back.out(1.4)", stagger: .12, scrollTrigger: { trigger: "#prog-grid", start: "top 85%", once: true } });
  cards.forEach(function (pc) {
    var v = pc.querySelector("video"), id = pc.dataset.vid;
    v.addEventListener("playing", function () { pc.classList.add("is-playing"); });
    function start() { loadVid(v, id); safePlay(v); }
    function stop() { if (!v.paused) v.pause(); }
    function flip() { pc.classList.remove("is-tilt"); pc.style.setProperty("--rx", "0deg"); pc.style.setProperty("--ry", "0deg"); pc.classList.toggle("is-flipped"); }
    if (!touchy) {
      pc.addEventListener("pointerenter", start);
      pc.addEventListener("pointerleave", function () { stop(); pc.classList.remove("is-tilt"); pc.style.setProperty("--rx", "0deg"); pc.style.setProperty("--ry", "0deg"); });
      pc.addEventListener("pointermove", function (e) {
        if (pc.classList.contains("is-flipped")) return;
        var r = pc.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        pc.classList.add("is-tilt");
        pc.style.setProperty("--ry", (x * 16).toFixed(2) + "deg"); pc.style.setProperty("--rx", (-y * 12).toFixed(2) + "deg");
        pc.style.setProperty("--gx", ((x + .5) * 100).toFixed(1) + "%"); pc.style.setProperty("--gy", ((y + .5) * 100).toFixed(1) + "%");
      });
    } else {
      new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) start(); else stop(); }); }, { threshold: .6 }).observe(pc);
    }
    pc.addEventListener("click", function (e) { if (e.target.closest("a")) return; flip(); });
    pc.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
  });

  /* ---------- a day at Unicus: an auto-playing film ---------- */
  var DAY = [
    { t: "8:30", h: 8.5, c: "Arrival", d: "Shoes off, bags on hooks, a quiet good morning at the door.", img: "1497486443155-158cceb6629a", vid: "6460", col: "#F25C54" },
    { t: "9:00", h: 9, c: "Morning work", d: "Children pick their own work from the shelves and settle in.", img: "1567746487267-f01cf9baae77", vid: "5957", col: "#F7934C" },
    { t: "10:45", h: 10.75, c: "Snack time", d: "Fruit laid out together and shared at small tables.", img: "1567746455504-cb3213f8f5b8", vid: "43344", col: "#FFC93C" },
    { t: "11:15", h: 11.25, c: "Outdoor play", d: "Slides, sand, ball games and garden work.", img: "1502086223501-7ea6ecd79368", vid: "47453", col: "#4CB879" },
    { t: "12:30", h: 12.5, c: "Lunch together", d: "Lunch from home, eaten sitting down together. No screens.", img: "1728494049079-c262d3facee0", vid: "", col: "#4C8DF6" },
    { t: "13:15", h: 13.25, c: "Rest and stories", d: "A nap for the little ones, story time on the carpet with the teacher for the older ones.", img: "1588075592446-265fd1e6e76f", vid: "36011", col: "#8E6CEF" },
    { t: "14:30", h: 14.5, c: "Art and music", d: "Chalk, crayons, paint, songs and rhymes.", img: "1564429097439-e400382dc893", vid: "47473", col: "#FF7EB6" },
    { t: "16:00", h: 16, c: "Pick up", d: "Home time, or over to after school for working parents.", img: "1589169011402-8b2cbd1ee593", vid: "47736", col: "#F25C54" }
  ];
  var film = $("#film"), screen = $("#film-screen"), ftl = $("#film-tl"), shots = [], btns = [], cur = -1, ftw = null, userPaused = false, inView = false;
  var ticks = $(".clock__ticks");
  for (var k = 0; k < 12; k++) { var a = k * 30 * Math.PI / 180; ticks.insertAdjacentHTML("beforeend", '<line x1="' + (50 + Math.sin(a) * 38).toFixed(1) + '" y1="' + (50 - Math.cos(a) * 38).toFixed(1) + '" x2="' + (50 + Math.sin(a) * 43).toFixed(1) + '" y2="' + (50 - Math.cos(a) * 43).toFixed(1) + '"/>'); }
  DAY.forEach(function (s, i) {
    var sh = document.createElement("div"); sh.className = "shot";
    sh.innerHTML = '<img alt="" loading="' + (i < 2 ? "eager" : "lazy") + '" src="' + U(s.img, 1600) + '">' + (s.vid ? '<video muted playsinline preload="none"></video>' : "");
    screen.insertBefore(sh, screen.firstChild);
    var v = sh.querySelector("video");
    if (v) { v.addEventListener("playing", function () { sh.classList.add("has-vid"); }); v.loop = true; }
    shots.push(sh);
    var li = document.createElement("li");
    li.innerHTML = '<button type="button" style="--c:' + s.col + '"><b>' + s.t + "</b><span>" + s.c + "</span><i></i></button>";
    li.firstChild.addEventListener("click", function () { userPaused = false; setPlayIcon(); go(i, true); });
    ftl.appendChild(li); btns.push(li.firstChild);
  });
  var hH = $(".clock__h"), hM = $(".clock__m"), handH = (DAY[0].h % 12) * 30, handM = (DAY[0].h % 1) * 360;
  function go(i, run) {
    if (ftw) ftw.kill();
    var prev = cur; cur = (i + DAY.length) % DAY.length; var s = DAY[cur];
    if (prev >= 0) { var diff = s.h - DAY[prev].h; if (diff < 0) diff += 24; if (diff > 12) diff -= 12; handH += diff * 30; handM += diff * 360; }
    shots.forEach(function (sh, k) { sh.classList.toggle("is-on", k === cur); var v = sh.querySelector("video"); if (v && k !== cur && !v.paused) v.pause(); });
    var v = shots[cur].querySelector("video"); if (v) { loadVid(v, s.vid); try { v.currentTime = 0; } catch (e) {} safePlay(v); }
    var nx = DAY[(cur + 1) % DAY.length], nv = shots[(cur + 1) % DAY.length].querySelector("video"); if (nv && nx.vid) { nv.preload = "auto"; loadVid(nv, nx.vid); }
    hH.style.transform = "rotate(" + handH + "deg)"; hM.style.transform = "rotate(" + handM + "deg)";
    film.classList.add("is-swap");
    setTimeout(function () {
      $("#film-time").textContent = s.t; $("#film-cap").textContent = s.c; $("#film-desc").textContent = s.d;
      $("#film-time").style.color = s.col; film.classList.remove("is-swap");
    }, 250);
    $("#film-count").textContent = String(cur + 1).padStart(2, "0") + " / " + String(DAY.length).padStart(2, "0");
    btns.forEach(function (b, k) { b.classList.toggle("is-on", k === cur); gsap.set(b.querySelector("i"), { scaleX: k < cur ? 1 : 0 }); });
    ftw = gsap.fromTo(btns[cur].querySelector("i"), { scaleX: 0 }, { scaleX: 1, duration: 4.2, ease: "none", paused: true, onComplete: function () { go(cur + 1, true); } });
    if (run && inView && !userPaused) ftw.play();
  }
  var fplay = $("#film-play");
  function setPlayIcon() { fplay.innerHTML = userPaused ? '<span class="i-play"></span>' : '<span class="i-pause"></span>'; fplay.setAttribute("aria-label", userPaused ? "Play the day" : "Pause the day"); }
  fplay.addEventListener("click", function () {
    userPaused = !userPaused; setPlayIcon();
    var v = shots[cur].querySelector("video");
    if (userPaused) { ftw && ftw.pause(); v && v.pause(); } else { ftw && ftw.play(); v && safePlay(v); }
  });
  go(0, false);
  ScrollTrigger.create({ trigger: "#film", start: "top 75%", end: "bottom 20%", onToggle: function (st) {
    inView = st.isActive; var v = shots[cur].querySelector("video");
    if (inView && !userPaused) { ftw && ftw.play(); v && safePlay(v); } else { ftw && ftw.pause(); v && v.pause(); }
  } });
  gsap.from(".film__screen", { y: 60, scale: .96, opacity: 0, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: "#film", start: "top 85%", once: true } });
  gsap.from("#film-tl li", { y: 30, opacity: 0, duration: .7, stagger: .05, ease: "back.out(1.6)", scrollTrigger: { trigger: "#film-tl", start: "top 95%", once: true } });

  /* ---------- activities studio ---------- */
  var tabs = $$(".studio__nav button"), panes = $$(".sp"), inited = {};
  function showPane(k) {
    tabs.forEach(function (b) { b.setAttribute("aria-selected", String(b.dataset.k === k)); });
    panes.forEach(function (p) { p.classList.toggle("is-on", p.dataset.k === k); });
    if (!inited[k]) { inited[k] = true; INIT[k] && INIT[k](); }
    if (k === "write") replayWrite();
  }
  tabs.forEach(function (b) { b.addEventListener("click", function () { showPane(b.dataset.k); }); });
  var INIT = {};

  /* abacus */
  INIT.abacus = function () {
    var svg = $("#abacus"), NS = "http://www.w3.org/2000/svg", rows = [2, 0, 2, 6], cols = ["#F25C54", "#FFC93C", "#4CB879", "#4C8DF6"], beads = [];
    function el(n, at) { var e = document.createElementNS(NS, n); for (var k in at) e.setAttribute(k, at[k]); return e; }
    svg.appendChild(el("rect", { x: 14, y: 14, width: 492, height: 272, rx: 22, class: "frame" }));
    svg.appendChild(el("rect", { x: 34, y: 34, width: 452, height: 232, rx: 12, fill: "#FFF7E6", stroke: "#26201C", "stroke-width": 3 }));
    [0, 1, 2, 3].forEach(function (r) {
      var y = 72 + r * 52; svg.appendChild(el("line", { x1: 34, y1: y, x2: 486, y2: y, class: "rod" }));
      beads[r] = [];
      for (var i = 0; i < 10; i++) {
        var b = el("ellipse", { cx: 0, cy: 0, rx: 15, ry: 19, fill: cols[r], class: "bead" });
        (function (r, i) { b.addEventListener("click", function () { rows[r] = i < rows[r] ? i : i + 1; place(); }); })(r, i);
        svg.appendChild(b); beads[r].push(b);
      }
    });
    function place() {
      rows.forEach(function (c, r) {
        var y = 72 + r * 52;
        beads[r].forEach(function (b, i) { var x = i < c ? 466 - i * 31 : 54 + (9 - i) * 31; b.style.transform = "translate(" + x + "px," + y + "px)"; });
      });
      $("#abacus-n").textContent = (rows[0] * 1000 + rows[1] * 100 + rows[2] * 10 + rows[3]).toLocaleString("en-IN");
    }
    place();
  };

  /* drawing board */
  INIT.draw = function () {
    var cv = $("#drawc"), ctx = cv.getContext("2d"), dpr = Math.min(devicePixelRatio || 1, 2), col = "#F25C54", last = null;
    var COLS = ["#F25C54", "#F7934C", "#FFC93C", "#4CB879", "#4C8DF6", "#8E6CEF", "#FF7EB6", "#26201C"];
    var box = $("#crayons");
    COLS.forEach(function (c, i) { var b = document.createElement("button"); b.type = "button"; b.style.setProperty("--c", c); b.setAttribute("aria-label", "Crayon colour " + (i + 1)); if (!i) b.classList.add("is-on"); b.addEventListener("click", function () { col = c; $$("button", box).forEach(function (x) { x.classList.toggle("is-on", x === b); }); }); box.appendChild(b); });
    var clr = document.createElement("button"); clr.type = "button"; clr.className = "clr"; clr.textContent = "Clear"; clr.addEventListener("click", function () { ctx.clearRect(0, 0, cv.width, cv.height); }); box.appendChild(clr);
    function size() { var r = cv.getBoundingClientRect(); if (!r.width) return; var tmp = document.createElement("canvas"); tmp.width = cv.width; tmp.height = cv.height; if (cv.width) tmp.getContext("2d").drawImage(cv, 0, 0); cv.width = r.width * dpr; cv.height = r.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); if (tmp.width) ctx.drawImage(tmp, 0, 0, tmp.width / dpr, tmp.height / dpr); }
    size(); addEventListener("resize", size);
    function stroke(a, b, c) {
      ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.globalAlpha = .9; ctx.strokeStyle = c; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.globalAlpha = .35; ctx.lineWidth = 2;
      for (var k = 0; k < 4; k++) { var j = function () { return (Math.random() - .5) * 7; }; ctx.beginPath(); ctx.moveTo(a.x + j(), a.y + j()); ctx.lineTo(b.x + j(), b.y + j()); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
    function pt(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.addEventListener("pointerdown", function (e) { cv.setPointerCapture(e.pointerId); last = pt(e); stroke(last, { x: last.x + .1, y: last.y + .1 }, col); });
    cv.addEventListener("pointermove", function (e) { if (!last) return; var p = pt(e); stroke(last, p, col); last = p; });
    ["pointerup", "pointercancel"].forEach(function (n) { cv.addEventListener(n, function () { last = null; }); });
    // a little sun so the board isn't blank
    var r = cv.getBoundingClientRect(), cx = r.width * .78, cy = r.height * .26, R = Math.min(r.width, r.height) * .09;
    for (var a = 0; a < 6.3; a += .25) stroke({ x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R }, { x: cx + Math.cos(a + .25) * R, y: cy + Math.sin(a + .25) * R }, "#FFC93C");
    for (var a2 = 0; a2 < 6.28; a2 += .785) stroke({ x: cx + Math.cos(a2) * R * 1.4, y: cy + Math.sin(a2) * R * 1.4 }, { x: cx + Math.cos(a2) * R * 1.9, y: cy + Math.sin(a2) * R * 1.9 }, "#F7934C");
  };

  /* handwriting: a pencil traces A a B b C c, one stroke at a time */
  var LETTERS = [
    { ch: "A", s: ["M30 180 L60 60 L90 180", "M42 134 L78 134"] },
    { ch: "a", s: ["M148 130 C140 116 116 118 113 142 C110 166 128 186 146 172 C150 168 151 160 152 150", "M152 120 L152 180"] },
    { ch: "B", s: ["M192 60 L192 180", "M192 60 C234 58 238 118 192 120", "M192 120 C244 118 244 182 192 180"] },
    { ch: "b", s: ["M266 60 L266 180", "M266 152 C270 120 306 118 306 151 C306 184 270 184 266 164"] },
    { ch: "C", s: ["M398 84 C380 56 340 60 338 120 C336 180 380 186 398 160"] },
    { ch: "c", s: ["M470 134 C460 116 430 116 428 150 C426 184 458 186 470 168"] }
  ];
  var wTl = null, wBuilt = false;
  function buildWrite() {
    if (wBuilt) return; wBuilt = true;
    var NS = "http://www.w3.org/2000/svg", guide = $("#write-guide"), ink = $("#write-ink");
    LETTERS.forEach(function (L) {
      L.ink = L.s.map(function (d) {
        var g = document.createElementNS(NS, "path"); g.setAttribute("d", d); guide.appendChild(g);
        var k = document.createElementNS(NS, "path"); k.setAttribute("d", d); ink.appendChild(k);
        var len = k.getTotalLength(); k._len = len; k.style.strokeDasharray = len + " " + (len + 20); k.style.strokeDashoffset = len + 10;
        return k;
      });
    });
  }
  function replayWrite() {
    buildWrite();
    var svg = $("#write"), pen = $("#write-pen"), now = $("#write-now");
    if (wTl) wTl.kill();
    LETTERS.forEach(function (L) { L.ink.forEach(function (k) { k.classList.remove("is-done"); k.style.visibility = "hidden"; k.style.strokeDashoffset = k._len + 10; }); });
    svg.classList.add("is-go");
    wTl = gsap.timeline({ delay: .3 });
    LETTERS.forEach(function (L) {
      wTl.add(function () { now.innerHTML = "Tracing <b>" + L.ch + "</b>"; });
      L.ink.forEach(function (k) {
        var o = { f: 0 };
        wTl.add(function () { var p = k.getPointAtLength(0); pen.setAttribute("transform", "translate(" + p.x + "," + p.y + ") rotate(-40)"); k.style.visibility = "visible"; })
           .to(o, { f: 1, duration: Math.max(.35, k._len / 190), ease: "power1.inOut", onUpdate: function () { k.style.strokeDashoffset = (k._len * (1 - o.f)).toFixed(2); var p = k.getPointAtLength(k._len * o.f); pen.setAttribute("transform", "translate(" + p.x.toFixed(1) + "," + p.y.toFixed(1) + ") rotate(-40)"); } })
           .to({}, { duration: .12 });
      });
      wTl.add(function () { L.ink.forEach(function (k) { k.classList.add("is-done"); }); }).to({}, { duration: .3 });
    });
    wTl.add(function () { now.innerHTML = "All done. <b>Well traced!</b>"; svg.classList.remove("is-go"); });
  }
  $("#write-again").addEventListener("click", replayWrite);

  /* shape sorter */
  INIT.shapes = function () {
    var svg = $("#shapes"), NS = "http://www.w3.org/2000/svg", done = 0;
    var SH = [
      { k: "circle", hole: [110, 86], start: [400, 220], col: "#F25C54", d: function (g, s) { var c = document.createElementNS(NS, "circle"); c.setAttribute("r", 40 * s); g.appendChild(c); } },
      { k: "square", hole: [260, 86], start: [110, 220], col: "#4C8DF6", d: function (g, s) { var r = document.createElementNS(NS, "rect"); r.setAttribute("x", -36 * s); r.setAttribute("y", -36 * s); r.setAttribute("width", 72 * s); r.setAttribute("height", 72 * s); r.setAttribute("rx", 6); g.appendChild(r); } },
      { k: "tri", hole: [410, 86], start: [260, 220], col: "#FFC93C", d: function (g, s) { var p = document.createElementNS(NS, "polygon"); p.setAttribute("points", [0, -44 * s, 44 * s, 34 * s, -44 * s, 34 * s].join(",")); g.appendChild(p); } }
    ];
    SH.forEach(function (s) { var g = document.createElementNS(NS, "g"); g.setAttribute("class", "hole"); g.setAttribute("transform", "translate(" + s.hole + ")"); s.d(g, 1.1); svg.appendChild(g); });
    function toSvg(e) { var p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
    function reset() {
      done = 0; $("#shapes-msg").textContent = "Drag each shape into its hole";
      SH.forEach(function (s) { s.pos = { x: s.start[0], y: s.start[1] }; s.done = false; if (s.g) { s.g.classList.remove("is-done"); setT(s); } });
    }
    function setT(s) { s.g.setAttribute("transform", "translate(" + s.pos.x + "," + s.pos.y + ")"); }
    SH.forEach(function (s) {
      var g = document.createElementNS(NS, "g"); g.setAttribute("class", "piece"); g.setAttribute("fill", s.col); s.d(g, 1); svg.appendChild(g); s.g = g;
      s.pos = { x: s.start[0], y: s.start[1] }; setT(s);
      var off = null;
      g.addEventListener("pointerdown", function (e) { if (s.done) return; e.preventDefault(); svg.appendChild(g); try { g.setPointerCapture(e.pointerId); } catch (x) {} var p = toSvg(e); off = { x: p.x - s.pos.x, y: p.y - s.pos.y }; g.classList.add("is-drag"); });
      g.addEventListener("pointermove", function (e) { if (!off) return; var p = toSvg(e); s.pos = { x: p.x - off.x, y: p.y - off.y }; setT(s); });
      function finish() {
        if (!off) return; off = null; g.classList.remove("is-drag");
        var dx = s.pos.x - s.hole[0], dy = s.pos.y - s.hole[1], ok = Math.sqrt(dx * dx + dy * dy) < 64;
        var to = ok ? { x: s.hole[0], y: s.hole[1] } : { x: s.start[0], y: s.start[1] };
        gsap.to(s.pos, { x: to.x, y: to.y, duration: .5, ease: ok ? "back.out(2.5)" : "power3.out", onUpdate: function () { setT(s); } });
        if (ok) { s.done = true; g.classList.add("is-done"); done++; if (done === SH.length) { $("#shapes-msg").textContent = "Well done! Every shape fits."; setTimeout(reset, 2600); } else $("#shapes-msg").textContent = "Nice! " + (SH.length - done) + " to go"; }
      }
      g.addEventListener("pointerup", finish); g.addEventListener("pointercancel", finish); g.addEventListener("lostpointercapture", finish);
    });
    reset();
  };

  /* quick sums */
  INIT.sums = function () {
    var stars = 0, box = $("#sums-a"), seen = [];
    function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
    function make() {
      var max = stars < 5 ? 10 : stars < 12 ? 20 : stars < 25 ? 50 : 99, op = stars < 3 ? "+" : (Math.random() < .5 ? "+" : "-"), a, b;
      if (op === "+") { a = rnd(1, max); b = rnd(1, max); } else { a = rnd(2, max); b = rnd(1, a - 1); }
      return { q: a + " " + (op === "-" ? "−" : "+") + " " + b, ans: op === "+" ? a + b : a - b, key: a + op + b };
    }
    function ask() {
      var p, tries = 0; do { p = make(); tries++; } while (seen.indexOf(p.key) >= 0 && tries < 50);
      seen.push(p.key); if (seen.length > 200) seen.shift();
      var opts = [p.ans], spread = Math.max(3, Math.round(p.ans * .25));
      while (opts.length < 3) { var o = p.ans + rnd(-spread, spread); if (o >= 0 && opts.indexOf(o) < 0) opts.push(o); }
      opts.sort(function () { return Math.random() - .5; });
      $("#sums-q").textContent = p.q + " = ?"; box.innerHTML = "";
      opts.forEach(function (o) {
        var bt = document.createElement("button"); bt.type = "button"; bt.textContent = o;
        bt.addEventListener("click", function () {
          if (o === p.ans) { bt.classList.add("ok"); stars++; $("#sums-s").textContent = stars; $("#sums-q").textContent = p.q + " = " + p.ans; setTimeout(ask, 850); }
          else { bt.classList.remove("no"); void bt.offsetWidth; bt.classList.add("no"); }
        });
        box.appendChild(bt);
      });
    }
    ask();
  };
  showPane("abacus");
  enter(".studio__nav button", { x: -40, opacity: 0, duration: .8, stagger: .07, ease: "back.out(1.6)", scrollTrigger: { trigger: "#studio", start: "top 85%", once: true } });
  gsap.from(".studio__stage", { y: 60, rotation: 1.5, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: "#studio", start: "top 85%", once: true } });

  /* ---------- kids' wall: photos get pinned up ---------- */
  enter(".pol", { y: -140, rotation: function (i) { return i % 2 ? 24 : -24; }, opacity: 0, duration: 1.1, ease: "bounce.out", stagger: .09, scrollTrigger: { trigger: "#wall-grid", start: "top 85%", once: true } });

  /* ---------- campus: fly through the rooms ---------- */
  var czs = $$(".cz"), cbar = $("#campus-bar"), chead = $(".campus__head");
  function renderCorridor(p) {
    var N = czs.length, s = p * N - 1, W = innerWidth, D = 900;
    czs.forEach(function (el, i) {
      var d = i - s, xs = Number(el.dataset.x) || 0;
      var op = d > 3 ? 0 : d > 2 ? 3 - d : d > 0 ? 1 : d > -.6 ? 1 + d / .6 : 0;
      var x = xs * W * .22 * (1 + Math.max(0, -d) * 1.6), z = -d * D, ry = -xs * 10;
      el.style.opacity = op.toFixed(3);
      el.style.transform = "translate(-50%,-50%) translate3d(" + x.toFixed(1) + "px,0," + z.toFixed(1) + "px) rotateY(" + ry + "deg)";
      el.style.visibility = op <= 0 ? "hidden" : "visible";
      el.style.zIndex = String(Math.round(1000 - d * 50));
    });
    chead.style.opacity = Math.max(0, Math.min(1, (-.25 - s) / .6)).toFixed(3);
    cbar.style.transform = "scaleX(" + p.toFixed(3) + ")";
  }
  renderCorridor(0);
  ScrollTrigger.create({ trigger: "#campus-pin", start: "top top", end: function () { return "+=" + innerHeight * czs.length * .7; }, pin: true, scrub: .6, invalidateOnRefresh: true, onUpdate: function (st) { renderCorridor(st.progress); } });

  /* ---------- parent voices: 4 seconds each ---------- */
  var qs = $$("#pqs .pq"), bars = $$("#pq-bars button"), qi = 0;
  function showQ(n) {
    qi = (n + qs.length) % qs.length;
    qs.forEach(function (q, i) { q.classList.toggle("is-on", i === qi); });
    bars.forEach(function (b, i) { var f = b.firstChild; gsap.killTweensOf(f); gsap.set(f, { scaleX: i < qi ? 1 : 0 }); });
    gsap.fromTo(bars[qi].firstChild, { scaleX: 0 }, { scaleX: 1, duration: 4, ease: "none", onComplete: function () { showQ(qi + 1); } });
  }
  bars.forEach(function (b, i) { b.addEventListener("click", function () { showQ(i); }); });
  ScrollTrigger.create({ trigger: ".parents", start: "top 80%", once: true, onEnter: function () { showQ(0); } });

  /* ---------- branches: tap to move the map ---------- */
  var frame = $("#bmap-frame"), pin = $("#bmap-pin"), bbtn = $$("#bmap-list button");
  bbtn.forEach(function (b) {
    b.addEventListener("click", function () {
      bbtn.forEach(function (x) { x.classList.toggle("is-on", x === b); x.parentElement.style.setProperty("--c", x.style.getPropertyValue("--c")); });
      frame.src = "https://maps.google.com/maps?q=" + encodeURIComponent(b.dataset.q) + "&z=15&output=embed";
      frame.title = "Map of Unicus Montessori, " + b.dataset.name;
      pin.textContent = b.dataset.name;
      gsap.fromTo(pin, { scale: .6, rotation: -8 }, { scale: 1, rotation: 0, duration: .6, ease: "back.out(3)" });
    });
    b.parentElement.style.setProperty("--c", b.style.getPropertyValue("--c"));
  });
  gsap.from(".bmap__map", { x: -50, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".bmap", start: "top 85%", once: true } });
  enter(".bmap__list li", { x: 50, opacity: 0, duration: .9, stagger: .1, ease: "power3.out", scrollTrigger: { trigger: ".bmap", start: "top 85%", once: true } });

  /* ---------- visit ---------- */
  enter(".book", { y: 80, rotation: -6, opacity: 0, duration: 1.1, ease: "back.out(1.4)", scrollTrigger: { trigger: ".book", start: "top 88%", once: true } });
  gsap.from(".visit__steps li", { x: -30, opacity: 0, duration: .8, stagger: .1, ease: "power3.out", scrollTrigger: { trigger: ".visit__steps", start: "top 90%", once: true } });

  /* ---------- back to top ---------- */


  /* ---------- visit form to WhatsApp ---------- */
  var form = $("#visit-form"), st = $("#vform-status");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var child = form.child.value.trim(), age = form.age.value.trim(), pname = form.pname.value.trim();
    var ph = form.phone.value.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").replace(/^0(?=\d{10}$)/, "");
    var bad = 0;
    [["child", child.length < 1], ["age", age.length < 1], ["pname", pname.length < 2], ["phone", !/^[6-9]\d{9}$/.test(ph)]].forEach(function (f) { form[f[0]].closest(".fld").classList.toggle("has-err", f[1]); if (f[1]) bad++; });
    if (bad) { st.className = "book__status err"; st.textContent = "Please fill the required fields and a 10 digit mobile number."; return; }
    var lines = ["Hi Unicus, I'd like to book a visit.", "", "Child: " + child + " (" + age + ")", "Parent: " + pname, "Mobile: " + ph, "Branch: " + form.branch.value, "Program: " + form.prog.value];
    if (form.note.value.trim()) lines.push("Note: " + form.note.value.trim());
    st.className = "book__status ok"; st.textContent = "Opening WhatsApp with your message. Press send there.";
    location.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(lines.join("\n"));
  });

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ScrollTrigger.refresh(); });
  addEventListener("load", function () { ScrollTrigger.refresh(); });
})();

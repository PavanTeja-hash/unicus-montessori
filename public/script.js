/* Unicus Montessori */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var touchy = matchMedia("(pointer: coarse)").matches || innerWidth < 760;
  var WA = "919000000000"; /* swap for the school's WhatsApp number */
  var UM = window.UM = { touchy: touchy, reduce: reduce };
  $("#yr").textContent = new Date().getFullYear();

  if (!window.gsap) { document.body.classList.remove("is-loading"); $("#loader").classList.add("is-gone"); return; }
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  UM.ST = ScrollTrigger;

  /* ---------- smooth scroll (desktop) ---------- */
  var lenis = null;
  if (!reduce && !touchy && window.Lenis) {
    lenis = new Lenis({ lerp: .1, smoothWheel: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (t) { lenis.raf(t * 1000); });
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  UM.lenis = lenis;

  /* ---------- menu jumps: fade, cut, fade ---------- */
  var veil = $("#veil"), jumping = false;
  function jump(target) {
    if (jumping) return; jumping = true; veil.classList.add("is-on");
    setTimeout(function () {
      var y = target === 0 ? 0 : target.getBoundingClientRect().top + (lenis ? lenis.scroll : scrollY) - 70;
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else scrollTo({ top: y, behavior: "instant" });
      ScrollTrigger.update();
      requestAnimationFrame(function () { requestAnimationFrame(function () { veil.classList.remove("is-on"); jumping = false; }); });
    }, reduce ? 0 : 260);
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]'); if (!a) return;
    var id = a.getAttribute("href"); if (id.length < 2) return;
    e.preventDefault(); closeMenu();
    if (id === "#top") { jump(0); return; }
    var t = $(id); if (t) jump(t);
  });

  /* ---------- nav ---------- */
  var nav = $("#nav"), prog = $("#nav-prog"), solid = null;
  function onScroll() {
    var y = lenis ? lenis.scroll : scrollY, s = y > 40;
    if (s !== solid) { solid = s; nav.classList.toggle("is-solid", s); }
    var max = document.documentElement.scrollHeight - innerHeight;
    prog.style.transform = "scaleX(" + (max > 0 ? y / max : 0).toFixed(4) + ")";
  }
  if (lenis) lenis.on("scroll", onScroll);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  var burger = $("#burger"), mnav = $("#mnav");
  function closeMenu() { mnav.hidden = true; burger.setAttribute("aria-expanded", "false"); nav.classList.remove("is-menu"); }
  burger.addEventListener("click", function () { var o = mnav.hidden; mnav.hidden = !o; burger.setAttribute("aria-expanded", String(o)); nav.classList.toggle("is-menu", o); });

  /* ---------- loader ---------- */
  var loader = $("#loader"), ready = false;
  UM.onReady = function () { ready = true; };
  var tl = gsap.timeline({ onComplete: openSite });
  tl.to(".lu-a", { strokeDashoffset: 0, duration: 1.2, ease: "power2.inOut" })
    .to(".lu-b", { strokeDashoffset: 0, duration: 1.0, ease: "power2.inOut" }, "-=.8")
    .to(".lu-c", { strokeDashoffset: 0, duration: 1.0, ease: "power2.inOut" }, "-=.7")
    .from(".loader__w,.loader__sub", { y: 12, opacity: 0, duration: .7, stagger: .1, ease: "power3.out" }, "-=.4")
    .add(function () { if (!ready) { tl.pause(); var w = setInterval(function () { if (ready) { clearInterval(w); tl.resume(); } }, 60); setTimeout(function () { ready = true; }, 3500); } })
    .to(".loader__in", { opacity: 0, y: -10, duration: .5, ease: "power3.in" }, "+=.2")
    .to(loader, { opacity: 0, duration: .5, ease: "power3.inOut" }, "<.1");
  if (reduce) tl.progress(1);
  function openSite() {
    loader.classList.add("is-gone"); document.body.classList.remove("is-loading");
    if (lenis) lenis.start();
    gsap.fromTo(".hero__t .ln > span", { yPercent: 108 }, { yPercent: 0, duration: 1.25, stagger: .11, ease: "power4.out" });
    gsap.fromTo(".hero .kicker,.hero__sub,.hero__cta,.hero__hint", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1, stagger: .08, delay: .35, ease: "power3.out" });
    if (UM.heroIntro) UM.heroIntro();
    ScrollTrigger.refresh();
  }

  /* ---------- hero scroll drift ---------- */
  gsap.to(".hero__copy", { y: -120, opacity: 0, ease: "none", scrollTrigger: { trigger: ".hero", start: "40% top", end: "bottom top", scrub: true } });

  /* ---------- headings letter-split ---------- */
  function splitH(h) {
    if (h.dataset.split === "1") return; h.dataset.split = "1";
    var html = "";
    Array.prototype.forEach.call(h.childNodes, function (n) {
      if (n.nodeType === 3) {
        html += n.nodeValue.split("").map(function (c) { return c === " " ? "<span class='sp'>&nbsp;</span>" : "<span class='ch'><span>" + c + "</span></span>"; }).join("");
      } else if (n.nodeType === 1) {
        if (n.tagName === "BR") { html += "<br>"; }
        else {
          var inner = (n.textContent || "").split("").map(function (c) { return c === " " ? "<span class='sp'>&nbsp;</span>" : "<span class='ch'><span>" + c + "</span></span>"; }).join("");
          html += "<" + n.tagName.toLowerCase() + ">" + inner + "</" + n.tagName.toLowerCase() + ">";
        }
      }
    });
    h.innerHTML = html;
    var spans = h.querySelectorAll(".ch > span"); if (!spans.length) return;
    // ensure the mask hides overflow
    h.querySelectorAll(".ch").forEach(function (c) { c.style.display = "inline-block"; c.style.overflow = "hidden"; c.style.lineHeight = ".9"; c.style.verticalAlign = "bottom"; });
    gsap.from(spans, {
      yPercent: 115, opacity: 0, duration: 1.1, ease: "power4.out", stagger: .018,
      scrollTrigger: { trigger: h, start: "top 88%", once: true }
    });
  }
  $$(".h2").forEach(splitH);
  ScrollTrigger.batch(".rv", { start: "top 90%", once: true, onEnter: function (els) { gsap.fromTo(els, { opacity: 0, y: 26 }, { opacity: 1, y: 0, duration: 1, stagger: .1, ease: "power3.out" }); } });

  /* ---------- trust count-up ---------- */
  $$(".count").forEach(function (el) {
    var to = Number(el.dataset.to) || 0;
    gsap.to({ v: 0 }, { v: to, duration: 1.6, ease: "power2.out", snap: { v: 1 }, scrollTrigger: { trigger: el, start: "top 90%", once: true }, onUpdate: function () { el.textContent = Math.round(this.targets()[0].v); } });
  });

  /* ---------- letters marquee ---------- */
  var lr = $("#letters-row");
  if (lr) {
    var copy = lr.innerHTML; lr.innerHTML = copy + copy + copy;
    var lx = 0, lw = lr.scrollWidth / 3;
    addEventListener("resize", function () { lw = lr.scrollWidth / 3; });
    gsap.ticker.add(function (t, dt) {
      var v = lenis ? Math.abs(lenis.velocity) : 0;
      lx -= (0.55 + Math.min(v, 30) * .3) * dt / 16;
      if (lx <= -lw) lx += lw;
      lr.style.transform = "translate3d(" + lx + "px,0,0)";
    });
  }

  /* ---------- program cards ---------- */
  gsap.from(".pcard", { y: 60, opacity: 0, duration: 1, ease: "power3.out", stagger: .09, scrollTrigger: { trigger: ".prog__grid", start: "top 85%", once: true } });

  /* ---------- day timeline ---------- */
  gsap.from("#day-tl li", { y: 40, opacity: 0, duration: .9, stagger: .07, ease: "power3.out", scrollTrigger: { trigger: "#day-tl", start: "top 85%", once: true } });

  /* ---------- enrichment cards ---------- */
  gsap.from(".ec", { y: 40, opacity: 0, duration: .9, stagger: .06, ease: "power3.out", scrollTrigger: { trigger: ".enrich__grid", start: "top 85%", once: true } });

  /* ---------- campus reel: clip reveals + parallax ---------- */
  $$(".cfig").forEach(function (fig) {
    var img = fig.querySelector("img");
    gsap.fromTo(fig, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.3, ease: "power3.out", scrollTrigger: { trigger: fig, start: "top 85%", once: true } });
    gsap.fromTo(img, { yPercent: -8 }, { yPercent: 8, ease: "none", scrollTrigger: { trigger: fig, start: "top bottom", end: "bottom top", scrub: true } });
    gsap.from(fig.querySelector("figcaption"), { y: 20, opacity: 0, duration: .9, delay: .3, ease: "power3.out", scrollTrigger: { trigger: fig, start: "top 85%", once: true } });
  });

  /* ---------- parent quotes rotator ---------- */
  var qs = $$("#pqs .pq"), bars = $$("#pq-bars button"), qi = 0, qt = null;
  function showQ(n) {
    qi = (n + qs.length) % qs.length;
    qs.forEach(function (q, i) { q.classList.toggle("is-on", i === qi); });
    bars.forEach(function (b, i) { var f = b.firstChild; gsap.killTweensOf(f); gsap.set(f, { scaleX: i < qi ? 1 : 0 }); });
    qt = gsap.fromTo(bars[qi].firstChild, { scaleX: 0 }, { scaleX: 1, duration: 6, ease: "none", onComplete: function () { showQ(qi + 1); } });
  }
  bars.forEach(function (b, i) { b.addEventListener("click", function () { showQ(i); }); });
  ScrollTrigger.create({ trigger: ".parents", start: "top 80%", once: true, onEnter: function () { showQ(0); } });

  /* ---------- branch cards ---------- */
  gsap.from(".br", { y: 50, opacity: 0, duration: 1, stagger: .1, ease: "power3.out", scrollTrigger: { trigger: ".br__grid", start: "top 85%", once: true } });

  /* ---------- footer big wordmark reveal ---------- */
  gsap.from(".foot__big", { yPercent: 40, opacity: 0, duration: 1.4, ease: "power3.out", scrollTrigger: { trigger: ".foot", start: "top 90%", once: true } });

  /* ---------- back to top ---------- */
  $("#totop").addEventListener("click", function (e) { e.preventDefault(); jump(0); });

  /* ---------- enquiry form → WhatsApp ---------- */
  var form = $("#visit-form"), st = $("#vform-status");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var child = form.child.value.trim(), age = form.age.value.trim(), pname = form.pname.value.trim();
    var ph = form.phone.value.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "").replace(/^0(?=\d{10}$)/, "");
    var errs = 0;
    form.child.closest(".fld").classList.toggle("has-err", child.length < 1); if (child.length < 1) errs++;
    form.age.closest(".fld").classList.toggle("has-err", age.length < 1); if (age.length < 1) errs++;
    form.pname.closest(".fld").classList.toggle("has-err", pname.length < 2); if (pname.length < 2) errs++;
    var badPh = !/^[6-9]\d{9}$/.test(ph);
    form.phone.closest(".fld").classList.toggle("has-err", badPh); if (badPh) errs++;
    if (errs) { st.className = "vform__status err"; st.textContent = "Please fill the required fields and a 10 digit mobile number."; return; }
    var lines = ["Hi Unicus, I'd like to book a visit.", "", "Child: " + child + " (" + age + ")", "Parent: " + pname, "Mobile: " + ph, "Branch: " + form.branch.value, "Program: " + form.prog.value];
    if (form.note.value.trim()) lines.push("Note: " + form.note.value.trim());
    st.className = "vform__status ok"; st.textContent = "Opening WhatsApp with your message. Press send there.";
    location.href = "https://wa.me/" + WA + "?text=" + encodeURIComponent(lines.join("\n"));
  });
})();

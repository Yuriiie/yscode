/* =========================================================
   YS CODE | main.js
   GSAP + ScrollTrigger + Lenis (opcional). Tudo degrada com elegância:
   sem GSAP ou com prefers-reduced-motion, o conteúdo aparece direto.
   ========================================================= */
(() => {
  "use strict";

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));

  const root = document.documentElement;
  const cfg = window.YS_CONFIG || {};
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  const hasGSAP = typeof window.gsap !== "undefined";
  const hasST = hasGSAP && typeof window.ScrollTrigger !== "undefined";
  const animate = hasGSAP && hasST && !reduce;

  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignora */ } },
    del(k) { try { sessionStorage.removeItem(k); } catch (e) { /* ignora */ } }
  };

  let lenis = null;
  let menuApi = { close() {}, isOpen: () => false };

  /* ---------- Configuração de contato ---------- */
  function applyConfig() {
    const wa = String(cfg.whatsapp || "").replace(/\D/g, "");
    $$("[data-wa]").forEach((a) => {
      if (!wa) return;
      const msg = a.dataset.waMessage || cfg.whatsappMessage || "";
      a.href = "https://wa.me/" + wa + (msg ? "?text=" + encodeURIComponent(msg) : "");
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.hidden = false;
    });

    const socials = cfg.socials || {};
    $$("[data-social]").forEach((a) => {
      const url = socials[a.dataset.social];
      if (!url) return;
      a.href = url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.hidden = false;
    });
    $$("[data-socials-group]").forEach((g) => {
      g.hidden = !$$("[data-social]", g).some((a) => !a.hidden);
    });

    const email = String(cfg.email || "").trim();
    $$("[data-email]").forEach((a) => {
      if (!email) return;
      a.href = "mailto:" + email;
      a.textContent = email;
      a.hidden = false;
    });

    $$("[data-year]").forEach((el) => { el.textContent = new Date().getFullYear(); });
  }

  /* ---------- Rolagem suave ---------- */
  function initScroll() {
    if (reduce || typeof window.Lenis === "undefined") return;

    lenis = new window.Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true
    });

    if (hasST) {
      lenis.on("scroll", window.ScrollTrigger.update);
      window.gsap.ticker.add((t) => lenis.raf(t * 1000));
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
      requestAnimationFrame(raf);
    }
  }

  function scrollToTarget(target, offset) {
    if (lenis) lenis.scrollTo(target, { offset: offset || 0, duration: 1.3 });
    else if (typeof target === "number") window.scrollTo({ top: target, behavior: reduce ? "auto" : "smooth" });
    else target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  }

  function initAnchors() {
    document.addEventListener("click", (e) => {
      const a = e.target.closest("a[href^='#']");
      if (!a) return;
      const id = a.getAttribute("href");
      if (id === "#top" || id === "#") {
        e.preventDefault();
        scrollToTarget(0);
        return;
      }
      const target = $(id);
      if (!target) return;
      e.preventDefault();
      menuApi.close();
      scrollToTarget(target, -20);
      if (history.replaceState) history.replaceState(null, "", id);
    });
  }

  /* ---------- Navbar e menu móvel ---------- */
  function initNav() {
    const nav = $("[data-nav]");
    if (!nav) return;

    const burger = $(".burger", nav);
    const menu = $("#menu");
    let lastY = window.scrollY;
    let ticking = false;

    const onScroll = () => {
      const y = window.scrollY;
      nav.classList.toggle("is-scrolled", y > 24);
      if (!menuApi.isOpen()) {
        if (y > lastY + 6 && y > 160) nav.classList.add("is-hidden");
        else if (y < lastY - 6 || y < 160) nav.classList.remove("is-hidden");
      }
      lastY = y;
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
    }, { passive: true });
    onScroll();

    if (!burger || !menu) return;

    const open = () => {
      menu.removeAttribute("inert");
      menu.classList.add("is-open");
      burger.setAttribute("aria-expanded", "true");
      burger.setAttribute("aria-label", "Fechar menu");
      nav.classList.remove("is-hidden");
      if (lenis) lenis.stop(); else document.body.style.overflow = "hidden";
      const first = $(".menu__link", menu);
      if (first) setTimeout(() => first.focus({ preventScroll: true }), 350);
    };
    const close = () => {
      if (!menu.classList.contains("is-open")) return;
      menu.classList.remove("is-open");
      menu.setAttribute("inert", "");
      burger.setAttribute("aria-expanded", "false");
      burger.setAttribute("aria-label", "Abrir menu");
      if (lenis) lenis.start(); else document.body.style.overflow = "";
    };

    menuApi = { close, isOpen: () => menu.classList.contains("is-open") };

    burger.addEventListener("click", () => (menuApi.isOpen() ? (close(), burger.focus()) : open()));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && menuApi.isOpen()) { close(); burger.focus(); }
    });
    window.matchMedia("(min-width: 961px)").addEventListener("change", (m) => { if (m.matches) close(); });
  }

  /* ---------- Transições entre páginas ---------- */
  const normPath = (p) => p.replace(/index\.html$/, "").replace(/\.html$/, "").replace(/\/$/, "") || "/";

  // devolve o atraso (s) que a animação de entrada da página deve esperar
  function initTransitions() {
    const overlay = $(".page-overlay");
    if (!overlay) return 0;
    if (!animate) { root.classList.remove("is-transitioning"); store.del("ysNav"); return 0; }

    const label = $("[data-overlay-label]", overlay);
    const fromNav = store.get("ysNav") === "1";
    let leaving = false;
    let delay = 0.15;

    if (fromNav) {
      if (label) label.textContent = store.get("ysNavLabel") || "";
      store.del("ysNav");
      window.gsap.set(overlay, { y: 0, yPercent: 0 });
      root.classList.remove("is-transitioning");
      window.gsap.to(overlay, {
        yPercent: -100, duration: 0.95, delay: 0.2, ease: "power4.inOut",
        onComplete: () => window.gsap.set(overlay, { y: 0, yPercent: 100 })
      });
      delay = 0.8;
    } else {
      window.gsap.set(overlay, { y: 0, yPercent: 100 });
    }

    document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest("a[href]");
      if (!a) return;
      if ((a.target && a.target !== "_self") || a.hasAttribute("download")) return;
      const href = a.getAttribute("href");
      if (/^(mailto:|tel:|javascript:)/i.test(href)) return;

      let url;
      try { url = new URL(a.href, location.href); } catch (err) { return; }
      if (url.origin !== location.origin) return;

      const samePage = normPath(url.pathname) === normPath(location.pathname) && url.search === location.search;
      if (samePage && url.hash) return;           // âncora na mesma página: trata o initAnchors
      if (samePage) { e.preventDefault(); scrollToTarget(0); return; }

      e.preventDefault();
      if (leaving) return;
      leaving = true;
      menuApi.close();

      const title = a.dataset.title || "";
      if (label) label.textContent = title;
      store.set("ysNav", "1");
      store.set("ysNavLabel", title);

      window.gsap.fromTo(overlay, { yPercent: 100 }, {
        yPercent: 0, duration: 0.8, ease: "power4.inOut",
        onComplete: () => { location.href = url.href; }
      });
      setTimeout(() => { location.href = url.href; }, 2200);
    });

    // voltar pelo histórico (bfcache): reabre a página limpa
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) { leaving = false; window.gsap.set(overlay, { y: 0, yPercent: 100 }); }
    });

    return delay;
  }

  /* ---------- Cursor ---------- */
  function initCursor() {
    const el = $(".cursor");
    if (!el || !animate || !finePointer) return;
    root.classList.add("has-cursor");
    const label = $(".cursor__label", el);
    const xTo = window.gsap.quickTo(el, "x", { duration: 0.35, ease: "power3" });
    const yTo = window.gsap.quickTo(el, "y", { duration: 0.35, ease: "power3" });
    window.addEventListener("pointermove", (e) => { xTo(e.clientX); yTo(e.clientY); }, { passive: true });

    document.addEventListener("pointerover", (e) => {
      const t = e.target.closest("[data-cursor]");
      if (t) { label.textContent = t.dataset.cursor; el.classList.add("is-active"); }
    });
    document.addEventListener("pointerout", (e) => {
      if (e.target.closest("[data-cursor]")) el.classList.remove("is-active");
    });
  }

  /* ---------- Botões magnéticos ---------- */
  function initMagnetic() {
    if (!animate || !finePointer) return;
    $$("[data-magnetic]").forEach((el) => {
      const xTo = window.gsap.quickTo(el, "x", { duration: 0.5, ease: "power3" });
      const yTo = window.gsap.quickTo(el, "y", { duration: 0.5, ease: "power3" });
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - (r.left + r.width / 2)) * 0.22);
        yTo((e.clientY - (r.top + r.height / 2)) * 0.3);
      });
      el.addEventListener("pointerleave", () => { xTo(0); yTo(0); });
    });
  }

  /* ---------- Hero ---------- */
  function initHero(delay) {
    const hero = $("[data-hero-section]");
    if (!hero || !animate) return;
    const g = window.gsap;

    const lines = $$(".hero__title .line > span", hero);
    const tl = g.timeline({ delay, defaults: { ease: "power4.out" } });

    tl.fromTo($(".hero__grid", hero), { opacity: 0 }, { opacity: 1, duration: 1.8, ease: "power2.out" }, 0)
      .fromTo($("canvas", hero), { opacity: 0 }, { opacity: 1, duration: 2.2, ease: "power2.out" }, 0.2)
      .fromTo($$(".orb", hero), { opacity: 0, scale: 0.82 }, { opacity: 1, scale: 1, duration: 2.4, stagger: 0.25 }, 0)
      .fromTo(lines, { yPercent: 118, opacity: 1 }, { yPercent: 0, duration: 1.35, stagger: 0.12 }, 0.1)
      .fromTo($$(".mock, .chip-code", hero), { yPercent: 16, opacity: 0, scale: 0.95 },
        { yPercent: 0, opacity: 1, scale: 1, duration: 1.6, stagger: 0.16 }, 0.35)
      .fromTo($$("[data-hero]", hero), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 1, stagger: 0.1 }, 0.75)
      .fromTo($("[data-nav]"), { y: -28, opacity: 0 }, { y: 0, opacity: 1, duration: 1, clearProps: "opacity,transform" }, 0.5);

    // flutuação contínua (propriedade y, separada do parallax do mouse)
    $$("[data-float]", hero).forEach((el, i) => {
      g.to(el, { y: i % 2 ? -16 : 14, duration: 4.2 + i * 1.1, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 1.5 + i * 0.4 });
    });
    $$(".orb", hero).forEach((el, i) => {
      g.to(el, { x: i ? 40 : -50, y: i ? -30 : 36, duration: 9 + i * 3, repeat: -1, yoyo: true, ease: "sine.inOut" });
    });

    // parallax com o mouse, brilho que acompanha o cursor e leve inclinação
    if (finePointer) {
      const layers = $$(".layer", hero).map((el) => ({
        xTo: g.quickTo(el, "x", { duration: 1.1, ease: "power3" }),
        yTo: g.quickTo(el, "y", { duration: 1.1, ease: "power3" }),
        depth: parseFloat(el.dataset.depth || "20")
      }));
      const browser = $(".mock--browser", hero);
      const rx = browser && g.quickTo(browser, "rotationX", { duration: 1.2, ease: "power3" });
      const ry = browser && g.quickTo(browser, "rotationY", { duration: 1.2, ease: "power3" });
      if (browser) g.set(browser, { transformPerspective: 900 });
      const spot = $(".hero__spot", hero);

      hero.addEventListener("pointermove", (e) => {
        const r = hero.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5;
        const ny = (e.clientY - r.top) / r.height - 0.5;
        layers.forEach((l) => { l.xTo(-nx * l.depth); l.yTo(-ny * l.depth); });
        if (rx) { rx(ny * -5); ry(nx * 7); }
        if (spot) { spot.style.setProperty("--mx", e.clientX - r.left + "px"); spot.style.setProperty("--my", e.clientY - r.top + "px"); }
      }, { passive: true });
    }

    if (hasST) {
      g.to($(".hero__inner", hero), { yPercent: -8, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
      g.to($(".hero__mocks", hero), { yPercent: -16, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
    }
  }

  /* ---------- Entradas por scroll ---------- */
  function initReveals() {
    if (!animate || !hasST) return;
    const g = window.gsap;

    $$("[data-lines]").forEach((el) => {
      g.fromTo($$(".line > span", el), { yPercent: 118, opacity: 1 }, {
        yPercent: 0, duration: 1.15, ease: "power4.out", stagger: 0.09,
        scrollTrigger: { trigger: el, start: "top 88%", once: true }
      });
    });

    $$("[data-fade]").forEach((el) => {
      g.fromTo(el, { y: 28, opacity: 0 }, {
        y: 0, opacity: 1, duration: 1, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 90%", once: true }
      });
    });

    $$("[data-clip]").forEach((el) => {
      g.fromTo(el, { clipPath: "inset(14% 10% 14% 10% round 24px)", opacity: 1 }, {
        clipPath: "inset(0% 0% 0% 0% round 24px)", duration: 1.5, ease: "power4.out",
        scrollTrigger: { trigger: el, start: "top 86%", once: true },
        onComplete: () => { el.style.clipPath = "none"; }
      });
    });

    $$("[data-draw]").forEach((el) => {
      g.fromTo(el, { scaleX: 0 }, {
        scaleX: 1, duration: 1.3, ease: "power4.out",
        scrollTrigger: { trigger: el, start: "top 94%", once: true }
      });
    });

    $$("[data-parallax]").forEach((el) => {
      g.fromTo(el, { yPercent: -5 }, {
        yPercent: 5, ease: "none",
        scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true }
      });
    });

    // itens que acendem conforme passam pelo centro da tela
    $$("[data-lit]").forEach((el) => {
      window.ScrollTrigger.create({
        trigger: el, start: "top 62%", end: "bottom 38%",
        toggleClass: { targets: el, className: "is-active" }
      });
    });

    // índice lateral da página de soluções
    const spyLinks = $$("[data-spy] a");
    spyLinks.forEach((a) => {
      const sec = $(a.getAttribute("href"));
      if (!sec) return;
      window.ScrollTrigger.create({
        trigger: sec, start: "top 55%", end: "bottom 55%",
        toggleClass: { targets: a, className: "is-active" }
      });
    });

    // linha de progresso do processo
    const prog = $(".process__progress");
    if (prog) {
      g.fromTo(prog, { scaleY: 0 }, {
        scaleY: 1, ease: "none",
        scrollTrigger: { trigger: ".process", start: "top 60%", end: "bottom 60%", scrub: true }
      });
    }
  }

  /* ---------- Faixa tipográfica ---------- */
  function initMarquee() {
    const el = $("[data-marquee]");
    if (!el) return;
    const track = $(".marquee__track", el);
    track.innerHTML += track.innerHTML;
    if (!animate) return;

    const g = window.gsap;
    const tween = g.to(track, { xPercent: -50, ease: "none", duration: track.scrollWidth / 2 / 70, repeat: -1 });

    if (hasST) {
      window.ScrollTrigger.create({
        onUpdate: (self) => tween.timeScale(Math.min(7, 1 + Math.abs(self.getVelocity()) / 450))
      });
      g.ticker.add(() => {
        const ts = tween.timeScale();
        if (ts !== 1) tween.timeScale(ts + (1 - ts) * 0.06);
      });
    }
  }

  /* ---------- Bootstrap ---------- */
  function boot() {
    applyConfig();
    initAnchors();
    initNav();

    if (hasGSAP && hasST && !reduce) window.gsap.registerPlugin(window.ScrollTrigger);
    initScroll();

    const delay = initTransitions();
    initCursor();
    initMagnetic();
    initMarquee();
    initHero(delay);
    initReveals();

    window.__ysReady = true;
    if (!animate) root.classList.remove("js", "is-transitioning");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

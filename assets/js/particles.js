/* =========================================================
   YS CODE | particles.js
   Partículas flutuantes em canvas 2D. Pausa fora da tela e com a aba
   oculta, limita a densidade e respeita prefers-reduced-motion.
   ========================================================= */
(() => {
  "use strict";

  const canvas = document.querySelector("[data-particles]");
  if (!canvas || !canvas.getContext) return;

  const ctx = canvas.getContext("2d");
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const host = canvas.parentElement;

  let w = 0, h = 0, dpr = 1, running = false, raf = 0;
  let parts = [];
  const mouse = { x: -9999, y: -9999 };
  const LINK = 120;

  const rand = (a, b) => a + Math.random() * (b - a);

  function make() {
    const count = Math.round(Math.min(78, Math.max(26, (w * h) / 21000)));
    parts = Array.from({ length: count }, () => ({
      x: rand(0, w), y: rand(0, h),
      vx: rand(-0.16, 0.16), vy: rand(-0.22, -0.04),
      r: rand(0.7, 1.9),
      a: rand(0.25, 0.8),
      c: Math.random() > 0.32 ? "0,207,255" : "6,76,255"
    }));
  }

  function resize() {
    const r = host.getBoundingClientRect();
    w = r.width; h = r.height;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    make();
    if (!running) draw(true);
  }

  function draw(still) {
    ctx.clearRect(0, 0, w, h);

    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];

      if (!still) {
        const dx = p.x - mouse.x, dy = p.y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 14000) {
          const d = Math.sqrt(d2) || 1;
          p.vx += (dx / d) * 0.02;
          p.vy += (dy / d) * 0.02;
        }
        p.vx *= 0.995;
        p.vy = p.vy * 0.995 + (-0.03 - p.vy) * 0.002;
        p.x += p.vx; p.y += p.vy;
        if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
        if (p.y < -10) { p.y = h + 10; p.x = rand(0, w); } else if (p.y > h + 10) p.y = -10;
      }

      ctx.beginPath();
      ctx.fillStyle = `rgba(${p.c},${p.a})`;
      ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      ctx.fill();

      for (let j = i + 1; j < parts.length; j++) {
        const q = parts[j];
        const dx = p.x - q.x, dy = p.y - q.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < LINK * LINK) {
          const o = (1 - Math.sqrt(d2) / LINK) * 0.16;
          ctx.strokeStyle = `rgba(0,207,255,${o})`;
          ctx.lineWidth = 0.6;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
      }
    }
  }

  function loop() {
    if (!running) return;
    draw(false);
    raf = requestAnimationFrame(loop);
  }

  function start() { if (reduce || running) return; running = true; raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }

  resize();
  if (reduce) return;

  window.addEventListener("resize", () => { clearTimeout(resize.t); resize.t = setTimeout(resize, 150); }, { passive: true });
  host.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  }, { passive: true });
  host.addEventListener("pointerleave", () => { mouse.x = mouse.y = -9999; });

  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : visible && start()));
  let visible = true;
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible && !document.hidden ? start() : stop(); }, { threshold: 0 }).observe(canvas);
})();

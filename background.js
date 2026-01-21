(() => {
  const canvas = document.getElementById("bg");
  if (!(canvas instanceof HTMLCanvasElement)) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

  /** @typedef {{ x:number; y:number; r:number; vx:number; vy:number; a:number; tw:number; }} Star */
  /** @type {Star[]} */
  let stars = [];

  function rand(min, max) {
    return Math.random() * (max - min) + min;
  }

  function resize() {
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    canvas.width = Math.floor(window.innerWidth * dpr);
    canvas.height = Math.floor(window.innerHeight * dpr);
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const target = Math.floor((window.innerWidth * window.innerHeight) / 22000);
    const count = Math.max(40, Math.min(120, target));

    stars = Array.from({ length: count }, () => ({
      x: rand(0, window.innerWidth),
      y: rand(0, window.innerHeight),
      r: rand(0.6, 2.2),
      vx: rand(-0.12, 0.12),
      vy: rand(0.02, 0.18),
      a: rand(0.15, 0.55),
      tw: rand(0.005, 0.015),
    }));
  }

  function drawSoftGlow(x, y, r, alpha) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 10);
    // pastel palette: pink, lavender, sky
    const pick = Math.random();
    const c =
      pick < 0.33
        ? `rgba(255,92,168,${alpha})`
        : pick < 0.66
          ? `rgba(124,92,255,${alpha})`
          : `rgba(46,229,255,${alpha})`;
    g.addColorStop(0, c);
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 10, 0, Math.PI * 2);
    ctx.fill();
  }

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(32, now - last);
    last = now;

    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    // dreamy haze
    const haze = ctx.createLinearGradient(0, 0, 0, window.innerHeight);
    haze.addColorStop(0, "rgba(255,255,255,0.02)");
    haze.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 0, window.innerWidth, window.innerHeight);

    for (const s of stars) {
      s.y += s.vy * (dt / 16);
      s.x += s.vx * (dt / 16);

      if (!prefersReduced) {
        s.a += s.tw;
        if (s.a > 0.65 || s.a < 0.12) s.tw *= -1;
      }

      if (s.y > window.innerHeight + 20) {
        s.y = -20;
        s.x = rand(0, window.innerWidth);
      }
      if (s.x < -20) s.x = window.innerWidth + 20;
      if (s.x > window.innerWidth + 20) s.x = -20;

      drawSoftGlow(s.x, s.y, s.r, s.a);
    }

    if (!prefersReduced) requestAnimationFrame(tick);
  }

  resize();
  window.addEventListener("resize", resize);
  requestAnimationFrame(tick);
})();

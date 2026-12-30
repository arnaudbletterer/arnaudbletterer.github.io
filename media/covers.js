// Draws a still point cloud split into Voronoi cells, seeded by the article slug,
// with the cells of the article's topics lit.
(() => {
  const cell = { methodology: 1, leadership: 2, engineering: 3, philosophy: 4, strategy: 5, architecture: 6 };

  const random = (text) => {
    let a = 2166136261;
    for (const c of text) a = Math.imul(a ^ c.charCodeAt(0), 16777619);
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  const draw = (canvas) => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = w * ratio;
    canvas.height = h * ratio;
    const ctx = canvas.getContext('2d');
    ctx.scale(ratio, ratio);

    const style = getComputedStyle(canvas);
    const token = (name) => style.getPropertyValue(name).trim();
    const topics = (canvas.dataset.topics || '').split(' ').filter((t) => t in cell);
    const rnd = random(canvas.dataset.cover);
    const seeds = Array.from({ length: 6 }, () => [rnd(), rnd()]);
    // Three of the six cells take a topic colour, the others stay idle.
    const colors = seeds.map((_, i) => (i < 3 && topics.length ? token(`--cell-${cell[topics[i % topics.length]]}`) : token('--cell-idle')));
    const phase = [rnd() * 6.28, rnd() * 6.28];
    const step = Math.max(6, w / 90);
    const nx = Math.round(w / step), ny = Math.round(h / step * 1.1);

    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const u = (i + rnd() * 0.8) / nx, v = (j + rnd() * 0.8) / ny;
        let best = 0, bestD = Infinity;
        seeds.forEach(([su, sv], k) => {
          const d = (u - su) ** 2 + (v - sv) ** 2;
          if (d < bestD) { bestD = d; best = k; }
        });
        const z = Math.sin(u * 7 + phase[0]) * Math.cos(v * 5 + phase[1]);
        const depth = 0.7 + 0.6 * v;
        ctx.globalAlpha = 0.6 + 0.4 * v;
        ctx.fillStyle = colors[best];
        ctx.beginPath();
        ctx.arc(w / 2 + (u - 0.5) * w * 1.15 * depth, h * (0.08 + v * 0.84 - z * 0.1 * depth), depth * Math.max(1.35, w / 320), 0, 6.29);
        ctx.fill();
      }
    }
  };

  const seen = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { draw(e.target); seen.unobserve(e.target); }
  }, { rootMargin: '200px' });
  document.querySelectorAll('canvas[data-cover]').forEach((c) => seen.observe(c));
})();

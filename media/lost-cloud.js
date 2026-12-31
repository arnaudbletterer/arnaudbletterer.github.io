// 404 page: the number as a point-cloud scan, split into Voronoi cells.
// Every tap drops a new seed and its cell grows from there. No dependencies.
(() => {
  const canvas = document.getElementById('lost-cloud');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WIDTH = 600, HEIGHT = 260, MAX_SEEDS = 12;

  // Sample points inside the glyphs, drawn once on a hidden canvas.
  const mask = document.createElement('canvas');
  mask.width = WIDTH;
  mask.height = HEIGHT;
  const pen = mask.getContext('2d', { willReadFrequently: true });
  pen.font = '700 250px Montserrat, system-ui, sans-serif';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  // One digit at a time, so they never touch.
  [...'404'].forEach((digit, i) => pen.fillText(digit, WIDTH / 2 + (i - 1) * 205, HEIGHT / 2 + 10, 170));
  const alpha = pen.getImageData(0, 0, WIDTH, HEIGHT).data;
  const points = [];
  while (points.length < 3200) {
    const x = Math.random() * WIDTH, y = Math.random() * HEIGHT;
    if (alpha[(Math.floor(y) * WIDTH + Math.floor(x)) * 4 + 3] < 128) continue;
    points.push({ x: x - WIDTH / 2, y: y - HEIGHT / 2, z: (Math.random() - 0.5) * 24, cell: -1, at: 0 });
  }

  const style = getComputedStyle(canvas);
  const colors = [1, 2, 3, 4, 5, 6].map(n => style.getPropertyValue(`--cell-${n}`).trim());
  let seeds = [];
  let tilt = { x: 0, y: 0 }, aim = null, shown = [], frame = 0;

  // A point joins the new seed only if it is closer than to any seed before.
  function addSeed(point, now = performance.now()) {
    if (seeds.length === MAX_SEEDS) seeds = [];
    if (!seeds.length) points.forEach(p => { p.cell = -1; p.best = Infinity; });
    const id = seeds.push(point) - 1;
    for (const p of points) {
      const distance = Math.hypot(p.x - point.x, p.y - point.y);
      if (distance >= p.best) continue;
      p.best = distance;
      p.before = p.cell;
      p.cell = id;
      p.at = still ? 0 : now + distance * 3;
    }
    wake();
  }

  function draw(now) {
    frame = 0;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== Math.round(w * ratio)) {
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const scale = Math.min(w / (WIDTH + 40), h / (HEIGHT + 20));
    const target = aim || (still ? { x: 0, y: 0 } : { x: Math.sin(now / 2600) * 0.25, y: Math.sin(now / 4100) * 0.06 });
    tilt.x += (target.x - tilt.x) * (still ? 1 : 0.06);
    tilt.y += (target.y - tilt.y) * (still ? 1 : 0.06);
    const cos = Math.cos(tilt.x), sin = Math.sin(tilt.x);
    const size = Math.max(1.6, 3.4 * scale);
    shown = points.map(p => {
      const x = p.x * cos + p.z * sin;
      const depth = p.z * cos - p.x * sin;
      return { p, depth, x: w / 2 + x * scale, y: h / 2 + (p.y + depth * tilt.y) * scale };
    });
    for (const s of shown) {
      const cell = now >= s.p.at ? s.p.cell : s.p.before;
      ctx.globalAlpha = 0.55 + 0.45 * Math.min(1, Math.max(0, 0.5 + s.depth / 110));
      ctx.fillStyle = colors[((cell % 6) + 6) % 6];
      ctx.fillRect(s.x - size / 2, s.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    if (!still) wake();
  }

  function wake() {
    if (!frame) frame = requestAnimationFrame(draw);
  }

  const local = event => {
    const box = canvas.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  canvas.addEventListener('pointermove', event => {
    if (still || event.pointerType === 'touch') return;
    const { x, y } = local(event);
    aim = { x: (x / canvas.clientWidth - 0.5) * 0.6, y: (y / canvas.clientHeight - 0.5) * 0.2 };
  });
  canvas.addEventListener('pointerleave', () => { aim = null; });
  const nearest = at => shown.reduce((a, b) => Math.hypot(a.x - at.x, a.y - at.y) <= Math.hypot(b.x - at.x, b.y - at.y) ? a : b).p;
  canvas.addEventListener('click', event => addSeed(nearest(local(event))));
  document.getElementById('lost-seed').addEventListener('click', () => addSeed(points[Math.floor(Math.random() * points.length)]));
  window.addEventListener('resize', wake);

  [-205, 0, 205].forEach((x, i) => addSeed({ x, y: i === 1 ? 60 : -50 }, 0));
})();

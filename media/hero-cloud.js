// Home hero: a synthetic point-cloud scan of an arch, split into geodesic Voronoi
// cells computed on its k-nearest-neighbour graph. No dependencies.
(() => {
  const canvas = document.getElementById('hero-cloud');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const K = 8;
  const MAX_SEEDS = 12;
  const INITIAL_SEEDS = 5;

  // Deterministic, so the scan looks the same on every visit.
  let randomState = 7;
  const random = () => {
    randomState = (randomState * 16807) % 2147483647;
    return randomState / 2147483647;
  };

  function sampleArch(count) {
    const points = [];
    const normals = [];
    const jitter = () => (random() - 0.5) * 0.025;
    const add = (x, y, z, ...normal) => {
      points.push([x + jitter(), y + jitter(), z + jitter()]);
      normals.push(normal);
    };
    const TAU = Math.PI * 2;
    // Share of the points per part: columns, arch, capitals, ground.
    const columns = Math.round(count * 0.34);
    const arch = Math.round(count * 0.34);
    const capitals = Math.round(count * 0.08);

    for (let i = 0; i < columns; i++) {
      const side = i % 2 ? 1 : -1;
      const angle = random() * TAU;
      const height = random();
      const radius = 0.2 - 0.04 * height + 0.012 * Math.cos(angle * 12); // fluting
      add(side * 0.8 + radius * Math.cos(angle), -0.9 + height * 1.15, radius * Math.sin(angle), Math.cos(angle), 0, Math.sin(angle));
    }
    for (let i = 0; i < arch; i++) {
      const angle = random() * Math.PI;
      const face = i % 4;
      const radius = face === 0 ? 0.62 : face === 1 ? 0.98 : 0.62 + random() * 0.36;
      const depth = face === 2 ? -0.18 : face === 3 ? 0.18 : (random() - 0.5) * 0.36;
      const out = face === 0 ? -1 : 1;
      const normal = face < 2 ? [out * Math.cos(angle), out * Math.sin(angle), 0] : [0, 0, 1];
      add(radius * Math.cos(angle), 0.36 + radius * Math.sin(angle), depth, ...normal);
    }
    for (let i = 0; i < capitals; i++) {
      const side = i % 2 ? 1 : -1;
      const along = (random() - 0.5) * 0.46;
      const up = 0.25 + random() * 0.11;
      if (i % 4 < 2) add(side * 0.8 + along, up, (i % 8 < 4 ? 1 : -1) * 0.23, 0, 0, 1);
      else add(side * 0.8 + along, 0.36, (random() - 0.5) * 0.46, 0, 1, 0);
    }
    while (points.length < count) {
      const radius = Math.sqrt(random()) * 1.45;
      const angle = random() * TAU;
      add(radius * Math.cos(angle), -0.9, radius * Math.sin(angle) * 0.62, 0, 1, 0);
    }
    return { points, normals };
  }

  // Brute force: a few thousand points take a few milliseconds.
  function neighbourGraph(points) {
    const graph = points.map(() => new Map());
    points.forEach((p, i) => {
      const best = [];
      for (let j = 0; j < points.length; j++) {
        if (j === i) continue;
        const q = points[j];
        const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
        if (best.length === K && d >= best[K - 1][0]) continue;
        let at = best.length;
        while (at > 0 && best[at - 1][0] > d) at--;
        best.splice(at, 0, [d, j]);
        if (best.length > K) best.pop();
      }
      for (const [d, j] of best) {
        const length = Math.sqrt(d);
        graph[i].set(j, length);
        graph[j].set(i, length);
      }
    });
    return graph;
  }

  // Multi-source Dijkstra: each point gets the seed closest along the graph.
  function voronoi(graph, seeds) {
    const distance = new Float64Array(graph.length).fill(Infinity);
    const label = new Int16Array(graph.length).fill(-1);
    const heap = [];
    const push = (d, i) => {
      let at = heap.push([d, i]) - 1;
      while (at > 0) {
        const parent = (at - 1) >> 1;
        if (heap[parent][0] <= d) break;
        [heap[at], heap[parent]] = [heap[parent], heap[at]];
        at = parent;
      }
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let at = 0;
        for (;;) {
          let next = at * 2 + 1;
          if (next >= heap.length) break;
          if (next + 1 < heap.length && heap[next + 1][0] < heap[next][0]) next++;
          if (heap[next][0] >= heap[at][0]) break;
          [heap[at], heap[next]] = [heap[next], heap[at]];
          at = next;
        }
      }
      return top;
    };
    seeds.forEach((point, seed) => {
      distance[point] = 0;
      label[point] = seed;
      push(0, point);
    });
    while (heap.length) {
      const [d, i] = pop();
      if (d > distance[i]) continue;
      for (const [j, length] of graph[i]) {
        if (d + length < distance[j]) {
          distance[j] = d + length;
          label[j] = label[i];
          push(d + length, j);
        }
      }
    }
    return { distance, label };
  }

  // Farthest point sampling along the graph spreads the first seeds evenly.
  function spreadSeeds(graph, count) {
    const seeds = [Math.floor(random() * graph.length)];
    while (seeds.length < count) {
      const { distance } = voronoi(graph, seeds);
      let far = 0;
      distance.forEach((d, i) => { if (Number.isFinite(d) && d > distance[far]) far = i; });
      seeds.push(far);
    }
    return seeds;
  }

  const { points, normals } = sampleArch(window.innerWidth < 700 ? 3200 : 6000);
  const graph = neighbourGraph(points);
  const projected = points.map(() => [0, 0, 0]);
  const order = points.map((_, i) => i);
  let seeds, field, previous, front;
  let colors = {};
  let width = 0, height = 0;
  let yaw = -0.65;
  let drift = 0;
  let pointer = null;
  let drag = null;
  let visible = true;
  let frame = 0;
  let last = 0;

  function setSeeds(next, animate) {
    previous = field
      ? field.label.map((label, i) => (field.distance[i] <= front ? label : previous[i]))
      : new Int16Array(points.length).fill(-1);
    seeds = next;
    field = voronoi(graph, seeds);
    front = animate && !reducedMotion.matches ? 0 : Infinity;
    canvas.dataset.seeds = seeds.length;
    requestDraw();
  }

  function addSeed(point) {
    if (seeds.includes(point)) return;
    // Past the limit, start over from the new seed so the cells stay readable.
    if (seeds.length >= MAX_SEEDS) { field = null; setSeeds([point], true); return; }
    setSeeds(seeds.concat(point), true);
  }

  const SHADES = 8;
  const mixer = document.createElement('canvas').getContext('2d', { willReadFrequently: true });

  // Far or unlit points fade towards the stage colour but stay opaque. Mixed once
  // per theme: filling flat squares is several times cheaper than drawing sprites.
  function mix(color, other, amount) {
    mixer.globalAlpha = 1;
    mixer.fillStyle = color;
    mixer.fillRect(0, 0, 1, 1);
    mixer.globalAlpha = amount;
    mixer.fillStyle = other;
    mixer.fillRect(0, 0, 1, 1);
    return `rgb(${mixer.getImageData(0, 0, 1, 1).data.slice(0, 3).join(',')})`;
  }

  const shade = (color, light) => mix(color, light < 0 ? colors.stage : '#ffffff', Math.abs(light));

  const shades = color => Array.from({ length: SHADES }, (_, level) => {
    const t = level / (SHADES - 1);
    return shade(color, t < 0.75 ? -(0.75 - t) * 0.35 : (t - 0.75) * 1.3);
  });

  function readColors() {
    const style = getComputedStyle(canvas);
    const read = name => style.getPropertyValue(name).trim();
    colors = { stage: read('--stage'), text: read('--stage-text') };
    colors.cells = [1, 2, 3, 4, 5, 6].map(n => read(`--cell-${n}`));
    colors.shaded = colors.cells.map(shades);
    colors.idle = shades(read('--cell-idle'));
    // The growth front is a tint of the cell's own colour: brighter on the dark stage, deeper on the light one.
    colors.wave = colors.cells.map(color => mix(color, colors.text, 0.45));
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    requestDraw();
  }

  const facing = new Float32Array(points.length);

  function project(time) {
    const angle = yaw + Math.sin(drift * 0.45) * 0.55;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const scale = Math.min(width / 2.9, height / 2.55);
    const breathe = reducedMotion.matches ? 0 : 0.008;
    points.forEach(([x, y, z], i) => {
      const rx = x * cos + z * sin;
      const rz = z * cos - x * sin;
      const ry = y - 0.19 + Math.sin(time / 900 + i) * breathe;
      // Slight downward tilt, then perspective.
      const ty = ry * 0.93 + rz * 0.36;
      const perspective = 4 / (4 - rz);
      let sx = width / 2 + rx * scale * perspective;
      let sy = height / 2 - ty * scale * perspective;
      if (pointer) {
        const dx = sx - pointer[0], dy = sy - pointer[1];
        const d = Math.hypot(dx, dy);
        if (d < 70 && d > 0) {
          const push = (1 - d / 70) ** 2 * 18;
          sx += (dx / d) * push;
          sy += (dy / d) * push;
        }
      }
      projected[i][0] = sx;
      projected[i][1] = sy;
      projected[i][2] = rz;
      // Lambert light from the upper left, following the surface as it turns.
      const [nx, ny, nz] = normals[i];
      const lx = nx * cos + nz * sin;
      const lz = nz * cos - nx * sin;
      facing[i] = Math.abs(-0.45 * lx + 0.6 * ny + 0.66 * lz);
    });
  }

  function draw(time) {
    project(time);
    order.sort((a, b) => projected[a][2] - projected[b][2]);
    ctx.clearRect(0, 0, width, height);
    const shown = i => (field.distance[i] <= front ? field.label[i] : previous[i]);
    const unit = Math.max(0.8, Math.min(width, height) / 520);
    for (const i of order) {
      const [x, y, z] = projected[i];
      const near = Math.min(1, Math.max(0, (z + 1.2) / 2.4));
      const label = shown(i);
      // The growth front glows, so the eye can follow each cell as it spreads.
      const wave = front - field.distance[i];
      const growing = wave >= 0 && wave < 0.09 && field.label[i] !== previous[i];
      const set = label < 0 ? colors.idle : colors.shaded[label % colors.shaded.length];
      const light = Math.min(1, 0.15 + near * 0.45 + facing[i] * 0.5);
      const size = (3 + near * 3) * unit * (growing ? 1.35 : 1);
      const level = Math.round(light * (SHADES - 1));
      ctx.fillStyle = growing ? colors.wave[field.label[i] % colors.wave.length] : set[level];
      const side = size * 0.85; // about the area of a dot of that size
      ctx.fillRect(x - side / 2, y - side / 2, side, side);
    }
    seeds.forEach((point, seed) => {
      const [x, y] = projected[point];
      const color = colors.cells[seed % colors.cells.length];
      ctx.beginPath();
      ctx.arc(x, y, 8 * unit, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 18;
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 3;
      ctx.strokeStyle = colors.text;
      ctx.stroke();
    });
  }

  const animating = () => visible && !document.hidden && !reducedMotion.matches;

  function tick(time) {
    frame = 0;
    // Idle drift is slow enough for 30 fps; input and cell growth keep the display rate.
    const idle = !drag && !pointer && front > field.distance[farthest()] + 0.09;
    if (idle && last && time - last < 30) return requestDraw();
    const elapsed = last ? Math.min(0.05, (time - last) / 1000) : 0;
    last = time;
    if (animating()) {
      if (!drag && !pointer) drift += elapsed;
      front += elapsed * 0.6;
    }
    draw(time);
    if (animating()) requestDraw();
    else last = 0;
    updateState();
  }

  function requestDraw() {
    if (!frame && visible) frame = requestAnimationFrame(tick);
  }

  function updateState() {
    canvas.dataset.state = reducedMotion.matches ? 'static' : animating() ? 'running' : 'paused';
  }

  const local = event => {
    const box = canvas.getBoundingClientRect();
    return [event.clientX - box.left, event.clientY - box.top];
  };

  canvas.addEventListener('pointerdown', event => {
    drag = { x: event.clientX, y: event.clientY, yaw, moved: false };
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerType === 'mouse') pointer = local(event);
    if (drag) {
      const dx = event.clientX - drag.x;
      if (Math.hypot(dx, event.clientY - drag.y) > 8) drag.moved = true;
      if (drag.moved) {
        yaw = drag.yaw + dx * 0.008;
        canvas.setPointerCapture(event.pointerId);
      }
    }
    requestDraw();
  });
  canvas.addEventListener('pointerup', event => {
    if (drag && !drag.moved) {
      const [x, y] = local(event);
      let best = -1, bestScore = 30;
      projected.forEach(([px, py, pz], i) => {
        // Prefer the front surface when several points overlap on screen.
        const score = Math.hypot(px - x, py - y) - pz * 4;
        if (score < bestScore) { best = i; bestScore = score; }
      });
      if (best >= 0) addSeed(best);
    }
    drag = null;
    requestDraw();
  });
  canvas.addEventListener('pointercancel', () => { drag = null; });
  canvas.addEventListener('pointerleave', () => { pointer = null; requestDraw(); });

  // The point farthest from every seed, so keyboard users get the same play.
  const farthest = () => field.distance.reduce((far, d, i) => (Number.isFinite(d) && d > field.distance[far] ? i : far), 0);
  document.getElementById('cloud-add').addEventListener('click', () => addSeed(farthest()));
  document.getElementById('cloud-reset').addEventListener('click', () => {
    field = null;
    yaw = -0.65;
    drift = 0;
    setSeeds(spreadSeeds(graph, INITIAL_SEEDS), true);
  });

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) requestDraw();
    else { cancelAnimationFrame(frame); frame = 0; last = 0; canvas.dataset.state = 'paused'; }
  }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) requestDraw(); });
  reducedMotion.addEventListener('change', () => { front = Infinity; requestDraw(); });
  new MutationObserver(() => { readColors(); requestDraw(); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  new ResizeObserver(resize).observe(canvas);

  readColors();
  setSeeds(spreadSeeds(graph, INITIAL_SEEDS), true);
  resize();
})();

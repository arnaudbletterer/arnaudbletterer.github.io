// Drawing and controls of the bundle adjustment demo. The maths is in ba.js.
(() => {
  const $ = (id) => document.getElementById(id);
  const sceneCanvas = $('ba-scene'), photoCanvas = $('ba-photo'), curveCanvas = $('ba-curve'), matrixCanvas = $('ba-matrix');
  const hood = $('ba-hood'), thumbs = [];
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STEP_MS = 550, SHAKE = 1.2;

  const view = { yaw: 0.6, pitch: 0.4, spin: !calm };
  let step = 1, scene, seen, state, start, shown, errors = [], selected = 1, shakes = 0;
  let run = null;            // the solve in progress
  let dirty = true, colors = {};

  function readColors() {
    const style = getComputedStyle(document.querySelector('.demo-stage'));
    const get = (name) => style.getPropertyValue(name).trim();
    colors = {
      text: get('--stage-text'), muted: get('--stage-muted'), line: get('--stage-line'), primary: get('--stage-primary'),
      wall: get('--stage-primary'), roof: get('--cell-6'), door: get('--cell-2'), glass: get('--cell-5'),
      guess: get('--cell-2'), bad: get('--cell-6')
    };
    dirty = true;
  }

  // ---- State -------------------------------------------------------------

  function buildScene(mistakes) {
    const clean = BA.createScene();
    scene = mistakes ? BA.corrupt(clean, 0.08) : clean;
    seen = scene.truth.map(() => new Map());        // per photo: point -> observation
    for (const o of scene.observations) seen[o.c].set(o.p, o);
    drawMatrix();
  }

  function setState(next) {
    state = next;
    shown = BA.align(scene, state);
    dirty = true;
  }

  function restart(next) {
    run = null;
    setState(next);
    errors = [BA.reprojectionError(scene, state)];
  }

  function shake() {
    start = BA.disturb(scene, SHAKE, 3 + (shakes++ % 4));
    restart(start);
  }

  // Always from the shaken model, so that the two ways of step 3 compare fairly.
  function solve(robust) {
    restart(start);
    run = { solver: BA.solver(scene, start, robust), from: shown, to: shown, start: -Infinity, done: false };
  }

  const mix = (a, b, t) => a + (b - a) * t;
  const mixList = (a, b, t) => a.map((v, i) => (Array.isArray(v) ? mixList(v, b[i], t) : mix(v, b[i], t)));

  // Tweens from one solver iteration to the next.
  function advance(now) {
    let t = (now - run.start) / (calm ? 1 : STEP_MS);
    if (t >= 1) {
      if (run.done) {
        run = null;
        setState(state);
        return;
      }
      run.from = shown = run.to;
      const before = state;
      run.done = !run.solver.next();
      state = run.solver.state;
      if (state !== before) errors.push(BA.reprojectionError(scene, state));
      run.to = BA.align(scene, state);
      run.start = now;
      t = 0;
    }
    const e = t * t * (3 - 2 * t);
    shown = {
      cameras: run.to.cameras.map((cam, i) => {
        const a = run.from.cameras[i];
        return { R: mixList(a.R, cam.R, e), t: mixList(a.t, cam.t, e), f: mix(a.f, cam.f, e) };
      }),
      points: mixList(run.from.points, run.to.points, e)
    };
    dirty = true;
  }

  // ---- Drawing -----------------------------------------------------------

  // Sizes the backing store to the element and returns a context in CSS pixels.
  function context(canvas) {
    const ratio = window.devicePixelRatio || 1;
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return { ctx, width, height };
  }

  function viewer(width, height) {
    const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw), cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
    const focal = Math.min(width / 7.4, height / 5) * 9;
    return (X) => {
      const x = cy * X[0] - sy * X[2], z = sy * X[0] + cy * X[2];
      const y = cp * X[1] - sp * z, depth = 11 - (sp * X[1] + cp * z);
      return [width / 2 + focal * x / depth, height / 2 - focal * y / depth, depth];
    };
  }

  function path(ctx, pts, close) {
    ctx.beginPath();
    pts.forEach((p) => ctx.lineTo(p[0], p[1]));
    if (close) ctx.closePath();
  }

  // A camera as a small pyramid opening the way it looks.
  function drawCamera(ctx, project, cam) {
    const C = BA.center(cam), Rt = BA.transpose(cam.R);
    const p = [[0, 0, 0], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]
      .map(([u, v, w]) => project(BA.apply(Rt, [u * 0.17, v * 0.13, w * 0.3]).map((d, k) => C[k] + d)));
    ctx.beginPath();
    for (const [a, b] of [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [2, 3], [3, 4], [4, 1]]) {
      ctx.moveTo(p[a][0], p[a][1]);
      ctx.lineTo(p[b][0], p[b][1]);
    }
    ctx.stroke();
  }

  function drawScene() {
    const { ctx, width, height } = context(sceneCanvas);
    const project = viewer(width, height);
    const pts = shown.points.map(project);

    // The real house, dashed, once the model can differ from it.
    if (step > 1) {
      const real = scene.points.map(project);
      ctx.strokeStyle = colors.muted;
      ctx.globalAlpha = 0.6;
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      for (const l of scene.lines) {
        path(ctx, [real[l.a], real[l.b]]);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // The model: filled walls and roof, painted back to front, then the edges.
    scene.faces
      .map((f) => ({ f, depth: f.around.reduce((s, p) => s + pts[p][2], 0) / f.around.length }))
      .sort((a, b) => b.depth - a.depth)
      .forEach(({ f }) => {
        path(ctx, f.around.map((p) => pts[p]), true);
        ctx.fillStyle = colors[f.part];
        ctx.globalAlpha = f.part === 'wall' || f.part === 'roof' ? 0.22 : 0.45;
        ctx.fill();
      });
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1.8;
    for (const l of scene.lines) {
      ctx.strokeStyle = colors[l.part];
      path(ctx, [pts[l.a], pts[l.b]]);
      ctx.stroke();
    }

    // Where the model thinks each photo was taken from.
    shown.cameras.forEach((cam, i) => {
      const here = project(BA.center(cam));
      ctx.strokeStyle = ctx.fillStyle = i === selected ? colors.guess : colors.muted;
      ctx.lineWidth = i === selected ? 2.5 : 1.2;
      drawCamera(ctx, project, cam);
      ctx.font = `${i === selected ? 'bold ' : ''}12px "Fira Code", monospace`;
      ctx.fillText(i + 1, here[0] + 4, here[1] - 5);
    });
    ctx.lineWidth = 1;
  }

  // Photo c: the house as it really looks, whatever the computer misread in it.
  function drawShot(canvas, c, detailed) {
    const truePixel = (i, p) => BA.project(scene.truth[i], scene.points[p]);
    const { ctx, width } = context(canvas);
    const s = width / BA.WIDTH;
    ctx.strokeStyle = colors.text;
    ctx.lineWidth = detailed ? 1.8 : 1;
    for (const l of scene.lines) {
      if (!seen[c].has(l.a) || !seen[c].has(l.b)) continue;
      const a = truePixel(c, l.a), b = truePixel(c, l.b);
      path(ctx, [[a[0] * s, a[1] * s], [b[0] * s, b[1] * s]]);
      ctx.stroke();
    }
    if (!detailed) return;

    const guess = new Map([...seen[c].keys()].map((p) => [p, BA.project(shown.cameras[c], shown.points[p])]));
    if (step > 1) {
      ctx.strokeStyle = colors.guess;
      ctx.setLineDash([5, 4]);
      for (const l of scene.lines) {
        const a = guess.get(l.a), b = guess.get(l.b);
        if (!a || !b) continue;
        path(ctx, [[a[0] * s, a[1] * s], [b[0] * s, b[1] * s]]);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }
    for (const [p, o] of seen[c]) {
      if (o.good) continue;
      // From where the computer saw the spot to where it really is.
      const q = truePixel(c, p);
      ctx.strokeStyle = colors.bad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(o.u * s, o.v * s, 4, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.lineWidth = 0.8;
      path(ctx, [[o.u * s, o.v * s], [q[0] * s, q[1] * s]]);
      ctx.stroke();
    }
  }

  function drawCurve() {
    const { ctx, width, height } = context(curveCanvas);
    const left = 34, bottom = height - 16, top = 6;
    const low = Math.log10(0.1), high = Math.log10(Math.max(300, ...errors));
    const count = Math.max(12, errors.length - 1);
    const x = (i) => left + (width - left - 8) * i / count;
    const y = (e) => bottom - (bottom - top) * (Math.log10(Math.max(e, 0.1)) - low) / (high - low);
    ctx.font = '11px "Fira Code", monospace';
    ctx.textBaseline = 'middle';
    for (const tick of [0.1, 1, 10, 100]) {
      ctx.strokeStyle = colors.line;
      path(ctx, [[left, y(tick)], [width - 8, y(tick)]]);
      ctx.stroke();
      ctx.fillStyle = colors.muted;
      ctx.fillText(tick, 2, y(tick));
    }
    ctx.fillText('iteration', width - 72, height - 6);
    ctx.strokeStyle = ctx.fillStyle = colors.primary;
    ctx.lineWidth = 2;
    path(ctx, errors.map((e, i) => [x(i), y(e)]));
    ctx.stroke();
    errors.forEach((e, i) => {
      ctx.beginPath();
      ctx.arc(x(i), y(e), 2.6, 0, 2 * Math.PI);
      ctx.fill();
    });
    ctx.lineWidth = 1;
  }

  // Cameras first, then points. On the right, the camera system left after eliminating the
  // points, at the same scale.
  function drawMatrix() {
    if (!hood.open) return;
    const { ctx, width, height } = context(matrixCanvas);
    const nc = scene.truth.length, cameras = 7 * nc, total = cameras + 3 * scene.points.length;
    const side = Math.min(height - 16, width * 0.7), k = side / total;
    const block = (ox, i, j, w, h) => ctx.fillRect(ox + i * k, j * k, Math.max(w * k, 0.8), Math.max(h * k, 0.8));
    ctx.fillStyle = colors.primary;
    for (let c = 0; c < nc; c++) block(0, 7 * c, 7 * c, 7, 7);
    for (let p = 0; p < scene.points.length; p++) block(0, cameras + 3 * p, cameras + 3 * p, 3, 3);
    const seenBy = scene.points.map(() => []);
    for (const o of scene.observations) {
      seenBy[o.p].push(o.c);
      block(0, 7 * o.c, cameras + 3 * o.p, 7, 3);
      block(0, cameras + 3 * o.p, 7 * o.c, 3, 7);
    }
    const reducedX = side + 16;
    // Two cameras are coupled only through the points both see: the darker, the more they share.
    const shared = Array.from({ length: nc }, () => Array(nc).fill(0));
    for (const list of seenBy) for (const a of list) for (const b of list) shared[a][b]++;
    const most = Math.max(...shared.flat());
    ctx.fillStyle = colors.guess;
    shared.forEach((row, a) => row.forEach((n, b) => {
      if (!n) return;
      ctx.globalAlpha = 0.15 + 0.85 * n / most;
      block(reducedX, 7 * a, 7 * b, 7, 7);
    }));
    ctx.globalAlpha = 1;
    ctx.strokeStyle = colors.line;
    ctx.strokeRect(0.5, 0.5, side - 1, side - 1);
    ctx.strokeRect(reducedX, 0.5, cameras * k, cameras * k);
    ctx.font = '11px "Fira Code", monospace';
    ctx.fillStyle = colors.muted;
    ctx.fillText(`${total} × ${total}`, 0, side + 12);
    ctx.fillText(`${cameras} × ${cameras}`, reducedX, cameras * k + 14);
  }

  // One sentence on how far the model is from the photos.
  function writeVerdict() {
    const rms = BA.reprojectionError(scene, shown);
    const right = rms < 2;
    const text = step === 1 ? ''
      : right ? 'Fixed: the model now agrees with the photos.'
      : `Not right yet: the model misses the photos by about ${Math.round(rms)} pixels.`;
    const verdict = $('ba-verdict');
    if (verdict.textContent !== text) verdict.textContent = text;
    verdict.classList.toggle('right', right);
    $('ba-stats').textContent =
      `${scene.truth.length} photos · ${scene.points.length} points · ${scene.observations.length} observations · reprojection error ${rms.toFixed(2)} px`;
  }

  function draw() {
    drawScene();
    drawShot(photoCanvas, selected, true);
    thumbs.forEach((canvas, c) => drawShot(canvas, c, false));
    if (hood.open) drawCurve();
    writeVerdict();
  }

  let thumbsStale = true;
  function frame(now) {
    if (run) advance(now);
    if (view.spin && !run) {
      view.yaw += 0.002;
      drawScene();
    }
    if (dirty) {
      dirty = false;
      if (thumbsStale) {
        thumbsStale = false;
        draw();
      } else {
        drawScene();
        drawShot(photoCanvas, selected, true);
        if (hood.open) drawCurve();
        writeVerdict();
      }
    }
    requestAnimationFrame(frame);
  }

  const redraw = () => { dirty = thumbsStale = true; };

  // ---- Controls ----------------------------------------------------------

  function select(i) {
    selected = i;
    thumbs.forEach((canvas, c) => canvas.parentElement.setAttribute('aria-pressed', c === i));
    $('ba-photo-title').textContent = `Photo ${i + 1}`;
    dirty = true;
  }

  function turn(dx, dy) {
    view.spin = false;
    view.yaw -= dx * 0.008;
    view.pitch = Math.max(-0.1, Math.min(1.45, view.pitch + dy * 0.008));
    dirty = true;
  }

  let drag = null;
  sceneCanvas.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, y: e.clientY, moved: 0 };
    sceneCanvas.setPointerCapture(e.pointerId);
  });
  sceneCanvas.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag = { x: e.clientX, y: e.clientY, moved: drag.moved + Math.abs(dx) + Math.abs(dy) };
    turn(dx, dy);
  });
  sceneCanvas.addEventListener('pointerup', (e) => {
    if (drag && drag.moved < 6) {
      const box = sceneCanvas.getBoundingClientRect(), project = viewer(box.width, box.height);
      const near = shown.cameras
        .map((cam, i) => { const p = project(BA.center(cam)); return [Math.hypot(p[0] - e.clientX + box.left, p[1] - e.clientY + box.top), i]; })
        .sort((a, b) => a[0] - b[0])[0];
      if (near[0] < 40) select(near[1]);
    }
    drag = null;
  });
  sceneCanvas.addEventListener('pointercancel', () => { drag = null; });
  sceneCanvas.addEventListener('keydown', (e) => {
    const move = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
    if (!move) return;
    e.preventDefault();
    turn(...move);
  });

  $('ba-shake').addEventListener('click', shake);
  $('ba-fix').addEventListener('click', () => solve(false));
  $('ba-trust').addEventListener('click', () => solve(false));
  $('ba-doubt').addEventListener('click', () => solve(true));
  hood.addEventListener('toggle', () => { drawMatrix(); dirty = true; });
  window.addEventListener('resize', () => { drawMatrix(); redraw(); });

  window.onThemeChange = () => { readColors(); drawMatrix(); redraw(); };

  // Each step puts the house in the situation its text talks about.
  window.onStepChange = (next) => {
    step = next;
    buildScene(step === 3);
    if (step === 1) restart({ cameras: scene.truth, points: scene.points });
    else shake();
    $('ba-shake').hidden = step === 1;
    $('ba-fix').hidden = step !== 2;
    $('ba-trust').hidden = $('ba-doubt').hidden = step !== 3;
    $('ba-legend').hidden = step === 1;
    if (step === 3) {
      // Show the photo with the most mix-ups.
      const wrong = seen.map((photo) => [...photo.values()].filter((o) => !o.good).length);
      select(wrong.indexOf(Math.max(...wrong)));
    }
    redraw();
  };

  readColors();
  buildScene(false);
  scene.truth.forEach((cam, c) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', `Photo ${c + 1}`);
    const canvas = document.createElement('canvas');
    button.append(canvas);
    button.addEventListener('click', () => select(c));
    $('ba-thumbs').append(button);
    thumbs.push(canvas);
  });
  restart({ cameras: scene.truth, points: scene.points });
  select(selected);
  window.addEventListener('DOMContentLoaded', () => requestAnimationFrame(frame));
})();

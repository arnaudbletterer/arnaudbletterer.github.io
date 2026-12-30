// Drawing and controls of the bundle adjustment demo. The maths is in ba.js.
(() => {
  const $ = (id) => document.getElementById(id);
  const sceneCanvas = $('ba-scene'), photoCanvas = $('ba-photo'), curveCanvas = $('ba-curve'), matrixCanvas = $('ba-matrix');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STEP_MS = 550;

  const view = { yaw: 0.6, pitch: 0.55, spin: !calm };
  let scene, edges, state, shown, errors = [], selected = 0;
  let run = null;            // the solve in progress
  let dirty = true, colors = {};

  function readColors() {
    const style = getComputedStyle(document.querySelector('.demo-stage'));
    const get = (name) => style.getPropertyValue(name).trim();
    colors = {
      stage: get('--stage'), text: get('--stage-text'), muted: get('--stage-muted'), line: get('--stage-line'),
      primary: get('--stage-primary'), selected: get('--cell-2'), good: get('--cell-3'), bad: get('--cell-6')
    };
    dirty = true;
  }

  // ---- State -------------------------------------------------------------

  function buildScene() {
    const clean = BA.createScene({ noise: +$('ba-noise').value });
    scene = $('ba-outliers').checked ? BA.corrupt(clean, 0.08) : clean;
    // Wireframe between neighbouring points, so that a broken reconstruction looks broken.
    edges = [];
    scene.points.forEach((a, i) => {
      for (let j = i + 1; j < scene.points.length; j++) {
        const b = scene.points[j];
        if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 0.24) edges.push([i, j]);
      }
    });
    $('ba-noise-value').textContent = `${(+$('ba-noise').value).toFixed(2)} px`;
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

  const truthState = () => ({ cameras: scene.truth, points: scene.points });
  const reset = () => restart(truthState());
  const disturb = () => restart(BA.disturb(scene, +$('ba-amount').value));

  function solve() {
    const solver = BA.solver(scene, state, $('ba-robust').checked);
    errors = [BA.reprojectionError(scene, state)];
    run = { solver, from: shown, to: shown, start: -Infinity, done: false };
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
    const focal = Math.min(width / 10, height / 6.6) * 12.5;
    return (X) => {
      const x = cy * X[0] - sy * X[2], z = sy * X[0] + cy * X[2];
      const y = cp * X[1] - sp * z, depth = 11 - (sp * X[1] + cp * z);
      return [width / 2 + focal * x / depth, height / 2 - focal * y / depth, depth];
    };
  }

  function frustum(cam) {
    const C = BA.center(cam), Rt = BA.transpose(cam.R);
    const corner = (u, v) => BA.apply(Rt, [u * 0.33 * 900 / cam.f, v * 0.25 * 900 / cam.f, 0.55]).map((d, k) => C[k] + d);
    return [C, corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
  }

  function strokeFrustum(ctx, project, cam) {
    const p = frustum(cam).map(project);
    ctx.beginPath();
    for (const [a, b] of [[0, 1], [0, 2], [0, 3], [0, 4], [1, 2], [2, 3], [3, 4], [4, 1]]) {
      ctx.moveTo(p[a][0], p[a][1]);
      ctx.lineTo(p[b][0], p[b][1]);
    }
    ctx.stroke();
  }

  function pointErrors() {
    const sum = scene.points.map(() => 0), count = scene.points.map(() => 0);
    for (const o of scene.observations) {
      if (!o.good) continue;
      const q = BA.project(shown.cameras[o.c], shown.points[o.p]);
      sum[o.p] += q ? Math.hypot(q[0] - o.u, q[1] - o.v) : 100;
      count[o.p]++;
    }
    return sum.map((s, p) => s / (count[p] || 1));
  }

  function drawScene() {
    const { ctx, width, height } = context(sceneCanvas);
    const project = viewer(width, height);

    // The truth, faint and dashed.
    ctx.strokeStyle = colors.muted;
    ctx.fillStyle = colors.muted;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    for (const cam of scene.truth) strokeFrustum(ctx, project, cam);
    ctx.setLineDash([]);
    for (const X of scene.points) {
      const p = project(X);
      ctx.fillRect(p[0] - 1, p[1] - 1, 2, 2);
    }

    const pts = shown.points.map(project);
    ctx.strokeStyle = colors.primary;
    ctx.globalAlpha = 0.5;
    ctx.beginPath();
    for (const [a, b] of edges) {
      ctx.moveTo(pts[a][0], pts[a][1]);
      ctx.lineTo(pts[b][0], pts[b][1]);
    }
    ctx.stroke();

    const err = pointErrors();
    pts.map((p, i) => i).sort((a, b) => pts[b][2] - pts[a][2]).forEach((i) => {
      ctx.globalAlpha = Math.max(0.35, Math.min(1, 1.6 - (pts[i][2] - 9) / 4));
      ctx.fillStyle = err[i] < 2.5 + +$('ba-noise').value ? colors.good : err[i] < 20 ? colors.selected : colors.bad;
      ctx.beginPath();
      ctx.arc(pts[i][0], pts[i][1], 2.3, 0, 2 * Math.PI);
      ctx.fill();
    });

    ctx.globalAlpha = 1;
    shown.cameras.forEach((cam, i) => {
      const here = project(BA.center(cam)), truth = project(BA.center(scene.truth[i]));
      ctx.strokeStyle = colors.bad;
      ctx.beginPath();
      ctx.moveTo(here[0], here[1]);
      ctx.lineTo(truth[0], truth[1]);
      ctx.stroke();
      ctx.strokeStyle = i === selected ? colors.selected : colors.primary;
      ctx.lineWidth = i === selected ? 2.5 : 1.3;
      strokeFrustum(ctx, project, cam);
      ctx.fillStyle = i === selected ? colors.selected : colors.text;
      ctx.font = '12px "Fira Code", monospace';
      ctx.fillText(i + 1, here[0] + 4, here[1] - 4);
      ctx.lineWidth = 1;
    });
  }

  function drawPhoto() {
    const { ctx, width, height } = context(photoCanvas);
    const s = width / BA.WIDTH;
    ctx.strokeStyle = colors.line;
    ctx.strokeRect(0.5, 0.5, width - 1, height - 1);
    for (const o of scene.observations) {
      if (o.c !== selected) continue;
      const q = BA.project(shown.cameras[o.c], shown.points[o.p]);
      ctx.strokeStyle = o.good ? colors.muted : colors.bad;
      ctx.lineWidth = o.good ? 1 : 1.8;
      ctx.beginPath();
      ctx.arc(o.u * s, o.v * s, 3, 0, 2 * Math.PI);
      ctx.stroke();
      if (!q) continue;
      ctx.strokeStyle = o.good ? colors.selected : colors.bad;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(o.u * s, o.v * s);
      ctx.lineTo(q[0] * s, q[1] * s);
      ctx.stroke();
      ctx.fillStyle = colors.primary;
      ctx.beginPath();
      ctx.arc(q[0] * s, q[1] * s, 1.8, 0, 2 * Math.PI);
      ctx.fill();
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
      ctx.beginPath();
      ctx.moveTo(left, y(tick));
      ctx.lineTo(width - 8, y(tick));
      ctx.stroke();
      ctx.fillStyle = colors.muted;
      ctx.fillText(tick, 2, y(tick));
    }
    ctx.fillText('iteration', width - 72, height - 6);
    ctx.strokeStyle = ctx.fillStyle = colors.primary;
    ctx.lineWidth = 2;
    ctx.beginPath();
    errors.forEach((e, i) => ctx.lineTo(x(i), y(e)));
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
    ctx.fillStyle = colors.selected;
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

  function writeReadout() {
    const rms = BA.reprojectionError(scene, shown);
    const off = shown.points.reduce((sum, X, p) => sum + X.reduce((s, v, i) => s + (v - scene.points[p][i]) ** 2, 0), 0);
    const size = 2.3;       // width of the knot
    $('ba-readout').textContent =
      `Reprojection error ${rms.toFixed(2)} px · 3D error ${(100 * Math.sqrt(off / shown.points.length) / size).toFixed(2)} % of the object · ` +
      `${scene.truth.length} photos, ${scene.points.length} points, ${scene.observations.length} observations`;
  }

  function frame(now) {
    if (run) advance(now);
    if (view.spin && !run) {
      view.yaw += 0.0015;
      dirty = true;
    }
    if (dirty) {
      dirty = false;
      drawScene();
      drawPhoto();
      drawCurve();
      writeReadout();
    }
    requestAnimationFrame(frame);
  }

  // ---- Controls ----------------------------------------------------------

  function select(i) {
    selected = i;
    $('ba-camera').value = i;
    dirty = true;
  }

  function turn(dx, dy) {
    view.spin = false;
    view.yaw -= dx * 0.008;
    view.pitch = Math.max(-0.2, Math.min(1.45, view.pitch + dy * 0.008));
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

  $('ba-camera').addEventListener('change', (e) => select(+e.target.value));
  $('ba-disturb').addEventListener('click', disturb);
  $('ba-solve').addEventListener('click', solve);
  $('ba-reset').addEventListener('click', reset);
  $('ba-robust').addEventListener('change', () => { if (run) disturb(); });
  for (const id of ['ba-noise', 'ba-outliers']) {
    $(id).addEventListener('input', () => { buildScene(); disturb(); });
  }
  $('ba-amount').addEventListener('input', disturb);
  window.addEventListener('resize', () => { drawMatrix(); dirty = true; });

  window.onThemeChange = () => { readColors(); drawMatrix(); };

  // Each step puts the scene in the situation its text talks about.
  window.onStepChange = (step) => {
    const outliers = step === 4;
    $('ba-robust').checked = false;
    sceneCanvas.classList.toggle('short', step === 3);    // leaves room for the matrix
    if ($('ba-outliers').checked !== outliers) {
      $('ba-outliers').checked = outliers;
      buildScene();
    }
    if (step === 1 || step === 3) reset();
    else disturb();
    if (outliers) {
      // Show the photo with the most wrong matches.
      const wrong = scene.truth.map((cam, c) => scene.observations.filter((o) => o.c === c && !o.good).length);
      select(wrong.indexOf(Math.max(...wrong)));
    }
  };

  readColors();
  window.addEventListener('DOMContentLoaded', () => requestAnimationFrame(frame));
  buildScene();
  scene.truth.forEach((cam, i) => $('ba-camera').add(new Option(i + 1, i)));
  reset();
})();

// Bundle adjustment on a synthetic scene: pinhole cameras (rotation, translation, focal length)
// and 3D points, refined by Levenberg-Marquardt with the Schur complement. No DOM in here.
const BA = (() => {
  const WIDTH = 800, HEIGHT = 600, FOCAL = 900;
  const FOCAL_PRIOR = 0.03;      // trust the factory calibration to about 3 %
  const ROBUST_SCALE = 2;        // pixels

  function random(seed) {
    return () => {
      seed = (seed + 0x6D2B79F5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const gaussian = (rand) => Math.sqrt(-2 * Math.log(rand() + 1e-12)) * Math.cos(2 * Math.PI * rand());

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const normalize = (a) => { const n = Math.hypot(...a) || 1; return [a[0] / n, a[1] / n, a[2] / n]; };
  // 3x3 matrices are arrays of three rows.
  const apply = (m, v) => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
  const transpose = (m) => [0, 1, 2].map((i) => [m[0][i], m[1][i], m[2][i]]);
  const multiply = (a, b) => { const t = transpose(b); return a.map((row) => [dot(row, t[0]), dot(row, t[1]), dot(row, t[2])]); };

  // Rodrigues: the rotation of angle |w| around the axis w.
  function rotation(w) {
    const angle = Math.hypot(...w);
    if (angle < 1e-12) return [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const [x, y, z] = [w[0] / angle, w[1] / angle, w[2] / angle];
    const c = Math.cos(angle), s = Math.sin(angle), d = 1 - c;
    return [[c + x * x * d, x * y * d - z * s, x * z * d + y * s],
            [y * x * d + z * s, c + y * y * d, y * z * d - x * s],
            [z * x * d - y * s, z * y * d + x * s, c + z * z * d]];
  }

  const center = (cam) => apply(transpose(cam.R), cam.t).map((v) => -v);

  function toCamera(cam, X) {
    const p = apply(cam.R, X);
    return [p[0] + cam.t[0], p[1] + cam.t[1], p[2] + cam.t[2]];
  }

  function project(cam, X) {
    const p = toCamera(cam, X);
    if (p[2] < 0.1) return null;
    return [cam.f * p[0] / p[2] + WIDTH / 2, cam.f * p[1] / p[2] + HEIGHT / 2];
  }

  function lookAt(eye, target) {
    const z = normalize(sub(target, eye));
    const x = normalize(cross(z, [0, 1, 0]));
    const y = cross(z, x);
    const R = [x, y, z];
    return { R, t: apply(R, eye).map((v) => -v), f: FOCAL };
  }

  // A little house, sampled along its edges: anyone can tell when it is crooked.
  // Points to draw lines between, and the walls and roof to fill.
  function house() {
    const points = [], normals = [], lines = [], faces = [], ids = new Map();

    // A polyline on a surface of normal n: returns the indices of its points, shared at corners.
    function trace(corners, n, part) {
      const along = [];
      for (let c = 0; c + 1 < corners.length; c++) {
        const a = corners[c], b = corners[c + 1];
        const count = Math.max(1, Math.round(Math.hypot(...sub(b, a)) / 0.17));
        for (let i = c ? 1 : 0; i <= count; i++) {
          const X = a.map((v, k) => v + (b[k] - v) * i / count);
          const key = X.map((v) => v.toFixed(3)).join();
          if (!ids.has(key)) {
            ids.set(key, points.push(X) - 1);
            normals.push([]);
          }
          const p = ids.get(key);
          normals[p].push(n);
          if (along.length) lines.push({ a: along[along.length - 1], b: p, part });
          along.push(p);
        }
      }
      return along;
    }
    const face = (corners, n, part) => faces.push({ part, around: trace([...corners, corners[0]], n, part) });

    const x = 0.85, z = 0.65, floor = -0.7, eaves = 0.15, ridge = 0.8;
    for (const s of [-1, 1]) {
      face([[-x, floor, s * z], [x, floor, s * z], [x, eaves, s * z], [-x, eaves, s * z]], [0, 0, s], 'wall');
      face([[s * x, floor, -z], [s * x, floor, z], [s * x, eaves, z], [s * x, ridge, 0], [s * x, eaves, -z]], [s, 0, 0], 'wall');
      face([[-x, eaves, s * z], [x, eaves, s * z], [x, ridge, 0], [-x, ridge, 0]], normalize([0, z, s * (ridge - eaves)]), 'roof');
      // A window on each side wall, two on the back.
      face([[s * x, -0.4, -0.22], [s * x, -0.4, 0.22], [s * x, -0.05, 0.22], [s * x, -0.05, -0.22]], [s, 0, 0], 'glass');
      face([[s * 0.55 - 0.18, -0.4, -z], [s * 0.55 + 0.18, -0.4, -z], [s * 0.55 + 0.18, -0.05, -z], [s * 0.55 - 0.18, -0.05, -z]], [0, 0, -1], 'glass');
    }
    face([[-0.5, floor, z], [-0.15, floor, z], [-0.15, -0.1, z], [-0.5, -0.1, z]], [0, 0, 1], 'door');
    face([[0.2, -0.4, z], [0.6, -0.4, z], [0.6, -0.05, z], [0.2, -0.05, z]], [0, 0, 1], 'glass');
    return { points, normals, lines, faces };
  }

  // Ground truth and the "photos": which camera sees which point, at which pixel.
  function createScene({ cameras = 12, noise = 0.5, seed = 7 } = {}) {
    const rand = random(seed);
    const { points, normals, lines, faces } = house();
    const truth = [];
    for (let i = 0; i < cameras; i++) {
      const a = (i / cameras) * 2 * Math.PI + 0.13;
      truth.push(lookAt([4 * Math.cos(a), i % 2 ? 2 : 0.7, 4 * Math.sin(a)], [0, 0, 0]));
    }
    // A point is seen if the camera faces one of the surfaces it lies on.
    const views = points.map((X, p) => truth
      .map((cam, c) => {
        const ray = normalize(sub(center(cam), X));
        return { c, facing: Math.max(...normals[p].map((n) => dot(n, ray))) };
      })
      .filter((view) => view.facing > 0.1));
    // A point seen by fewer than three cameras cannot be checked, so it is not reconstructed.
    const kept = points.map((X, p) => p).filter((p) => views[p].length >= 3);
    const index = new Map(kept.map((p, i) => [p, i]));
    const observations = [];
    kept.forEach((p, i) => {
      for (const { c } of views[p]) {
        const pixel = project(truth[c], points[p]);
        const u = pixel[0] + noise * gaussian(rand), v = pixel[1] + noise * gaussian(rand);
        observations.push({ c, p: i, u, v, good: true });
      }
    });
    return {
      truth,
      points: kept.map((p) => points[p]),
      observations,
      lines: lines.filter((l) => index.has(l.a) && index.has(l.b)).map((l) => ({ ...l, a: index.get(l.a), b: index.get(l.b) })),
      faces: faces.map((f) => ({ ...f, around: f.around.filter((p) => index.has(p)).map((p) => index.get(p)) }))
    };
  }

  // Replaces a share of the observations with wrong matches: a pixel that belongs to nothing.
  function corrupt(scene, share, seed = 11) {
    const rand = random(seed);
    const observations = scene.observations.map((o) => (rand() < share
      ? { ...o, u: WIDTH * (0.2 + 0.6 * rand()), v: HEIGHT * (0.15 + 0.7 * rand()), good: false }
      : o));
    return { ...scene, observations };
  }

  // Solves A x = b for a symmetric positive definite A (flat n*n array). Returns null if it is not.
  function cholesky(A, b, n) {
    const L = new Float64Array(n * n);
    for (let j = 0; j < n; j++) {
      let d = A[j * n + j];
      for (let k = 0; k < j; k++) d -= L[j * n + k] * L[j * n + k];
      if (!(d > 0)) return null;
      L[j * n + j] = Math.sqrt(d);
      for (let i = j + 1; i < n; i++) {
        let s = A[i * n + j];
        for (let k = 0; k < j; k++) s -= L[i * n + k] * L[j * n + k];
        L[i * n + j] = s / L[j * n + j];
      }
    }
    const x = Float64Array.from(b);
    for (let i = 0; i < n; i++) {
      for (let k = 0; k < i; k++) x[i] -= L[i * n + k] * x[k];
      x[i] /= L[i * n + i];
    }
    for (let i = n - 1; i >= 0; i--) {
      for (let k = i + 1; k < n; k++) x[i] -= L[k * n + i] * x[k];
      x[i] /= L[i * n + i];
    }
    return x;
  }

  // The point closest to all the rays that observe it.
  function triangulate(cameras, seen) {
    const A = new Float64Array(9), b = [0, 0, 0];
    for (const o of seen) {
      const cam = cameras[o.c];
      const d = normalize(apply(transpose(cam.R), [(o.u - WIDTH / 2) / cam.f, (o.v - HEIGHT / 2) / cam.f, 1]));
      const C = center(cam);
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
          const m = (i === j ? 1 : 0) - d[i] * d[j];
          A[i * 3 + j] += m;
          b[i] += m * C[j];
        }
      }
    }
    for (let i = 0; i < 3; i++) A[i * 4] += 1e-6;   // a point seen once would be undetermined
    return Array.from(cholesky(A, b, 3) || [0, 0, 0]);
  }

  function viewsOf(scene) {
    const views = scene.points.map(() => []);
    for (const o of scene.observations) views[o.p].push(o);
    return views;
  }

  // Cauchy loss of one squared error, with scale s; s = Infinity is plain least squares.
  const loss = (e, s) => (s === Infinity ? e : s * s * Math.log1p(e / (s * s)));

  // RANSAC in miniature: a point may jump to where any two of its views put it, if the views
  // as a whole agree better there. This frees points that a wrong match has trapped.
  function retriangulate(scene, state, s) {
    const points = viewsOf(scene).map((seen, p) => {
      const score = (X) => seen.reduce((sum, o) => {
        const r = residual(state.cameras[o.c], X, o);
        return sum + loss(r[0] * r[0] + r[1] * r[1], s);
      }, 0);
      let best = state.points[p], bestScore = score(best);
      for (let i = 0; i < seen.length; i++) {
        for (let j = i + 1; j < seen.length; j++) {
          const X = triangulate(state.cameras, [seen[i], seen[j]]);
          const value = score(X);
          if (value < bestScore) { best = X; bestScore = value; }
        }
      }
      return best;
    });
    return { cameras: state.cameras, points };
  }

  // Knocks the cameras off their true pose and focal length, then re-triangulates the points.
  function disturb(scene, amount, seed = 3) {
    const rand = random(seed);
    const cameras = scene.truth.map((cam) => {
      const R = multiply(rotation([0, 1, 2].map(() => 0.05 * amount * gaussian(rand))), cam.R);
      const C = center(cam).map((v) => v + 0.18 * amount * gaussian(rand));
      return { R, t: apply(R, C).map((v) => -v), f: cam.f * (1 + 0.03 * amount * gaussian(rand)) };
    });
    return { cameras, points: viewsOf(scene).map((seen) => triangulate(cameras, seen)) };
  }

  function residual(cam, X, o) {
    const pixel = project(cam, X);
    return pixel ? [pixel[0] - o.u, pixel[1] - o.v] : [1e3, 1e3];
  }

  // What the solver minimises: the reprojection errors, plus the calibration prior.
  function cost(scene, state, s) {
    let total = 0;
    for (const o of scene.observations) {
      const r = residual(state.cameras[o.c], state.points[o.p], o);
      const e = r[0] * r[0] + r[1] * r[1];
      total += loss(e, s);
    }
    const w = 1 / (FOCAL_PRIOR * FOCAL);
    for (const cam of state.cameras) total += ((cam.f - FOCAL) * w) ** 2;
    return total;
  }

  // One damped step: build the block normal equations, eliminate the points, solve for the cameras.
  function step(scene, state, lambda, s) {
    const nc = state.cameras.length, np = state.points.length, n = 7 * nc;
    const U = state.cameras.map(() => new Float64Array(49)), gc = state.cameras.map(() => new Float64Array(7));
    const V = state.points.map(() => new Float64Array(9)), gp = state.points.map(() => [0, 0, 0]);
    const links = state.points.map(() => []);

    for (const o of scene.observations) {
      const cam = state.cameras[o.c], X = state.points[o.p];
      const p = toCamera(cam, X);
      if (p[2] < 0.1) continue;
      const r = residual(cam, X, o);
      const weight = s === Infinity ? 1 : 1 / (1 + (r[0] * r[0] + r[1] * r[1]) / (s * s));
      const iz = 1 / p[2], rx = [p[0] - cam.t[0], p[1] - cam.t[1], p[2] - cam.t[2]];
      const W = new Float64Array(21);
      for (let row = 0; row < 2; row++) {
        // d(pixel) / d(point in camera frame)
        const d = [0, 0, -cam.f * p[row] * iz * iz];
        d[row] = cam.f * iz;
        const Jc = [...cross(rx, d), ...d, p[row] * iz];      // rotation, translation, focal
        const Jp = apply(transpose(cam.R), d);
        for (let i = 0; i < 7; i++) {
          gc[o.c][i] -= weight * Jc[i] * r[row];
          for (let j = 0; j < 7; j++) U[o.c][i * 7 + j] += weight * Jc[i] * Jc[j];
          for (let j = 0; j < 3; j++) W[i * 3 + j] += weight * Jc[i] * Jp[j];
        }
        for (let i = 0; i < 3; i++) {
          gp[o.p][i] -= weight * Jp[i] * r[row];
          for (let j = 0; j < 3; j++) V[o.p][i * 3 + j] += weight * Jp[i] * Jp[j];
        }
      }
      links[o.p].push({ c: o.c, W });
    }

    const w = 1 / (FOCAL_PRIOR * FOCAL);
    state.cameras.forEach((cam, c) => {
      U[c][48] += w * w;
      gc[c][6] -= w * w * (cam.f - FOCAL);
    });

    // Levenberg-Marquardt damping. It also pins down the gauge, which no photo can fix.
    for (const block of U) for (let i = 0; i < 7; i++) block[i * 8] += lambda * (block[i * 8] + 1);
    for (const block of V) for (let i = 0; i < 3; i++) block[i * 4] += lambda * (block[i * 4] + 1);

    const S = new Float64Array(n * n), b = new Float64Array(n);
    for (let c = 0; c < nc; c++) {
      for (let i = 0; i < 7; i++) {
        b[7 * c + i] = gc[c][i];
        for (let j = 0; j < 7; j++) S[(7 * c + i) * n + 7 * c + j] = U[c][i * 7 + j];
      }
    }

    const inverses = [];
    for (let p = 0; p < np; p++) {
      const columns = [0, 1, 2].map((k) => cholesky(V[p], [0, 1, 2].map((i) => (i === k ? 1 : 0)), 3));
      const inv = columns[0] && columns[1] && columns[2] ? columns : [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      inverses.push(inv);
      for (const a of links[p]) {
        const Y = new Float64Array(21);                       // W V^-1
        for (let i = 0; i < 7; i++) {
          for (let j = 0; j < 3; j++) Y[i * 3 + j] = a.W[i * 3] * inv[0][j] + a.W[i * 3 + 1] * inv[1][j] + a.W[i * 3 + 2] * inv[2][j];
          b[7 * a.c + i] -= Y[i * 3] * gp[p][0] + Y[i * 3 + 1] * gp[p][1] + Y[i * 3 + 2] * gp[p][2];
        }
        for (const other of links[p]) {
          for (let i = 0; i < 7; i++) {
            for (let j = 0; j < 7; j++) {
              S[(7 * a.c + i) * n + 7 * other.c + j] -=
                Y[i * 3] * other.W[j * 3] + Y[i * 3 + 1] * other.W[j * 3 + 1] + Y[i * 3 + 2] * other.W[j * 3 + 2];
            }
          }
        }
      }
    }

    const dc = cholesky(S, b, n);
    if (!dc) return null;

    const cameras = state.cameras.map((cam, c) => {
      const d = dc.subarray(7 * c, 7 * c + 7);
      return {
        R: multiply(rotation([d[0], d[1], d[2]]), cam.R),
        t: [cam.t[0] + d[3], cam.t[1] + d[4], cam.t[2] + d[5]],
        f: cam.f + d[6]
      };
    });
    const points = state.points.map((X, p) => {
      const g = gp[p].slice();                                // back-substitution
      for (const a of links[p]) {
        for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) g[j] -= a.W[i * 3 + j] * dc[7 * a.c + i];
      }
      const inv = inverses[p];
      return X.map((v, i) => v + inv[0][i] * g[0] + inv[1][i] * g[1] + inv[2][i] * g[2]);
    });
    return { cameras, points };
  }

  // Levenberg-Marquardt, one accepted step per call to next(). With the robust loss the scale
  // starts wide and tightens, so a bad starting point is not mistaken for a wall of outliers.
  function solver(scene, start, robust) {
    let state = start, lambda = 1e-3, iteration = 0;
    let scale = robust ? 64 : Infinity;
    return {
      get state() { return state; },
      next() {
        if (iteration >= 40) return false;
        const current = cost(scene, state, scale);
        while (lambda < 1e8) {
          const candidate = step(scene, state, lambda, scale);
          const value = candidate && cost(scene, candidate, scale);
          if (candidate && value < current) {
            const settled = current - value < 1e-4 * current && !(robust && scale > ROBUST_SCALE);
            state = candidate;
            lambda = Math.max(lambda / 4, 1e-6);
            iteration++;
            if (robust) {
              scale = Math.max(ROBUST_SCALE, scale * 0.7);
              state = retriangulate(scene, state, scale);
            }
            return !settled;
          }
          lambda *= 8;
        }
        return false;
      }
    };
  }

  // Root mean square reprojection error, in pixels, over the observations that are real matches.
  function reprojectionError(scene, state) {
    let total = 0, count = 0;
    for (const o of scene.observations) {
      if (!o.good) continue;
      const r = residual(state.cameras[o.c], state.points[o.p], o);
      total += r[0] * r[0] + r[1] * r[1];
      count++;
    }
    return Math.sqrt(total / count);
  }

  // Photos fix a reconstruction only up to position, orientation and scale. To compare with the
  // truth, move the estimate by the similarity that best maps its points onto the true ones.
  function align(scene, state) {
    const mean = (list) => [0, 1, 2].map((k) => list.reduce((s, X) => s + X[k], 0) / list.length);
    const from = mean(state.points), to = mean(scene.points);
    const H = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    let spread = 0;
    state.points.forEach((X, p) => {
      const a = sub(X, from), b = sub(scene.points[p], to);
      spread += dot(a, a);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) H[i][j] += b[i] * a[j];
    });
    // The rotation is the orthogonal factor of H (Higham's iteration).
    const size = Math.hypot(...H[0], ...H[1], ...H[2]) || 1;
    let Q = H.map((row) => row.map((v) => v / size));
    for (let i = 0; i < 30; i++) {
      const cof = [cross(Q[1], Q[2]), cross(Q[2], Q[0]), cross(Q[0], Q[1])];
      const det = dot(Q[0], cof[0]);
      if (Math.abs(det) < 1e-12) break;
      const g = Math.pow(Math.abs(det), -1 / 3);
      Q = Q.map((row, r) => row.map((v, c) => 0.5 * (g * v + cof[r][c] / (det * g))));
    }
    const scale = state.points.reduce((s, X, p) => s + dot(apply(Q, sub(X, from)), sub(scene.points[p], to)), 0) / spread;
    const move = (X) => apply(Q, sub(X, from)).map((v, k) => scale * v + to[k]);
    const points = state.points.map(move);
    const cameras = state.cameras.map((cam) => {
      const R = multiply(cam.R, transpose(Q));
      return { R, t: apply(R, move(center(cam))).map((v) => -v), f: cam.f };
    });
    return { cameras, points };
  }

  return {
    WIDTH, HEIGHT, createScene, corrupt, disturb, solver, reprojectionError, align,
    project, center, toCamera, transpose, apply
  };
})();

if (typeof module !== 'undefined') module.exports = BA;

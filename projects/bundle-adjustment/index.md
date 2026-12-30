---
layout: general_visualizer
title: "Bundle Adjustment"
description: "An interactive guide to bundle adjustment: refine cameras and 3D points together with Levenberg-Marquardt, the Schur complement and a robust loss, by Arnaud Bletterer."
real_world_context:
  title: "Why this matters in daily life"
  summary: "When a phone scans an object in 3D, a drone maps a construction site or a film adds a digital creature to a moving shot, software has to work out where the camera was for every picture. Bundle adjustment is the step that makes all those guesses agree."
custom_scripts:
  - "ba.js"
  - "main.js"
lede: "Twelve photos, unsure cameras. Move cameras and points together until every photo agrees."
further: 'I built this demo, solver included, in plain JavaScript on a synthetic scene. <a href="/#work">See more of my work</a>.'
next_demo:
  url: "/projects/partial-voronoi/"
  title: "Partial Voronoi Diagrams"
  text: "Which cells stay right when part of the map is unknown?"
  image: "/media/voronoi_teaser.png"
math_terms:
  math-term-cam:
    title: 'Camera'
    term: '\mathbf{c}_i'
    desc: 'Pose and focal length of photo $i$: rotation, translation and $f$, so 7 unknowns.'
  math-term-point:
    title: '3D point'
    term: '\mathbf{X}_j'
    desc: 'Position of point $j$: 3 unknowns.'
  math-term-obs:
    title: 'Observation'
    term: '\mathbf{u}_{ij}'
    desc: 'The pixel where photo $i$ saw point $j$. This is the only measured data.'
  math-term-proj:
    title: 'Projection'
    term: '\pi(\mathbf{c}_i, \mathbf{X}_j)'
    desc: 'The pixel where the current guess says point $j$ should appear in photo $i$.'
  math-term-rho:
    title: 'Loss'
    term: '\rho'
    desc: 'How much a residual costs. Plain least squares squares it; a robust loss grows only logarithmically.'
  math-term-lambda:
    title: 'Damping'
    term: '\lambda'
    desc: 'Small: a bold Gauss-Newton step. Large: a short, careful step downhill. It is raised after a bad step and lowered after a good one.'
steps:
  - title: "1. The reprojection error"
    tab: "Photos"
    caption: "Each photo sees some of the points. The photo below compares what it saw (rings) with what the current guess predicts (dots)."
    intuitive_title: "1. What a photo knows"
    intuitive_takeaway: "A photo only tells you **at which pixel** each point appeared. It says nothing about depth, or about where the camera stood."
    intuitive_instruction: "Drag to turn the scene and click a camera to see its photo. Then press **Knock the cameras off**."
    description: >
      Each observation gives one residual: the pixel that was measured, against the pixel where the current cameras and points say it should be. We look for the cameras and points that make all residuals small at once:

      $$ \min_{\mathbf{c}, \mathbf{X}} \sum_{(i,j)} \htmlClass{math-term-rho math-color-4}{\rho}\left( \left\| \htmlClass{math-term-proj math-color-1}{\pi(\mathbf{c}_i, \mathbf{X}_j)} - \htmlClass{math-term-obs math-color-2}{\mathbf{u}_{ij}} \right\| \right) $$
    intuitive_description: >
      Think of stretching a rubber band between each ring (what the photo saw) and its dot (what we predict). Bundle adjustment moves the cameras and the points until the bands are as short as possible, all of them together.
    takeaway: "Photos fix a reconstruction only up to its position, orientation and size. These 7 freedoms are the **gauge**: no photo can tell a small scene nearby from a large one far away. The demo lines the estimate up with the truth before comparing them."
  - title: "2. Levenberg-Marquardt"
    tab: "Solve"
    caption: "The cameras are wrong in position, orientation and focal length, so the points they triangulate are wrong too."
    intuitive_title: "2. Snap them back"
    intuitive_takeaway: "Every guess can be improved a little: ask how each residual would change if each unknown moved, then move them all in the best direction. Repeat."
    intuitive_instruction: "Press **Solve**. Each jump is one accepted iteration; the curve tracks the error on a log scale."
    description: >
      Linearise the residuals around the current guess, with Jacobian $J$, and solve the damped normal equations for the update $\delta$:

      $$ \left( J^\top J + \htmlClass{math-term-lambda math-color-3}{\lambda}\, D \right) \delta = -J^\top \mathbf{r} $$

      Rotations are updated by composing a small rotation, so they stay rotations.
    intuitive_description: >
      Far from the answer, the straight-line approximation lies, so the solver takes short careful steps. Close to the answer it is accurate, and the error drops by orders of magnitude in very few iterations.
    takeaway: "The error stops near the **noise** of the measurements, not at zero. Raise the pixel noise and the floor rises with it. A weak prior keeps each focal length close to its factory calibration."
  - title: "3. The Schur complement"
    tab: "Structure"
    caption: "Most of the big system is zero: a point only talks to the cameras that see it, and points never talk to each other."
    intuitive_title: "3. Why it is fast"
    intuitive_takeaway: "There are far more points than cameras. Solve the points out of the problem first, and what is left is **tiny**."
    intuitive_instruction: "Look at the matrix below the scene. The small square is the system that actually gets solved, drawn at the same scale."
    description: >
      Order the unknowns as cameras then points. The system has an arrow shape, with $U$ and $V$ block diagonal:

      $$ \begin{bmatrix} U & W \\ W^\top & V \end{bmatrix} \begin{bmatrix} \delta_c \\ \delta_p \end{bmatrix} = \begin{bmatrix} g_c \\ g_p \end{bmatrix} $$

      $V$ is made of independent $3 \times 3$ blocks, so it is cheap to invert. Eliminating the points leaves a system in the cameras alone:

      $$ \left( U - W V^{-1} W^\top \right) \delta_c = g_c - W V^{-1} g_p $$

      The points then follow by back-substitution, one at a time.
    intuitive_description: >
      If the cameras were known, each point could be found on its own, without looking at the others. The trick is to use that: express every point through the cameras, solve for the few camera unknowns, then fill the points back in.
    takeaway: "This sparsity is what lets the same method scale from this toy to reconstructions with thousands of photos."
  - title: "4. Robust loss"
    tab: "Bad matches"
    caption: "Now 8% of the observations are wrong matches (highlighted in the photo). Least squares believes them."
    intuitive_title: "4. When the data lies"
    intuitive_takeaway: "A wrong match is far from its prediction, and squaring makes it shout louder than hundreds of good ones. A **robust loss** lets the solver stop listening."
    intuitive_instruction: "Press **Solve** and watch it settle in the wrong place. Then tick **Robust loss** and press **Solve** again."
    description: >
      The Cauchy loss $\htmlClass{math-term-rho math-color-4}{\rho}(r) = s^2 \log(1 + r^2 / s^2)$ is solved by reweighting: each residual gets the weight

      $$ w = \frac{1}{1 + r^2 / s^2} $$

      The scale $s$ starts wide and tightens to 2 pixels, so that a bad starting point is not mistaken for a wall of outliers. Points trapped by a wrong match are re-triangulated from pairs of views, as in RANSAC.
    intuitive_description: >
      Least squares is a vote where the loudest voter wins. The robust loss turns down the volume of anyone who disagrees wildly with everybody else.
    takeaway: "The loss alone is not enough: with a poor start, a point can stay stuck on its wrong match. Robust loss, gradual tightening and re-triangulation together bring it home."
---
<p id="stage-caption" aria-live="polite"></p>
<div class="canvas-wrap wide">
  <canvas id="ba-scene" class="ba-scene" tabindex="0" role="img" aria-label="3D scene: cameras around a knot of points. Drag or use the arrow keys to turn it."></canvas>
  <div class="stage-actions">
    <button type="button" class="btn" id="ba-disturb">Knock the cameras off</button>
    <button type="button" class="btn btn-primary" id="ba-solve">Solve</button>
  </div>
  <p class="ba-readout" id="ba-readout" aria-live="polite"></p>
  <div class="ba-panels">
    <figure><figcaption><label for="ba-camera">Photo</label> <select id="ba-camera"></select></figcaption><canvas id="ba-photo" role="img" aria-label="Selected photo: measured and predicted pixels"></canvas></figure>
    <figure><figcaption>Error on good matches (px, log scale)</figcaption><canvas id="ba-curve" role="img" aria-label="Error at each iteration"></canvas></figure>
    <figure><figcaption>Non-zeros of the system</figcaption><canvas id="ba-matrix" role="img" aria-label="Sparsity of the normal equations and of the reduced camera system"></canvas></figure>
  </div>
</div>
<div class="control-bar">
  <div class="field"><label for="ba-amount">Camera error</label><input type="range" id="ba-amount" min="0.2" max="2" step="0.1" value="1"></div>
  <div class="field"><label for="ba-noise">Pixel noise</label><input type="range" id="ba-noise" min="0" max="3" step="0.25" value="0.5"><span class="val" id="ba-noise-value"></span></div>
  <label class="field"><input type="checkbox" id="ba-outliers"> Wrong matches</label>
  <label class="field"><input type="checkbox" id="ba-robust"> Robust loss</label>
  <button type="button" class="btn" id="ba-reset">Reset</button>
</div>

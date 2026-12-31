---
layout: general_visualizer
title: "Bundle Adjustment"
description: "How can flat photos become a 3D model? An interactive, plain-language guide to bundle adjustment, with the maths for those who want it, by Arnaud Bletterer."
real_world_context:
  title: "Why this matters in daily life"
  summary: "When a phone scans an object in 3D, a drone maps a building site or a film adds a digital creature to a moving shot, a computer has to work out where the camera was for every picture. This is how it gets them all to agree."
custom_scripts:
  - "ba.js"
  - "main.js"
lede: "How can flat photos become a 3D house? Watch the computer work out where each one was taken."
further: 'I built this demo, maths included, in plain JavaScript on a made-up house. <a href="/#work">See more of my work</a>.'
next_demo:
  url: "/projects/partial-voronoi/"
  title: "Partial Voronoi Diagrams"
  text: "Which cells stay right when part of the map is unknown?"
  image: "/media/voronoi_teaser.png"
math_terms:
  math-term-cam:
    title: 'Camera'
    term: '\mathbf{c}_i'
    desc: 'Where photo $i$ was taken from, which way it looked and how much it zoomed: 7 numbers to find.'
  math-term-point:
    title: '3D point'
    term: '\mathbf{X}_j'
    desc: 'Position of spot $j$ of the house in space: 3 numbers to find.'
  math-term-pairs:
    title: 'Sightings'
    term: '(i,j)'
    desc: 'Every pair "photo $i$ shows point $j$". The sum adds up one miss per pair, 962 here.'
  math-term-proj:
    title: 'Projection'
    term: '\pi(\mathbf{c}_i, \mathbf{X}_j)'
    desc: 'The pixel where the model says point $j$ should appear in photo $i$.'
  math-term-obs:
    title: 'Observation'
    term: '\mathbf{u}_{ij}'
    desc: 'The pixel where photo $i$ actually shows point $j$. This is the only measured data.'
  math-term-rho:
    title: 'Loss'
    term: '\rho'
    desc: 'How much a miss costs. Plain least squares squares it; a robust loss grows much more slowly.'
  math-term-jac:
    title: 'Jacobian'
    term: 'J'
    desc: 'A table of slopes: how much each miss changes when each camera or point number moves a little.'
  math-term-res:
    title: 'Misses'
    term: '\mathbf{r}'
    desc: 'All the current misses stacked in one long list: two numbers (across and down) per sighting.'
  math-term-delta:
    title: 'Update'
    term: '\delta'
    desc: 'The nudge we are solving for: how much to move every camera and point number.'
  math-term-lambda:
    title: 'Damping'
    term: '\lambda'
    desc: 'Small: a bold step. Large: a short, careful one. Raised after a bad step, lowered after a good one.'
  math-term-diag:
    title: 'Scaling'
    term: 'D'
    desc: 'The diagonal of $J^\top J$. It lets the damping treat pixels of zoom and metres of position fairly.'
  math-term-ublock:
    title: 'Camera block'
    term: 'U'
    desc: 'The part of the damped system linking camera numbers with each other. One 7 × 7 block per camera.'
  math-term-vblock:
    title: 'Point block'
    term: 'V'
    desc: 'The part linking point numbers with each other. One small 3 × 3 block per point, so it is cheap to invert.'
  math-term-wblock:
    title: 'Mixed block'
    term: 'W'
    desc: 'The part linking cameras with points. A block is non-zero only if that camera sees that point.'
  math-term-dcam:
    title: 'Camera update'
    term: '\delta_c'
    desc: 'The part of the nudge that moves the cameras. Solved first.'
  math-term-gcam:
    title: 'Camera right-hand side'
    term: 'g_c'
    desc: 'The camera part of $-J^\top \mathbf{r}$: which way the cameras are being pulled.'
  math-term-gpoint:
    title: 'Point right-hand side'
    term: 'g_p'
    desc: 'The point part of $-J^\top \mathbf{r}$: which way the points are being pulled.'
  math-term-miss:
    title: 'Miss'
    term: 'r'
    desc: 'Distance in pixels between where a point was seen and where the model puts it.'
  math-term-scale:
    title: 'Scale'
    term: 's'
    desc: 'The size of miss considered normal. Misses far beyond it are treated as suspicious.'
  math-term-weight:
    title: 'Weight'
    term: 'w'
    desc: 'How much the computer listens to this sighting: close to 1 if it fits, close to 0 if it is far off.'
steps:
  - title: "1. The reprojection error"
    tab: "Take photos"
    caption: "Twelve photos of a little house, taken from all around it."
    intuitive_title: "1. A photo is flat"
    intuitive_takeaway: "A photo shows **where** things appear, not **how far away** they are. But with many photos from different places, a computer can work out the shape of the house."
    intuitive_instruction: "Tap the small photos to look at them. Drag the house to turn it: the little pyramids show where each photo was taken."
    description: >
      We look for the cameras $\mathbf{c}_i$ and 3D points $\mathbf{X}_j$ that put every point back on the pixel $\mathbf{u}_{ij}$ where it was seen. $\pi$ is the projection, how a camera turns a 3D point into a pixel, and $\rho$ says how much a miss costs. Hover or tap any coloured symbol for its meaning.

      $$ \min_{\mathbf{c},\, \mathbf{X}} \sum_{\htmlClass{math-term-pairs math-color-5}{(i,j)}} \htmlClass{math-term-rho math-color-4}{\rho}\left( \left\| \htmlClass{math-term-proj math-color-6}{\pi}(\htmlClass{math-term-cam math-color-1}{\mathbf{c}_i}, \htmlClass{math-term-point math-color-3}{\mathbf{X}_j}) - \htmlClass{math-term-obs math-color-2}{\mathbf{u}_{ij}} \right\| \right) $$
    intuitive_description: >
      You do the same with your two eyes: each sees the world from a slightly different place, and your brain turns the difference into depth.
    takeaway: "Photos alone cannot tell a doll's house from a real one: position, orientation and size stay free. These 7 freedoms are called the **gauge**."
  - title: "2. Levenberg-Marquardt and the Schur complement"
    tab: "Fix the model"
    caption: "The computer's first guess of where the photos were taken is wrong, so the house it builds is crooked."
    intuitive_title: "2. Nudge until it fits"
    intuitive_takeaway: "The computer moves every camera and every corner **a little**, checks whether the model now matches the photos better, and repeats. This is called **bundle adjustment**."
    intuitive_instruction: "Press **Fix the model**. The dashed outline is the real house."
    description: >
      Linearise the misses $\mathbf{r}$ around the current guess, with the Jacobian $J$ (how each miss reacts to each unknown), and solve for the update $\delta$. $\lambda$ damps the step and $D$ is the diagonal of $J^\top J$:

      $$ \left( \htmlClass{math-term-jac math-color-1}{J}^\top \htmlClass{math-term-jac math-color-1}{J} + \htmlClass{math-term-lambda math-color-3}{\lambda}\, \htmlClass{math-term-diag math-color-4}{D} \right) \htmlClass{math-term-delta math-color-6}{\delta} = -\htmlClass{math-term-jac math-color-1}{J}^\top \htmlClass{math-term-res math-color-2}{\mathbf{r}} $$

      Points never appear together in a residual, so they can be eliminated first (the Schur complement), leaving a much smaller system in the camera update $\delta_c$ alone. $U$, $V$ and $W$ are the camera, point and mixed blocks of the damped matrix, and $g_c$, $g_p$ the camera and point parts of $-J^\top \mathbf{r}$:

      $$ \left( \htmlClass{math-term-ublock math-color-1}{U} - \htmlClass{math-term-wblock math-color-4}{W} \htmlClass{math-term-vblock math-color-3}{V}^{-1} \htmlClass{math-term-wblock math-color-4}{W}^\top \right) \htmlClass{math-term-dcam math-color-6}{\delta_c} = \htmlClass{math-term-gcam math-color-2}{g_c} - \htmlClass{math-term-wblock math-color-4}{W} \htmlClass{math-term-vblock math-color-3}{V}^{-1} \htmlClass{math-term-gpoint math-color-5}{g_p} $$

      **Under the hood**, below the photos, shows both systems.
    intuitive_description: >
      In the photo, the solid drawing is what the camera saw and the dashed orange one is what the model predicts. Fixing the model means sliding the orange drawing onto the solid one, in all twelve photos at once.
    takeaway: "The miss stops near the measurement noise, half a pixel here, not at zero."
  - title: "3. Robust loss"
    tab: "Spot mistakes"
    caption: "Computers sometimes mistake one corner for another. Here about 1 spot in 12 is wrong."
    intuitive_title: "3. Do not believe everything"
    intuitive_takeaway: "A few mistakes can drag the whole model off. The cure: give **less weight** to whatever disagrees wildly with everything else."
    intuitive_instruction: "First press **Trust every spot**, then **Ignore the odd ones**. The mistakes are circled in red so you can see them; the computer is not told."
    description: >
      The Cauchy loss makes a huge miss cost little more than a large one:

      $$ \htmlClass{math-term-rho math-color-4}{\rho}(\htmlClass{math-term-miss math-color-2}{r}) = \htmlClass{math-term-scale math-color-3}{s}^2 \log\left(1 + \frac{\htmlClass{math-term-miss math-color-2}{r}^2}{\htmlClass{math-term-scale math-color-3}{s}^2}\right) $$

      In practice, each sighting gets a weight that drops as its miss grows:

      $$ \htmlClass{math-term-weight math-color-1}{w} = \frac{1}{1 + \htmlClass{math-term-miss math-color-2}{r}^2 / \htmlClass{math-term-scale math-color-3}{s}^2} $$

      The scale $s$ starts wide and tightens to 2 pixels, and points trapped by a wrong spot are re-triangulated from pairs of photos, as in RANSAC.
    intuitive_description: >
      It is like asking twelve witnesses what happened: if one tells a completely different story from all the others, you stop listening to that one.
    takeaway: "The loss alone is not enough: from a poor first guess, a point can stay stuck on its wrong spot. Gradual tightening and re-triangulation bring it home."
---
<p id="stage-caption" aria-live="polite"></p>
<div class="canvas-wrap wide">
  <div class="ba-top">
    <figure>
      <figcaption>The computer's 3D model</figcaption>
      <canvas id="ba-scene" class="ba-scene" tabindex="0" role="img" aria-label="3D model of a house surrounded by cameras. Drag or use the arrow keys to turn it."></canvas>
    </figure>
    <figure>
      <figcaption id="ba-photo-title">Photo</figcaption>
      <canvas id="ba-photo" class="ba-photo" role="img" aria-label="The selected photo of the house"></canvas>
    </figure>
  </div>
  <p class="ba-legend" id="ba-legend">3D: <span class="ba-key-real">real house</span> · Photo: <span class="ba-key-seen">what it shows</span> <span class="ba-key-guess">what the model predicts</span></p>
  <p class="ba-verdict" id="ba-verdict" aria-live="polite"></p>
  <div class="stage-actions">
    <button type="button" class="btn" id="ba-shake">Shake it again</button>
    <button type="button" class="btn btn-primary" id="ba-fix">Fix the model</button>
    <button type="button" class="btn btn-primary" id="ba-trust">Trust every spot</button>
    <button type="button" class="btn btn-primary" id="ba-doubt">Ignore the odd ones</button>
  </div>
  <div class="ba-thumbs" id="ba-thumbs" role="group" aria-label="The twelve photos"></div>
  <details class="ba-hood" id="ba-hood">
    <summary>Under the hood (for the curious)</summary>
    <p class="ba-stats" id="ba-stats"></p>
    <div class="ba-panels">
      <figure><figcaption>Miss at each iteration (px, log scale)</figcaption><canvas id="ba-curve" role="img" aria-label="Error at each iteration"></canvas></figure>
      <figure><figcaption>The equations, before and after removing the points</figcaption><canvas id="ba-matrix" role="img" aria-label="Sparsity of the normal equations and of the reduced camera system"></canvas></figure>
    </div>
  </details>
</div>

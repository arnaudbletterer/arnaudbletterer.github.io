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
    desc: 'Where photo $i$ was taken from, which way it looked and how much it zoomed: 7 unknowns.'
  math-term-point:
    title: '3D point'
    term: '\mathbf{X}_j'
    desc: 'Position of corner $j$ of the house: 3 unknowns.'
  math-term-obs:
    title: 'Observation'
    term: '\mathbf{u}_{ij}'
    desc: 'The pixel where photo $i$ shows point $j$. This is the only measured data.'
  math-term-proj:
    title: 'Projection'
    term: '\pi(\mathbf{c}_i, \mathbf{X}_j)'
    desc: 'The pixel where the model says point $j$ should appear in photo $i$.'
  math-term-rho:
    title: 'Loss'
    term: '\rho'
    desc: 'How much a miss costs. Plain least squares squares it; a robust loss grows only logarithmically.'
  math-term-lambda:
    title: 'Damping'
    term: '\lambda'
    desc: 'Small: a bold step. Large: a short, careful one. Raised after a bad step, lowered after a good one.'
steps:
  - title: "1. The reprojection error"
    tab: "Take photos"
    caption: "Twelve photos of a little house, taken from all around it."
    intuitive_title: "1. A photo is flat"
    intuitive_takeaway: "A photo shows **where** things appear, not **how far away** they are. But with many photos from different places, a computer can work out the shape of the house."
    intuitive_instruction: "Tap the small photos to look at them. Drag the house to turn it: the little pyramids show where each photo was taken."
    description: >
      We look for the cameras $\mathbf{c}_i$ and 3D points $\mathbf{X}_j$ that put every point back on the pixel where it was seen:

      $$ \min_{\mathbf{c}, \mathbf{X}} \sum_{(i,j)} \htmlClass{math-term-rho math-color-4}{\rho}\left( \left\| \htmlClass{math-term-proj math-color-1}{\pi(\mathbf{c}_i, \mathbf{X}_j)} - \htmlClass{math-term-obs math-color-2}{\mathbf{u}_{ij}} \right\| \right) $$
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
      Linearise the misses $\mathbf{r}$ around the current guess, with Jacobian $J$, and solve for the update $\delta$:

      $$ \left( J^\top J + \htmlClass{math-term-lambda math-color-3}{\lambda}\, D \right) \delta = -J^\top \mathbf{r} $$

      Points never appear together in a residual, so they can be eliminated first (the Schur complement), leaving a much smaller system in the cameras alone:

      $$ \left( U - W V^{-1} W^\top \right) \delta_c = g_c - W V^{-1} g_p $$

      **Under the hood**, below the photos, shows both systems.
    intuitive_description: >
      In the photo, the white drawing is what the camera saw and the dashed orange one is what the model predicts. Fixing the model means sliding the orange drawing onto the white one, in all twelve photos at once.
    takeaway: "The miss stops near the measurement noise, half a pixel here, not at zero."
  - title: "3. Robust loss"
    tab: "Spot mistakes"
    caption: "Computers sometimes mistake one corner for another. Here about 1 spot in 12 is wrong."
    intuitive_title: "3. Do not believe everything"
    intuitive_takeaway: "A few mistakes can drag the whole model off. The cure: give **less weight** to whatever disagrees wildly with everything else."
    intuitive_instruction: "First press **Trust every spot**, then **Ignore the odd ones**. The mistakes are circled in red so you can see them; the computer is not told."
    description: >
      The Cauchy loss $\htmlClass{math-term-rho math-color-4}{\rho}(r) = s^2 \log(1 + r^2 / s^2)$ is solved by reweighting each miss:

      $$ w = \frac{1}{1 + r^2 / s^2} $$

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

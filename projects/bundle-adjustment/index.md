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
    desc: 'Where photo $i$ was taken from, which way it looked and how much it zoomed.'
  math-term-point:
    title: '3D point'
    term: '\mathbf{X}_j'
    desc: 'Where spot $j$ of the house is in space.'
  math-term-pairs:
    title: 'Sightings'
    term: '(i,j)'
    desc: 'Every time a photo $i$ shows a spot $j$. We add up one miss for each.'
  math-term-proj:
    title: 'Projection'
    term: '\pi(\mathbf{c}_i, \mathbf{X}_j)'
    desc: 'Where the model says spot $j$ should appear in photo $i$.'
  math-term-obs:
    title: 'Observation'
    term: '\mathbf{u}_{ij}'
    desc: 'Where photo $i$ really shows spot $j$. This is all the computer measures.'
  math-term-rho:
    title: 'Loss'
    term: '\rho'
    desc: 'How much a miss counts against the model.'
  math-term-jac:
    title: 'Jacobian'
    term: 'J'
    desc: 'How much each miss changes when a camera or a point moves a little.'
  math-term-res:
    title: 'Misses'
    term: '\mathbf{r}'
    desc: 'All the current misses, in one long list.'
  math-term-delta:
    title: 'Update'
    term: '\delta'
    desc: 'How far to move every camera and point. This is what we solve for.'
  math-term-lambda:
    title: 'Damping'
    term: '\lambda'
    desc: 'The caution dial. Higher means shorter, safer steps.'
  math-term-diag:
    title: 'Scaling'
    term: 'D'
    desc: 'Puts quantities of different sizes, such as zoom and position, on an equal footing.'
  math-term-ublock:
    title: 'Camera block'
    term: 'U'
    desc: 'How the camera settings affect each other.'
  math-term-vblock:
    title: 'Point block'
    term: 'V'
    desc: 'How the point positions affect each other. Easy to undo, one point at a time.'
  math-term-wblock:
    title: 'Mixed block'
    term: 'W'
    desc: 'Which camera sees which point, and how strongly they affect each other.'
  math-term-dcam:
    title: 'Camera update'
    term: '\delta_c'
    desc: 'The nudge to the cameras.'
  math-term-gcam:
    title: 'Camera right-hand side'
    term: 'g_c'
    desc: 'Which way the misses pull the cameras.'
  math-term-gpoint:
    title: 'Point right-hand side'
    term: 'g_p'
    desc: 'Which way the misses pull the points.'
  math-term-miss:
    title: 'Miss'
    term: 'r'
    desc: 'The gap, in pixels, between a spot in the photo and in the model.'
  math-term-scale:
    title: 'Scale'
    term: 's'
    desc: 'The size of miss that is still considered normal.'
  math-term-weight:
    title: 'Weight'
    term: 'w'
    desc: 'How much the computer trusts this spot.'
steps:
  - title: "The goal"
    tab: "Take photos"
    caption: "Twelve photos of a little house, taken from all around it."
    intuitive_title: "1. A photo is flat"
    intuitive_takeaway: "A photo shows **where** things appear, not **how far away** they are. But with many photos from different places, a computer can work out the shape of the house."
    intuitive_instruction: "Tap the small photos to look at them. Drag the house to turn it: the little pyramids show where each photo was taken."
    description: >
      Find the cameras and the points that make the total miss as small as possible:

      $$ \min_{\mathbf{c},\, \mathbf{X}} \sum_{\htmlClass{math-term-pairs math-color-5}{(i,j)}} \htmlClass{math-term-rho math-color-4}{\rho}\left( \left\| \htmlClass{math-term-proj math-color-6}{\pi}(\htmlClass{math-term-cam math-color-1}{\mathbf{c}_i}, \htmlClass{math-term-point math-color-3}{\mathbf{X}_j}) - \htmlClass{math-term-obs math-color-2}{\mathbf{u}_{ij}} \right\| \right) $$

      A miss is the gap between where a photo shows a spot and where the model puts it. Tap a colour to see what each symbol means.
    intuitive_description: >
      You do the same with your two eyes: each sees from a slightly different place, and your brain turns the difference into depth.
    takeaway: "Photos alone cannot give the real size: a doll's house and a real one can look exactly the same."
  - title: "One careful step"
    tab: "Fix the model"
    caption: "The computer's first guess of where the photos were taken is wrong, so the house it builds is crooked."
    intuitive_title: "2. Nudge until it fits"
    intuitive_takeaway: "The computer moves every camera and every corner **a little**, checks whether the model now matches the photos better, and repeats. This is called **bundle adjustment**."
    intuitive_instruction: "Press **Fix the model**. The dashed outline is the real house."
    description: >
      This gives the next nudge to every camera and point:

      $$ \left( \htmlClass{math-term-jac math-color-1}{J}^\top \htmlClass{math-term-jac math-color-1}{J} + \htmlClass{math-term-lambda math-color-3}{\lambda}\, \htmlClass{math-term-diag math-color-4}{D} \right) \htmlClass{math-term-delta math-color-6}{\delta} = -\htmlClass{math-term-jac math-color-1}{J}^\top \htmlClass{math-term-res math-color-2}{\mathbf{r}} $$

      There are many unknowns, so a shortcut finds the cameras' nudge first, then the points':

      $$ \left( \htmlClass{math-term-ublock math-color-1}{U} - \htmlClass{math-term-wblock math-color-4}{W} \htmlClass{math-term-vblock math-color-3}{V}^{-1} \htmlClass{math-term-wblock math-color-4}{W}^\top \right) \htmlClass{math-term-dcam math-color-6}{\delta_c} = \htmlClass{math-term-gcam math-color-2}{g_c} - \htmlClass{math-term-wblock math-color-4}{W} \htmlClass{math-term-vblock math-color-3}{V}^{-1} \htmlClass{math-term-gpoint math-color-5}{g_p} $$

      Specialists call these Levenberg-Marquardt and the Schur complement.
    intuitive_description: >
      Think of walking downhill in fog: take a step, check that you went down, then take the next one.
    takeaway: "The match never becomes perfect: here each spot is measured to about half a pixel."
  - title: "Doubting the odd ones"
    tab: "Spot mistakes"
    caption: "Computers sometimes mistake one corner for another. Here about 1 spot in 12 is wrong."
    intuitive_title: "3. Do not believe everything"
    intuitive_takeaway: "A few mistakes can drag the whole model off. The cure: give **less weight** to whatever disagrees wildly with everything else."
    intuitive_instruction: "First press **Trust every spot**, then **Ignore the odd ones**. The mistakes are circled in red so you can see them; the computer is not told."
    description: >
      A huge miss should not count much more than a large one:

      $$ \htmlClass{math-term-rho math-color-4}{\rho}(\htmlClass{math-term-miss math-color-2}{r}) = \htmlClass{math-term-scale math-color-3}{s}^2 \log\left(1 + \frac{\htmlClass{math-term-miss math-color-2}{r}^2}{\htmlClass{math-term-scale math-color-3}{s}^2}\right) $$

      So each spot gets a weight, near 1 when it fits and near 0 when it is far off:

      $$ \htmlClass{math-term-weight math-color-1}{w} = \frac{1}{1 + \htmlClass{math-term-miss math-color-2}{r}^2 / \htmlClass{math-term-scale math-color-3}{s}^2} $$

      The computer starts tolerant, then gets stricter.
    intuitive_description: >
      Imagine twelve witnesses. If one tells a completely different story, you listen to that one less.
    takeaway: "A spot stuck in the wrong place is also worked out again from two photos."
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

---
layout: general_visualizer
title: "The Bilateral Filter"
description: "An interactive didactic guide to edge-preserving bilateral filtering in computer graphics and image processing by Arnaud Bletterer."
teaser_image: "media/bilateral_teaser.jpg"
real_world_context:
  badge: "Smartphone Cameras & Portrait Mode"
  icon: "fa-solid fa-camera-retro"
  title: "Why this matters in daily life"
  summary: "Have you ever wondered how your smartphone camera smooths out skin blemishes and grainy sensor noise in low light without turning your eyelashes, pupils, or glasses into a blurry smear? The bilateral filter is one classic answer."
custom_scripts:
  - "main.js"
lede: "Remove the noise from an image without blurring its edges."
further: 'I built this demo. <a href="/#work">See more of my work</a>.'
next_demo:
  url: "/projects/partial-voronoi/"
  title: "Partial Voronoi Diagrams"
  text: "Which cells stay right when part of the map is unknown?"
  image: "/media/voronoi_teaser.png"
article: "/2026/09/21/the-hubris-of-expertise.html"
math_terms:
  math-term-g:
    title: "Input Value"
    term: "I(q)"
    desc: "The intensity/color value of the neighboring pixel $q$ before filtering."
  math-term-step1-ks:
    title: "Space Kernel"
    term: "k_s(\\|q - p\\|)"
    desc: "Evaluates the geometric proximity between the neighbor pixel $q$ and the center pixel $p$ using a Gaussian curve. Decreases as spatial distance increases."
  math-term-step1-q:
    title: "Neighbor Pixel"
    term: "q"
    desc: "A spatial coordinate of a neighboring pixel inside the filter window."
  math-term-step1-p:
    title: "Target Pixel"
    term: "p"
    desc: "The spatial coordinate of the center pixel currently being processed."
  math-term-step1-sigmas:
    title: "Spatial Sigma"
    term: '\sigma_s'
    desc: "The spatial standard deviation. Controls the radius and weight distribution of the space kernel."
  math-term-step2-kr:
    title: "Range Kernel"
    term: "k_r(\\|I(q) - I(p)\\|)"
    desc: "Evaluates the intensity/color similarity between the neighbor value $I(q)$ and center value $I(p)$ using a Gaussian curve. Drops to zero if values are very different."
  math-term-step2-iq:
    title: "Neighbor Value"
    term: "I(q)"
    desc: "The intensity/color value of the neighbor pixel $q$."
  math-term-step2-ip:
    title: "Center Value"
    term: "I(p)"
    desc: "The intensity/color value of the center target pixel $p$."
  math-term-step2-sigmar:
    title: "Range Sigma"
    term: '\sigma_r'
    desc: "The range standard deviation. Controls how sensitive the filter is to color differences (edge sensitivity)."
  math-term-step3-out:
    title: "Bilateral Output"
    term: "I'(p)"
    desc: "The new edge-preserving filtered color/intensity computed for the target pixel $p$."
  math-term-step3-wp:
    title: "Normalization Factor"
    term: "W_p"
    desc: "The sum of all combined weights over the neighborhood. Normalizes the output so the filtered intensity remains valid."
  math-term-step3-iq:
    title: "Neighbor Value"
    term: "I(q)"
    desc: "The intensity/color value of the neighbor pixel $q$."
  math-term-step3-kr:
    title: "Range Kernel"
    term: "k_r(\\|I(q) - I(p)\\|)"
    desc: "Evaluates the intensity/color similarity between the neighbor value $I(q)$ and center value $I(p)$ using a Gaussian curve. Drops to zero if values are very different."
  math-term-step3-ip:
    title: "Center Value"
    term: "I(p)"
    desc: "The intensity/color value of the center target pixel $p$."
  math-term-step3-ks:
    title: "Space Kernel"
    term: "k_s(\\|q - p\\|)"
    desc: "Evaluates the geometric proximity between the neighbor pixel $q$ and the center pixel $p$ using a Gaussian curve. Decreases as spatial distance increases."
  math-term-step3-q:
    title: "Neighbor Pixel"
    term: "q"
    desc: "A spatial coordinate of a neighboring pixel inside the filter window."
  math-term-step3-p:
    title: "Target Pixel"
    term: "p"
    desc: "The spatial coordinate of the center pixel currently being processed."
steps:
  - title: "1. Spatial Kernel"
    tab: "Blur"
    caption: "Plain blur averages everything nearby, so the sharp edge smears. Now try Bilateral filter."
    intuitive_title: "1. The Paint Roller Problem"
    description: >
      A standard Gaussian blur averages neighboring pixels based entirely on their spatial distance from the center pixel $p$. The closer a neighbor $q$ is, the higher its spatial weight:

      $$ \htmlClass{math-term-step1-ks math-color-1}{k_s(\|q - p\|)} = \exp\left(-\frac{\|\htmlClass{math-term-step1-q math-color-2}{q} - \htmlClass{math-term-step1-p math-color-3}{p}\|^2}{2\htmlClass{math-term-step1-sigmas math-color-4}{\sigma_s}^2}\right) $$

      Since color values are ignored, this blur completely destroys sharp edges.
    intuitive_description: >
      Imagine trying to paint a wall with a massive paint roller. Standard blur acts just like that roller: it mixes every nearby pixel together indiscriminately to wipe out grainy sensor noise.

      The problem? The roller does not know where the wall ends and the window frame begins. As a result, sharp silhouettes, text, and edges get completely smeared into a muddy haze.
    instruction: "Move your pointer or finger over the noisy landscape. Observe the circular shape of the spatial kernel weight in the kernel image."
    intuitive_instruction: "Move your pointer or finger across a mountain ridge in the noisy input image. Look at the kernel image: the blur circle is a simple round spot that treats every neighbor equally, blindly crossing the border."
    takeaway: "Standard spatial filtering is **intensity-blind**. It treats all pixels in the neighborhood equally, regardless of whether they cross boundaries/edges."
    intuitive_takeaway: "Blurring pixels by spatial distance alone is **color-blind**. It removes noise, but at the costly expense of destroying all crisp outlines."

  - title: "2. Range Kernel"
    tab: "Likeness"
    caption: "The colour weight only counts pixels that look like the probed one, however far away they are."
    intuitive_title: "2. The Smart Bouncer"
    description: >
      To preserve edges, we must also weight pixels by their photometric/intensity similarity. If a neighbor $q$ has a color value $I(q)$ very different from the center pixel $I(p)$, its range weight drops to zero:

      $$ \htmlClass{math-term-step2-kr math-color-1}{k_r(\|I(q) - I(p)\|)} = \exp\left(-\frac{\|\htmlClass{math-term-step2-iq math-color-2}{I(q)} - \htmlClass{math-term-step2-ip math-color-3}{I(p)}\|^2}{2\htmlClass{math-term-step2-sigmar math-color-4}{\sigma_r}^2}\right) $$

      This ensures pixels on the opposite side of a sharp boundary are ignored.
    intuitive_description: >
      To protect our outlines, we need a bouncer at the door. Instead of blindly blending with every nearby pixel, the algorithm asks: *'Do you actually look like me?'*

      If a neighbor has a radically different brightness or color (like the dark side of a sharp shadow), the bouncer rejects it. Its influence drops to zero, stopping the blur dead in its tracks at the border.
    instruction: "Move your pointer or finger across a mountain ridge. Notice how the range kernel weight dynamically splits, excluding pixels on the opposite color side."
    intuitive_instruction: "Move your pointer or finger directly over a mountain ridge. Look at the kernel image: every pixel that looks like the one under your pointer lights up, however far away, and the other side of the edge stays dark. The filter refuses to invite pixels from the other side of the fence."
    takeaway: "The range kernel is **spatially blind**. It only cares about color similarity. Combined with the spatial kernel, it allows local edge preservation."
    intuitive_takeaway: "This check is **distance-blind** and focuses solely on color agreement. By ignoring neighbors that look too different, it respects natural object boundaries."

  - title: "3. Bilateral Filtering"
    tab: "Both"
    caption: "The bilateral filter averages pixels that are both close and alike: noise goes, the edge stays."
    intuitive_title: "3. Edge-Preserving Magic"
    description: >
      The Bilateral Filter combines both spatial and range weights. The filtered output at pixel $p$ is the normalized product of both kernels:
      $$ \htmlClass{math-term-step3-out math-color-1}{I'(p)} = \frac{1}{\htmlClass{math-term-step3-wp math-color-2}{W_p}} \sum_{q \in \Omega} \htmlClass{math-term-step3-iq math-color-3}{I(q)} \htmlClass{math-term-step3-kr math-color-4}{k_r(\|I(q) - I(p)\|)} \htmlClass{math-term-step3-ks math-color-6}{k_s(\|q - p\|)} $$
      where the normalization term is:
      $$ \htmlClass{math-term-step3-wp math-color-2}{W_p} = \sum_{q \in \Omega} \htmlClass{math-term-step3-kr math-color-4}{k_r(\|I(q) - I(p)\|)} \htmlClass{math-term-step3-ks math-color-6}{k_s(\|q - p\|)} $$
    intuitive_description: |
      The Bilateral Filter combines both rules into a single elegant solution:

      1. *'Are you close to me in distance?'* (Spatial reach)
      2. *'Do you share a similar color to me?'* (Color tolerance)

      Pixels only blend if they pass **both** tests. Flat areas (like cheeks or skies) become silky smooth, while sharp boundaries (like eyelashes or building edges) stay razor-sharp.
    instruction: "Adjust the sliders to control spatial reach ($\\sigma_s$) and edge sensitivity ($\\sigma_r$). Watch the noisy image become smooth while the ridge lines stay razor-sharp."
    intuitive_instruction: "Look at the 'Filtered output' image and the graph. Adjust the **Spatial size** and **Colour tolerance** sliders. Notice how the rough red line on the graph flattens out while the sharp jumps at the edges stay intact!"
    takeaway: "By decoupling spatial proximity and color similarity, the bilateral filter achieves edge-preserving smoothing, making it ideal for denoising medical scans or skin tones."
    intuitive_takeaway: "By filtering texture while respecting edges, this technique revolutionized computational photography, medical imaging (MRI/CT scans), and real-time video games."
---

<p id="stage-caption" aria-live="polite"></p>
<div class="stage-actions compare" role="group" aria-label="Compare filters">
  <button type="button" class="btn" id="btn-blur" onclick="setStep(1)">Plain blur</button>
  <button type="button" class="btn" id="btn-bilateral" onclick="setStep(3)">Bilateral filter</button>
</div>
<div class="canvas-wrap wide">
<div class="bilateral-canvases-grid">
    <div id="col-canvas-input" class="bilateral-col">
      <div class="canvas-label">Noisy input</div>
      <div class="canvas-container" style="position: relative;">
        <canvas id="canvas-input" tabindex="0" aria-label="Noisy input. Move the probe with the arrow keys." width="150" height="125"></canvas>
        <svg id="svg-overlay-input" viewBox="0 0 150 125" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2;">
          <!-- Horizontal probe guide line -->
          <line id="guide-line-input" x1="0" y1="62.5" x2="150" y2="62.5" stroke="var(--cell-6)" stroke-width="0.75" />
          <!-- Spatial sigma reach circle -->
          <circle id="sigma-circle-input" cx="75" cy="62.5" r="12" fill="none" stroke="currentColor" stroke-width="0.8" stroke-dasharray="2,2" />
          <!-- Probe target point -->
          <circle id="probe-dot-input" cx="75" cy="62.5" r="3.2" fill="#ffffff" stroke="currentColor" stroke-width="1.2" />
        </svg>
      </div>
    </div>
    <div id="col-canvas-output" class="bilateral-col">
      <div class="canvas-label">Filtered output</div>
      <div class="canvas-container" style="position: relative;">
        <canvas id="canvas-output" role="img" aria-label="Filtered image" width="150" height="125"></canvas>
        <svg id="svg-overlay-output" viewBox="0 0 150 125" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2;">
          <!-- Horizontal probe guide line -->
          <line id="guide-line-output" x1="0" y1="62.5" x2="150" y2="62.5" stroke="currentColor" stroke-width="0.75" />
          <!-- Probe target point -->
          <circle id="probe-dot-output" cx="75" cy="62.5" r="3.2" fill="#ffffff" stroke="currentColor" stroke-width="1.2" />
        </svg>
      </div>
    </div>
    <div id="col-canvas-kernel" class="bilateral-col">
      <div class="canvas-label" id="kernel-type-label">Space Kernel ($k_s$)</div>
      <div class="canvas-container" style="position: relative;">
        <canvas id="canvas-kernel" role="img" aria-label="Filter weights around the probe" width="150" height="125"></canvas>
        <svg id="svg-overlay-kernel" viewBox="0 0 150 125" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; pointer-events: none; z-index: 2;">
          <!-- Probe target point -->
          <circle id="probe-dot-kernel" cx="75" cy="62.5" r="3.2" fill="#ffffff" stroke="currentColor" stroke-width="1.2" />
        </svg>
      </div>
    </div>
    <div class="bilateral-profile">
      <div class="profile-head">
        <span>Brightness along the line</span>
        <span class="profile-legend"><i style="background:var(--cell-6)"></i>Input<i style="background:var(--cell-1)"></i>Filtered</span>
      </div>
      <canvas id="canvas-profile" role="img" aria-label="Intensity profile along the probe row"></canvas>
    </div>
</div>
</div>
<div class="control-bar">
  <div class="field" id="group-slider-s"><label for="slider-sigma-s">Spatial size ($\sigma_s$)</label><input type="range" id="slider-sigma-s" min="2" max="15" value="6"><span class="val" id="val-sigma-s">6</span></div>
  <div class="field" id="group-slider-r"><label for="slider-sigma-r">Colour tolerance ($\sigma_r$)</label><input type="range" id="slider-sigma-r" min="10" max="100" value="30"><span class="val" id="val-sigma-r">30</span></div>
  <div class="field">
    <select id="preset-select" aria-label="Image" onchange="onPresetChange(this.value)">
      <option value="landscape">Sunset Landscape</option>
      <option value="edge">Synthetic Step-Edge</option>
      <option value="face">3D-Shaded Sphere</option>
      <option value="circles">Mathematical Ripple Grid</option>
      <option value="custom" disabled id="custom-option-label" style="display: none;">Uploaded Custom Image</option>
    </select>
    <label class="btn btn-secondary file-btn">Your image
      <input type="file" id="image-upload" accept="image/*" aria-label="Choose image file" onchange="handleImageUpload(event)">
    </label>
    <button type="button" class="btn btn-secondary" onclick="resetAll()">Reset</button>
  </div>
</div>

// Bilateral Filter Sandbox JS Logic - Live Edge Preserving Visualizer
let activeFilterStep = 1;
let sigmaS = 6;
let sigmaR = 30;
let hasNoise = true;
let currentPreset = 'landscape'; // 'landscape', 'edge', 'face', 'circles'

const width = 150;
const height = 125;

// Canvas elements
const canvasInput = document.getElementById('canvas-input');
const canvasKernel = document.getElementById('canvas-kernel');
const canvasOutput = document.getElementById('canvas-output');
const canvasProfile = document.getElementById('canvas-profile');

const ctxInput = canvasInput.getContext('2d');
const ctxKernel = canvasKernel.getContext('2d');
const ctxOutput = canvasOutput.getContext('2d');
const ctxProfile = canvasProfile.getContext('2d');

// Image data storage (using clean & noisy backing buffers, now RGBA)
let cleanPixels = new Uint8ClampedArray(width * height * 4);
let noisyPixels = new Uint8ClampedArray(width * height * 4);
let filteredPixels = new Uint8ClampedArray(width * height * 4);

// Mouse probe position
let mouseX = width / 2;
let mouseY = height * 0.32;
let isHovering = false;

// Generate images based on active preset (now in full color RGB)
function generatePresetImage() {
  if (currentPreset === 'landscape') {
    // A sunset landscape: flat colour areas separated by sharp edges
    const ridges = [ // [base, height, frequency, phase, colour], as fractions of the canvas
      [0.60, 0.19, 8.5, 0.4, [120, 80, 170]],
      [0.72, 0.13, 12.5, 2.2, [52, 70, 150]],
      [0.86, 0.11, 7.0, 4.0, [14, 26, 62]]
    ];
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const u = x / width, v = y / height;
        let rgb = [28 + 227 * v, 42 + 108 * v, 92 - 2 * v];
        if (Math.hypot(x - 0.68 * width, y - 0.30 * height) < 0.15 * height) rgb = [255, 224, 130];
        for (const [base, amp, f, phase, colour] of ridges) {
          if (v > base - amp * Math.abs(Math.sin(u * f + phase))) rgb = colour;
        }
        for (let c = 0; c < 3; c++) {
          cleanPixels[idx + c] = rgb[c];
          const noise = (Math.random() + Math.random() + Math.random() - 1.5) * 45;
          noisyPixels[idx + c] = Math.max(0, Math.min(255, rgb[c] + noise));
        }
        cleanPixels[idx + 3] = 255;
        noisyPixels[idx + 3] = 255;
      }
    }
  } else if (currentPreset === 'edge') {
    // 1. Synthetic Step-Edge: Orange/Coral on left, Teal/Cyan on right
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        const boundaryX = width / 2 + Math.sin(y / 15) * 12; // Wavy boundary
        
        let r = 224, g = 242, b = 254; // Light sky blue
        if (x >= boundaryX) {
          r = 30; g = 27; b = 75; // Dark indigo
        }
        
        cleanPixels[idx]     = r;
        cleanPixels[idx + 1] = g;
        cleanPixels[idx + 2] = b;
        cleanPixels[idx + 3] = 255;
        
        const noiseR = (Math.random() + Math.random() + Math.random() - 1.5) * 22;
        const noiseG = (Math.random() + Math.random() + Math.random() - 1.5) * 22;
        const noiseB = (Math.random() + Math.random() + Math.random() - 1.5) * 22;
        
        noisyPixels[idx]     = Math.max(0, Math.min(255, r + noiseR));
        noisyPixels[idx + 1] = Math.max(0, Math.min(255, g + noiseG));
        noisyPixels[idx + 2] = Math.max(0, Math.min(255, b + noiseB));
        noisyPixels[idx + 3] = 255;
      }
    }
  } else if (currentPreset === 'face') {
    // 2. 3D-Shaded Geometric Sphere (Lambertian Shading, violet sphere, dark slate background)
    const cx = width / 2;
    const cy = height / 2;
    const rSphere = Math.min(width, height) * 0.38;
    const Lx = 0.577, Ly = -0.577, Lz = 0.577; // Light direction
    
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        
        let r = 23, g = 28, b = 41; // Slate background
        
        const dx = x - cx;
        const dy = y - cy;
        const dist2 = dx*dx + dy*dy;
        
        if (dist2 < rSphere * rSphere) {
          const z = Math.sqrt(rSphere*rSphere - dist2);
          const nx = dx / rSphere;
          const ny = dy / rSphere;
          const nz = z / rSphere;
          const dot = nx*Lx + ny*Ly + nz*Lz;
          const diffuse = Math.max(0, dot);
          
          const factor = 0.15 + 0.85 * diffuse;
          r = Math.floor(124 * factor); // Violet sphere
          g = Math.floor(58 * factor);
          b = Math.floor(237 * factor);
        }
        
        cleanPixels[idx]     = r;
        cleanPixels[idx + 1] = g;
        cleanPixels[idx + 2] = b;
        cleanPixels[idx + 3] = 255;
        
        const noiseR = (Math.random() + Math.random() + Math.random() - 1.5) * 24;
        const noiseG = (Math.random() + Math.random() + Math.random() - 1.5) * 24;
        const noiseB = (Math.random() + Math.random() + Math.random() - 1.5) * 24;
        
        noisyPixels[idx]     = Math.max(0, Math.min(255, r + noiseR));
        noisyPixels[idx + 1] = Math.max(0, Math.min(255, g + noiseG));
        noisyPixels[idx + 2] = Math.max(0, Math.min(255, b + noiseB));
        noisyPixels[idx + 3] = 255;
      }
    }
  } else if (currentPreset === 'circles') {
    // 3. Mathematical Sinusoidal Ripple Grid (Color spectrum ripples)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const idx = (y * width + x) * 4;
        
        const dist = Math.sqrt((x - width/2)*(x - width/2) + (y - height/2)*(y - height/2));
        const angle = dist / 5.5;
        
        const r = 127 + Math.floor(95 * Math.sin(angle));
        const g = 127 + Math.floor(95 * Math.sin(angle + 2*Math.PI/3));
        const b = 127 + Math.floor(95 * Math.sin(angle + 4*Math.PI/3));
        
        cleanPixels[idx]     = r;
        cleanPixels[idx + 1] = g;
        cleanPixels[idx + 2] = b;
        cleanPixels[idx + 3] = 255;
        
        const noiseR = (Math.random() + Math.random() + Math.random() - 1.5) * 24;
        const noiseG = (Math.random() + Math.random() + Math.random() - 1.5) * 24;
        const noiseB = (Math.random() + Math.random() + Math.random() - 1.5) * 24;
        
        noisyPixels[idx]     = Math.max(0, Math.min(255, r + noiseR));
        noisyPixels[idx + 1] = Math.max(0, Math.min(255, g + noiseG));
        noisyPixels[idx + 2] = Math.max(0, Math.min(255, b + noiseB));
        noisyPixels[idx + 3] = 255;
      }
    }
  }
  
  // Re-run filter and draw instantly
  applyBilateralFilter();
}

// Compute the entire filter result instantly using pre-computed math lookup tables (Color Bilateral)
// A stride above 1 samples only every stride-th neighbor: a cheap preview while dragging
function applyBilateralFilter(stride = 1) {
  const source = hasNoise ? noisyPixels : cleanPixels;
  
  // 1. Pre-compute spatial Gaussian weight table (radius limited to 3*sigmaS)
  const spatialRadius = Math.ceil(sigmaS * 3);
  const spatialWeights = [];
  const sCoeff = 2 * sigmaS * sigmaS;
  const first = -Math.floor(spatialRadius / stride) * stride; // keeps the center sampled
  for (let dy = first; dy <= spatialRadius; dy += stride) {
    for (let dx = first; dx <= spatialRadius; dx += stride) {
      const d2 = dx * dx + dy * dy;
      if (d2 <= spatialRadius * spatialRadius) {
        spatialWeights.push({
          dx: dx,
          dy: dy,
          w_s: Math.exp(-d2 / sCoeff)
        });
      }
    }
  }
  const sLen = spatialWeights.length;

  // 2. Pre-compute range weight table (difference between 0 and 255)
  const rangeWeights = new Float32Array(256);
  const rCoeff = 2 * sigmaR * sigmaR;
  for (let i = 0; i < 256; i++) {
    rangeWeights[i] = Math.exp(-(i * i) / rCoeff);
  }

  // 3. Main fast color filtering loop
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const centerR = source[idx];
      const centerG = source[idx + 1];
      const centerB = source[idx + 2];
      
      let sumR = 0, sumG = 0, sumB = 0;
      let sumW = 0;
      
      for (let i = 0; i < sLen; i++) {
        const item = spatialWeights[i];
        const nx = x + item.dx;
        const ny = y + item.dy;
        
        if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
          const nidx = (ny * width + nx) * 4;
          const neighborR = source[nidx];
          const neighborG = source[nidx + 1];
          const neighborB = source[nidx + 2];
          
          let w = 1.0;
          if (activeFilterStep === 1) {
            w = item.w_s;
          } else {
            // Normalized Euclidean distance in RGB color space
            const dR = neighborR - centerR;
            const dG = neighborG - centerG;
            const dB = neighborB - centerB;
            const dI = Math.round(Math.sqrt((dR*dR + dG*dG + dB*dB) / 3));
            
            if (activeFilterStep === 2) {
              w = rangeWeights[dI];
            } else {
              w = item.w_s * rangeWeights[dI];
            }
          }
          
          sumR += neighborR * w;
          sumG += neighborG * w;
          sumB += neighborB * w;
          sumW += w;
        }
      }
      
      if (sumW > 0) {
        filteredPixels[idx]     = sumR / sumW;
        filteredPixels[idx + 1] = sumG / sumW;
        filteredPixels[idx + 2] = sumB / sumW;
      } else {
        filteredPixels[idx]     = centerR;
        filteredPixels[idx + 1] = centerG;
        filteredPixels[idx + 2] = centerB;
      }
      filteredPixels[idx + 3] = 255;
    }
  }
  
  // Redraw canvases
  drawInputCanvas();
  updateKernelCanvas();
  drawIntensityProfile();
  updateSVGOverlay();
}

let previewFrame = 0;
let exactTimer = 0;

// While dragging: at most one preview per frame
function previewFilter() {
  clearTimeout(exactTimer);
  cancelAnimationFrame(previewFrame);
  previewFrame = requestAnimationFrame(() => applyBilateralFilter(Math.ceil(sigmaS / 3)));
}

// Once the slider is released and rests: the exact filter
function settleFilter() {
  clearTimeout(exactTimer);
  exactTimer = setTimeout(() => applyBilateralFilter(), 300);
}

// Draw the source (noisy/clean) and filtered result images
function drawInputCanvas() {
  // 1. Draw source (noisy or clean input) on Left Canvas (Input)
  const source = hasNoise ? noisyPixels : cleanPixels;
  const imgDataSrc = ctxInput.createImageData(width, height);
  imgDataSrc.data.set(source);
  ctxInput.putImageData(imgDataSrc, 0, 0);

  // 2. Draw filtered pixels on Right Canvas (Output)
  const imgDataOut = ctxOutput.createImageData(width, height);
  imgDataOut.data.set(filteredPixels);
  ctxOutput.putImageData(imgDataOut, 0, 0);
}

// Draw the spatial/similarity filter kernel weight on the right canvas
function updateKernelCanvas() {
  const imgData = ctxKernel.createImageData(width, height);
  const data = imgData.data;
  
  // Fill background
  const bgR = 15, bgG = 17, bgB = 23; // Dark theme card default background
  for (let i = 0; i < width * height; i++) {
    const idx = i * 4;
    data[idx]     = bgR;
    data[idx + 1] = bgG;
    data[idx + 2] = bgB;
    data[idx + 3] = 255;
  }
  
  // Always render weights for (mouseX, mouseY)
  const source = hasNoise ? noisyPixels : cleanPixels;
  const centerIdx = (Math.floor(mouseY) * width + Math.floor(mouseX)) * 4;
  const centerR = source[centerIdx];
  const centerG = source[centerIdx + 1];
  const centerB = source[centerIdx + 2];
  
  let rCoeff = 124, gCoeff = 58, bCoeff = 237;
  if (activeFilterStep === 1) {
    rCoeff = 124; gCoeff = 58; bCoeff = 237; // Violet
  } else if (activeFilterStep === 2) {
    rCoeff = 5; gCoeff = 150; bCoeff = 105; // Green
  } else {
    rCoeff = 219; gCoeff = 39; bCoeff = 119; // Magenta
  }
  
  // Evaluate spatial radius
  const radius = (activeFilterStep === 2) ? Math.max(width, height) : Math.ceil(sigmaS * 3);
  const startX = Math.max(0, Math.floor(mouseX - radius));
  const endX = Math.min(width - 1, Math.floor(mouseX + radius));
  const startY = Math.max(0, Math.floor(mouseY - radius));
  const endY = Math.min(height - 1, Math.floor(mouseY + radius));
  
  const rCoeffSq = 2 * sigmaR * sigmaR;
  
  for (let ny = startY; ny <= endY; ny++) {
    for (let nx = startX; nx <= endX; nx++) {
      const dx = nx - mouseX;
      const dy = ny - mouseY;
      const d2 = dx*dx + dy*dy;
      
      let w = 0;
      if (activeFilterStep === 1) {
        w = Math.exp(-d2 / (2 * sigmaS * sigmaS));
      } else {
        const nidx = (ny * width + nx) * 4;
        const neighborR = source[nidx];
        const neighborG = source[nidx + 1];
        const neighborB = source[nidx + 2];
        const dR = neighborR - centerR;
        const dG = neighborG - centerG;
        const dB = neighborB - centerB;
        const dI = Math.sqrt((dR*dR + dG*dG + dB*dB) / 3);
        const w_r = Math.exp(-(dI*dI) / rCoeffSq);
        
        if (activeFilterStep === 2) {
          w = w_r;
        } else {
          const w_s = Math.exp(-d2 / (2 * sigmaS * sigmaS));
          w = w_s * w_r;
        }
      }
      
      if (w > 0.005) {
        const idx = (ny * width + nx) * 4;
        data[idx]     = Math.floor(bgR * (1 - w) + rCoeff * w);
        data[idx + 1] = Math.floor(bgG * (1 - w) + gCoeff * w);
        data[idx + 2] = Math.floor(bgB * (1 - w) + bCoeff * w);
      }
    }
  }
  
  ctxKernel.putImageData(imgData, 0, 0);
}

// Update high-resolution SVG overlay vector target indicators
function updateSVGOverlay() {
  const svgInput = document.getElementById('svg-overlay-input');
  const svgKernel = document.getElementById('svg-overlay-kernel');
  const svgOutput = document.getElementById('svg-overlay-output');
  
  const guideLineInput = document.getElementById('guide-line-input');
  const guideLineOutput = document.getElementById('guide-line-output');
  const sigmaCircle = document.getElementById('sigma-circle-input');
  const probeDotInput = document.getElementById('probe-dot-input');
  const probeDotKernel = document.getElementById('probe-dot-kernel');
  const probeDotOutput = document.getElementById('probe-dot-output');
  
  if (!svgInput || !svgKernel) return;
  
  // Theme color dynamically matching active step
  let themeVar = 'rgb(30, 144, 255)';
  if (activeFilterStep === 1) themeVar = 'rgb(30, 144, 255)';
  else if (activeFilterStep === 2) themeVar = 'rgb(5, 150, 105)';
  else themeVar = 'rgb(219, 39, 119)';
  
  svgInput.style.color = themeVar;
  svgKernel.style.color = themeVar;
  if (svgOutput) svgOutput.style.color = themeVar;
  
  // Update targets position
  if (probeDotInput) {
    probeDotInput.setAttribute('cx', mouseX);
    probeDotInput.setAttribute('cy', mouseY);
    probeDotInput.setAttribute('stroke-width', '1.2');
    probeDotInput.removeAttribute('stroke-dasharray');
  }
  if (probeDotKernel) {
    probeDotKernel.setAttribute('cx', mouseX);
    probeDotKernel.setAttribute('cy', mouseY);
    probeDotKernel.setAttribute('stroke-width', '1.2');
    probeDotKernel.removeAttribute('stroke-dasharray');
  }
  if (probeDotOutput) {
    probeDotOutput.setAttribute('cx', mouseX);
    probeDotOutput.setAttribute('cy', mouseY);
    probeDotOutput.setAttribute('stroke-width', '1.2');
    probeDotOutput.removeAttribute('stroke-dasharray');
  }
  
  // Update horizontal guide lines position
  if (guideLineInput) {
    guideLineInput.setAttribute('y1', mouseY);
    guideLineInput.setAttribute('y2', mouseY);
    guideLineInput.setAttribute('stroke-dasharray', isHovering ? 'none' : '3,3');
    guideLineInput.setAttribute('stroke', isHovering ? 'rgba(239, 68, 68, 0.65)' : 'rgba(239, 68, 68, 0.35)');
  }
  if (guideLineOutput) {
    const primaryColor = getComputedStyle(canvasProfile).getPropertyValue('--primary').trim() || '#0041aa';
    let primaryStroke = primaryColor;
    if (primaryColor.startsWith('rgb')) {
      primaryStroke = primaryColor.replace('rgb', 'rgba').replace(')', isHovering ? ', 0.65)' : ', 0.35)');
    }
    guideLineOutput.setAttribute('y1', mouseY);
    guideLineOutput.setAttribute('y2', mouseY);
    guideLineOutput.setAttribute('stroke-dasharray', isHovering ? 'none' : '3,3');
    guideLineOutput.setAttribute('stroke', primaryStroke);
  }
  
  // Update spatial sigma reach circle radius
  if (sigmaCircle) {
    if (activeFilterStep === 1 || activeFilterStep === 3) {
      sigmaCircle.style.display = 'block';
      sigmaCircle.setAttribute('cx', mouseX);
      sigmaCircle.setAttribute('cy', mouseY);
      sigmaCircle.setAttribute('r', sigmaS * 2);
    } else {
      sigmaCircle.style.display = 'none';
    }
  }
}

// Draw 1D horizontal profile slices comparing noisy vs filtered row intensities
function drawIntensityProfile() {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvasProfile.getBoundingClientRect();
  canvasProfile.width = rect.width * dpr;
  canvasProfile.height = rect.height * dpr;
  
  ctxProfile.scale(dpr, dpr);
  ctxProfile.clearRect(0, 0, rect.width, rect.height);
  
  const hRow = Math.floor(mouseY);
  const source = hasNoise ? noisyPixels : cleanPixels;
  
  // Draw helper grid lines
  ctxProfile.strokeStyle = 'rgba(200, 200, 200, 0.15)';
  ctxProfile.lineWidth = 1;
  for (let i = 1; i <= 3; i++) {
    const yGrid = rect.height * (i / 4);
    ctxProfile.beginPath();
    ctxProfile.moveTo(0, yGrid);
    ctxProfile.lineTo(rect.width, yGrid);
    ctxProfile.stroke();
  }

  // Draw light/dark labels
  ctxProfile.font = '500 10px Inter, sans-serif';
  ctxProfile.fillStyle = getComputedStyle(canvasProfile).getPropertyValue('--text-muted');
  ctxProfile.fillText('Light', 4, 9);
  ctxProfile.fillText('Dark', 4, rect.height - 2);
  
  // Calculate horizontal scale mapping image width (150) to canvas width
  const scaleX = rect.width / (width - 1);
  const scaleY = (rect.height - 26) / 255; // Margins top/bottom
  
  // Helper to map pixel value to canvas y-coordinate
  const getY = (val) => rect.height - 13 - (val * scaleY);
  
  // 1. Draw Noisy Input slice profile (Solid Red matching legend and input guide line)
  ctxProfile.strokeStyle = getComputedStyle(canvasProfile).getPropertyValue('--cell-6').trim();
  ctxProfile.lineWidth = 1.2;
  ctxProfile.beginPath();
  for (let x = 0; x < width; x++) {
    const idx = (hRow * width + x) * 4;
    const r = source[idx];
    const g = source[idx + 1];
    const b = source[idx + 2];
    const val = 0.299 * r + 0.587 * g + 0.114 * b; // luminance
    const cx = x * scaleX;
    const cy = getY(val);
    if (x === 0) ctxProfile.moveTo(cx, cy);
    else ctxProfile.lineTo(cx, cy);
  }
  ctxProfile.stroke();
  
  // 2. Draw Filtered slice profile (Theme-aware to ensure high contrast)
  const activeColor = getComputedStyle(canvasProfile).getPropertyValue('--cell-1').trim();
  
  ctxProfile.strokeStyle = activeColor;
  ctxProfile.lineWidth = 2.5;
  ctxProfile.beginPath();
  for (let x = 0; x < width; x++) {
    const idx = (hRow * width + x) * 4;
    const r = filteredPixels[idx];
    const g = filteredPixels[idx + 1];
    const b = filteredPixels[idx + 2];
    const val = 0.299 * r + 0.587 * g + 0.114 * b; // luminance
    const cx = x * scaleX;
    const cy = getY(val);
    if (x === 0) ctxProfile.moveTo(cx, cy);
    else ctxProfile.lineTo(cx, cy);
  }
  ctxProfile.stroke();
  
  // 3. Draw vertical hover line indicator (matching active step's theme color)
  if (isHovering) {
    const hx = mouseX * scaleX;
    let themeVar = 'rgb(30, 144, 255)';
    if (activeFilterStep === 1) themeVar = 'rgb(30, 144, 255)';
    else if (activeFilterStep === 2) themeVar = 'rgb(5, 150, 105)';
    else themeVar = 'rgb(219, 39, 119)';
    
    ctxProfile.strokeStyle = themeVar;
    ctxProfile.setLineDash([2, 2]);
    ctxProfile.lineWidth = 1.2;
    ctxProfile.beginPath();
    ctxProfile.moveTo(hx, 0);
    ctxProfile.lineTo(hx, rect.height);
    ctxProfile.stroke();
    ctxProfile.setLineDash([]);
  }
}

// Operation triggers

function resetAll() {
  mouseX = width / 2;
  mouseY = height * 0.32;
  
  // Reset slider state parameters
  sigmaS = 6;
  sigmaR = 30;
  
  // Update DOM slider elements
  const sliderS = document.getElementById('slider-sigma-s');
  const sliderR = document.getElementById('slider-sigma-r');
  const valS = document.getElementById('val-sigma-s');
  const valR = document.getElementById('val-sigma-r');
  const presetSelect = document.getElementById('preset-select');
  
  if (sliderS) sliderS.value = 6;
  if (sliderR) sliderR.value = 30;
  if (valS) valS.innerText = 6;
  if (valR) valR.innerText = 30;
  
  if (presetSelect) {
    presetSelect.value = 'landscape';
    currentPreset = 'landscape';
    generatePresetImage();
  } else {
    applyBilateralFilter();
  }
}

function loadImageToCanvas(src, isCustom) {
  const img = new Image();
  img.onload = function() {
    // Calculate letterboxed drawing parameters to fit image inside width (150) and height (125)
    const canvasAspect = width / height;
    const imgAspect = img.width / img.height;
    let drawW = width;
    let drawH = height;
    let drawX = 0;
    let drawY = 0;
    
    if (imgAspect > canvasAspect) {
      drawW = width;
      drawH = width / imgAspect;
      drawY = (height - drawH) / 2;
    } else {
      drawH = height;
      drawW = height * imgAspect;
      drawX = (width - drawW) / 2;
    }
    
    // Create offscreen canvas to scale and render the image
    const offscreen = document.createElement('canvas');
    offscreen.width = width;
    offscreen.height = height;
    const oCtx = offscreen.getContext('2d');
    
    // Fill background with solid white
    oCtx.fillStyle = '#ffffff';
    oCtx.fillRect(0, 0, width, height);
    
    // Draw image centered and scaled
    oCtx.drawImage(img, drawX, drawY, drawW, drawH);
    
    // Read back pixels in color!
    const imgData = oCtx.getImageData(0, 0, width, height);
    const data = imgData.data;
    
    for (let i = 0; i < width * height; i++) {
      const idx = i * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      
      cleanPixels[idx]     = r;
      cleanPixels[idx + 1] = g;
      cleanPixels[idx + 2] = b;
      cleanPixels[idx + 3] = 255;
      
      const noiseR = (Math.random() + Math.random() + Math.random() - 1.5) * 22;
      const noiseG = (Math.random() + Math.random() + Math.random() - 1.5) * 22;
      const noiseB = (Math.random() + Math.random() + Math.random() - 1.5) * 22;
      
      noisyPixels[idx]     = Math.max(0, Math.min(255, r + noiseR));
      noisyPixels[idx + 1] = Math.max(0, Math.min(255, g + noiseG));
      noisyPixels[idx + 2] = Math.max(0, Math.min(255, b + noiseB));
      noisyPixels[idx + 3] = 255;
    }
    
    if (isCustom) {
      currentPreset = 'custom';
      const presetSelect = document.getElementById('preset-select');
      const customOption = document.getElementById('custom-option-label');
      if (presetSelect && customOption) {
        customOption.style.display = 'block';
        presetSelect.value = 'custom';
      }
    }
    
    // Apply filter and redraw
    applyBilateralFilter();
  };
  img.src = src;
}

function handleImageUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = function(e) {
    loadImageToCanvas(e.target.result, true);
  };
  reader.readAsDataURL(file);
  event.target.value = ''; // so that picking the same file again still fires change
}

function onPresetChange(preset) {
  currentPreset = preset;
  generatePresetImage();
}

function handleMouseMove(e) {
  const targetCanvas = e.currentTarget || canvasInput;
  const rect = targetCanvas.getBoundingClientRect();
  const scaleX = width / rect.width;
  const scaleY = height / rect.height;
  
  mouseX = (e.clientX - rect.left) * scaleX;
  mouseY = (e.clientY - rect.top) * scaleY;
  
  mouseX = Math.max(0, Math.min(width - 1, mouseX));
  mouseY = Math.max(0, Math.min(height - 1, mouseY));
  
  isHovering = true;
  
  drawInputCanvas();
  updateKernelCanvas();
  drawIntensityProfile();
  updateSVGOverlay();
}

function handleTouchMove(e) {
  if (e.touches.length > 0) {
    const touch = e.touches[0];
    const targetCanvas = e.currentTarget || canvasInput;
    const rect = targetCanvas.getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    
    mouseX = (touch.clientX - rect.left) * scaleX;
    mouseY = (touch.clientY - rect.top) * scaleY;
    
    mouseX = Math.max(0, Math.min(width - 1, mouseX));
    mouseY = Math.max(0, Math.min(height - 1, mouseY));
    
    isHovering = true;
    
    drawInputCanvas();
    updateKernelCanvas();
    drawIntensityProfile();
    updateSVGOverlay();
    }
}

function handleMouseLeave() {
  isHovering = false;
  drawInputCanvas();
  updateKernelCanvas();
  drawIntensityProfile();
  updateSVGOverlay();
}

// Hook called by general_visualizer layout when the step changes
function onStepChange(step) {
  activeFilterStep = step;
  
  // Refresh filter state
  applyBilateralFilter();
  
  document.getElementById('btn-blur').setAttribute('aria-pressed', step === 1);
  document.getElementById('btn-bilateral').setAttribute('aria-pressed', step === 3);

  const labels = [
    "Space Kernel ($k_s$)",
    "Range Kernel ($k_r$)",
    "Bilateral Kernel ($k_s \\times k_r$)"
  ];
  
  const labelEl = document.getElementById('kernel-type-label');
  if (labelEl) {
    labelEl.innerText = labels[step - 1];
    if (typeof renderMathInElement !== 'undefined') {
      renderMathInElement(labelEl, {
        delimiters: [{left: "$", right: "$", display: false}],
        trust: true
      });
    }
  }

  // Enable/Disable slider sections based on step
  const sliderGroupS = document.getElementById('group-slider-s');
  const sliderGroupR = document.getElementById('group-slider-r');
  
  if (sliderGroupS && sliderGroupR) {
    sliderGroupS.style.visibility = step === 2 ? 'hidden' : '';
    sliderGroupR.style.visibility = step === 1 ? 'hidden' : '';
  }

  updateSVGOverlay();
}

// Hook for layout theme changes
function onThemeChange(theme) {
  applyBilateralFilter();
}

// Initialization and event bindings
window.addEventListener('DOMContentLoaded', () => {
  generatePresetImage();
  
  // Attach hover and touch events to all 3 visualizer canvases
  [canvasInput, canvasKernel, canvasOutput].forEach(canv => {
    if (!canv) return;
    canv.addEventListener('mousemove', handleMouseMove);
    canv.addEventListener('mouseleave', handleMouseLeave);
    canv.addEventListener('touchstart', handleTouchMove, { passive: true });
    canv.addEventListener('touchmove', handleTouchMove, { passive: true });
    canv.addEventListener('touchend', handleMouseLeave);
    canv.addEventListener('touchcancel', handleMouseLeave);
  });
  
  // Keyboard probe on the input image
  canvasInput.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 10 : 3;
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
    if (!move) return;
    e.preventDefault();
    mouseX = Math.max(0, Math.min(width - 1, mouseX + move[0]));
    mouseY = Math.max(0, Math.min(height - 1, mouseY + move[1]));
    isHovering = true;
    drawInputCanvas();
    updateKernelCanvas();
    drawIntensityProfile();
    updateSVGOverlay();
  });
  canvasInput.addEventListener('blur', handleMouseLeave);

  // Attach sliders
  const sliderS = document.getElementById('slider-sigma-s');
  const sliderR = document.getElementById('slider-sigma-r');
  const valS = document.getElementById('val-sigma-s');
  const valR = document.getElementById('val-sigma-r');
  
  if (sliderS) {
    sliderS.addEventListener('input', (e) => {
      sigmaS = parseInt(e.target.value);
      valS.innerText = sigmaS;
      previewFilter();
    });
  }
  
  if (sliderR) {
    sliderR.addEventListener('input', (e) => {
      sigmaR = parseInt(e.target.value);
      valR.innerText = sigmaR;
      previewFilter();
    });
  }
  
  [sliderS, sliderR].forEach(slider => {
    if (!slider) return;
    slider.addEventListener('change', settleFilter);
    slider.addEventListener('pointerup', settleFilter);
  });
  
  // Trigger initial step configuration
  onStepChange(1);
  
  // Listen to resize to scale profile canvas
  window.addEventListener('resize', drawIntensityProfile);
});

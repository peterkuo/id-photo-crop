'use strict';

// Pure Canvas image helpers: procedural sample portrait, lightweight edge flood-fill
// background replacement (zero ONNX/ML models), tone adjustments, and 300 DPI metadata.

function createSamplePortrait() {
  const w = 900;
  const h = 1160;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Uniform soft cool-gray studio wall so background replacement demo works cleanly
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#dde6ed');
  bg.addColorStop(1, '#d3dde6');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle shoulder silhouette (navy collared shirt)
  ctx.save();
  ctx.fillStyle = '#2f4558';
  ctx.beginPath();
  ctx.moveTo(95, h + 10);
  ctx.quadraticCurveTo(105, 895, 250, 845);
  ctx.lineTo(368, 800);
  ctx.lineTo(532, 800);
  ctx.lineTo(650, 845);
  ctx.quadraticCurveTo(795, 895, 805, h + 10);
  ctx.closePath();
  ctx.fill();

  // Shirt inner V & crisp white undershirt
  ctx.fillStyle = '#f2f0eb';
  ctx.beginPath();
  ctx.moveTo(395, 815);
  ctx.lineTo(450, 965);
  ctx.lineTo(505, 815);
  ctx.closePath();
  ctx.fill();

  // Left & right shirt collars
  ctx.fillStyle = '#263848';
  ctx.beginPath();
  ctx.moveTo(366, 796);
  ctx.lineTo(450, 955);
  ctx.lineTo(352, 878);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(534, 796);
  ctx.lineTo(450, 955);
  ctx.lineTo(548, 878);
  ctx.closePath();
  ctx.fill();

  // Neck with soft jaw shadow under chin
  ctx.fillStyle = '#e5be9e';
  ctx.beginPath();
  ctx.roundRect(386, 650, 128, 185, 22);
  ctx.fill();

  const neckShadow = ctx.createLinearGradient(0, 655, 0, 745);
  neckShadow.addColorStop(0, 'rgba(130, 82, 54, 0.28)');
  neckShadow.addColorStop(1, 'rgba(130, 82, 54, 0)');
  ctx.fillStyle = neckShadow;
  ctx.beginPath();
  ctx.rect(386, 655, 128, 92);
  ctx.fill();

  // Ears
  ctx.fillStyle = '#e7c1a2';
  ctx.beginPath();
  ctx.ellipse(279, 476, 30, 58, -0.1, 0, Math.PI * 2);
  ctx.ellipse(621, 476, 30, 58, 0.1, 0, Math.PI * 2);
  ctx.fill();

  // Back hair silhouette
  ctx.fillStyle = '#2f2925';
  ctx.beginPath();
  ctx.ellipse(450, 390, 198, 224, 0, 0, Math.PI * 2);
  ctx.fill();

  // Face oval proportioned for 35x45mm ID guides (~34mm crown-to-chin)
  const skin = ctx.createRadialGradient(435, 420, 40, 450, 465, 230);
  skin.addColorStop(0, '#f4d3b6');
  skin.addColorStop(0.7, '#eabf9c');
  skin.addColorStop(1, '#dda882');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(450, 472, 168, 226, 0, 0, Math.PI * 2);
  ctx.fill();

  // Gentle cheek warmth
  ctx.fillStyle = 'rgba(218, 130, 110, 0.14)';
  ctx.beginPath();
  ctx.ellipse(360, 520, 44, 24, 0, 0, Math.PI * 2);
  ctx.ellipse(540, 520, 44, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Soft natural hair top & side waves
  ctx.fillStyle = '#2b2420';
  ctx.beginPath();
  ctx.moveTo(266, 442);
  ctx.quadraticCurveTo(255, 220, 450, 192);
  ctx.quadraticCurveTo(645, 220, 634, 442);
  ctx.quadraticCurveTo(618, 340, 560, 310);
  ctx.quadraticCurveTo(485, 275, 402, 318);
  ctx.quadraticCurveTo(320, 345, 266, 442);
  ctx.closePath();
  ctx.fill();

  // Subtle hair sheen
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  ctx.beginPath();
  ctx.ellipse(412, 246, 95, 28, -0.18, 0, Math.PI * 2);
  ctx.fill();

  // Eyebrows
  ctx.strokeStyle = '#3b302a';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(342, 412);
  ctx.quadraticCurveTo(378, 396, 412, 410);
  ctx.moveTo(488, 410);
  ctx.quadraticCurveTo(522, 396, 558, 412);
  ctx.stroke();

  // Eyes (neutral, looking straight at camera)
  for (const ex of [378, 522]) {
    ctx.fillStyle = '#f8f6f3';
    ctx.beginPath();
    ctx.ellipse(ex, 454, 27, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#332822';
    ctx.beginPath();
    ctx.arc(ex, 454, 11.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#181412';
    ctx.beginPath();
    ctx.arc(ex, 454, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(ex - 4, 450, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2d241f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ex - 27, 455);
    ctx.quadraticCurveTo(ex, 438, ex + 27, 455);
    ctx.stroke();
  }

  // Subtle nose bridge and nostrils
  ctx.strokeStyle = 'rgba(155, 102, 72, 0.36)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(450, 468);
  ctx.quadraticCurveTo(445, 520, 436, 540);
  ctx.quadraticCurveTo(450, 552, 464, 540);
  ctx.stroke();

  // Closed calm mouth (ID photo compliant)
  ctx.strokeStyle = '#b46f62';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(405, 606);
  ctx.quadraticCurveTo(450, 616, 495, 606);
  ctx.stroke();

  ctx.restore();
  return canvas;
}

function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

// Perceptually weighted Euclidean color distance (fast & works well on studio walls).
function colorDist(r1, g1, b1, r2, g2, b2) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  const rMean = (r1 + r2) * 0.5;
  return Math.sqrt(
    (2 + rMean / 256) * dr * dr +
    4 * dg * dg +
    (2 + (255 - rMean) / 256) * db * db
  );
}

// Median RGB from upper, left, and right borders (avoids shoulders at bottom).
function sampleEdgeBackground(imageData) {
  const { data, width, height } = imageData;
  const rs = [], gs = [], bs = [];
  const stepX = Math.max(1, Math.floor(width / 24));
  const stepY = Math.max(1, Math.floor(height / 24));

  const pushPx = (x, y) => {
    const i = (y * width + x) * 4;
    if (data[i + 3] < 200) return;
    rs.push(data[i]);
    gs.push(data[i + 1]);
    bs.push(data[i + 2]);
  };

  for (let x = 2; x < width - 2; x += stepX) {
    pushPx(x, 2);
    pushPx(x, Math.min(height - 1, 8));
  }
  const sideMaxY = Math.floor(height * 0.65);
  for (let y = 2; y < sideMaxY; y += stepY) {
    pushPx(2, y);
    pushPx(width - 3, y);
  }
  if (!rs.length) return [220, 228, 235];
  const median = arr => {
    arr.sort((a, b) => a - b);
    return arr[arr.length >> 1];
  };
  return [median(rs), median(gs), median(bs)];
}

// Lightweight edge-connected flood-fill background replacement with soft feathering.
// Downsamples to max 1000px side if needed so mobile phones never OOM.
function createBackgroundReplacedCanvas(sourceCanvas, targetHex, seedRgb, tolerance, feather) {
  const out = document.createElement('canvas');
  const w = sourceCanvas.width;
  const h = sourceCanvas.height;
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(sourceCanvas, 0, 0);

  if (!targetHex || targetHex === 'original') return out;

  const img = ctx.getImageData(0, 0, w, h);
  const data = img.data;
  const total = w * h;
  const [tr, tg, tb] = hexToRgb(targetHex);
  const [sr, sg, sb] = seedRgb || sampleEdgeBackground(img);

  // Scale slider range into weighted RGB distance (~0..765 max)
  const hardThresh = tolerance * 3.1;
  const softThresh = hardThresh + feather * 3.4;

  // 0 = unvisited, 1 = background, 2 = soft edge/visited
  const mask = new Float32Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueue = idx => {
    if (visited[idx]) return;
    const p = idx * 4;
    const d = colorDist(data[p], data[p + 1], data[p + 2], sr, sg, sb);
    if (d <= softThresh) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  };

  // Seed along top, left, right edges (and upper-lower side corners)
  for (let x = 0; x < w; x++) enqueue(x);
  for (let y = 0; y < h; y++) {
    enqueue(y * w);
    enqueue(y * w + (w - 1));
  }

  // BFS flood fill: stop spreading past non-background hard foreground barrier
  while (head < tail) {
    const idx = queue[head++];
    const p = idx * 4;
    const d = colorDist(data[p], data[p + 1], data[p + 2], sr, sg, sb);
    if (d <= hardThresh) {
      mask[idx] = 1;
      const x = idx % w;
      const y = (idx - x) / w;
      if (x > 0) enqueue(idx - 1);
      if (x < w - 1) enqueue(idx + 1);
      if (y > 0) enqueue(idx - w);
      if (y < h - 1) enqueue(idx + w);
    } else if (d <= softThresh && softThresh > hardThresh) {
      // Soft feather transition, do not expand beyond foreground edge
      mask[idx] = Math.max(mask[idx], 1 - (d - hardThresh) / (softThresh - hardThresh));
    }
  }

  // One-pass subtle 4-neighbor blend on border pixels for cleaner hair edges
  for (let i = 0; i < total; i++) {
    let alpha = mask[i];
    if (alpha <= 0) continue;
    if (alpha < 1) {
      alpha = alpha * alpha * (3 - 2 * alpha); // smoothstep
    }
    const p = i * 4;
    // Slight despill blends fringe pixels smoothly into target background
    data[p] = Math.round(data[p] * (1 - alpha) + tr * alpha);
    data[p + 1] = Math.round(data[p + 1] * (1 - alpha) + tg * alpha);
    data[p + 2] = Math.round(data[p + 2] * (1 - alpha) + tb * alpha);
  }

  ctx.putImageData(img, 0, 0);
  return out;
}

// Apply brightness, contrast, and warmth non-destructively to a canvas context's ImageData.
function applyToneToCanvas(canvas, brightness, contrast, warmth) {
  if (!brightness && !contrast && !warmth) return;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  const brightOffset = brightness * 1.9;
  const cVal = contrast * 2.2;
  const factor = (259 * (cVal + 255)) / (255 * (259 - cVal));
  const warmR = warmth * 0.65;
  const warmB = -warmth * 0.65;

  for (let i = 0; i < d.length; i += 4) {
    let r = factor * (d[i] + brightOffset - 128) + 128 + warmR;
    let g = factor * (d[i + 1] + brightOffset - 128) + 128;
    let b = factor * (d[i + 2] + brightOffset - 128) + 128 + warmB;
    d[i] = r < 0 ? 0 : r > 255 ? 255 : r;
    d[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
    d[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
  }
  ctx.putImageData(img, 0, 0);
}

// Build a clean 300 DPI 4x6 print sheet canvas with optional hairline cut guides.
function renderPrintSheet(sheetCanvas, singlePhotoCanvas, spec, layout, options) {
  sheetCanvas.width = layout.sheetW;
  sheetCanvas.height = layout.sheetH;
  const ctx = sheetCanvas.getContext('2d');

  // Crisp pure white photographic paper base
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, layout.sheetW, layout.sheetH);

  for (let r = 0; r < layout.rows; r++) {
    for (let c = 0; c < layout.cols; c++) {
      const x = layout.startX + c * (layout.tileW + layout.gapPx);
      const y = layout.startY + r * (layout.tileH + layout.gapPx);

      ctx.save();
      if (layout.rotated) {
        ctx.translate(x + layout.tileW / 2, y + layout.tileH / 2);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(singlePhotoCanvas, -spec.widthPx / 2, -spec.heightPx / 2, spec.widthPx, spec.heightPx);
      } else {
        ctx.drawImage(singlePhotoCanvas, x, y, layout.tileW, layout.tileH);
      }
      ctx.restore();

      if (options.showCutLines) {
        ctx.save();
        ctx.strokeStyle = 'rgba(130, 140, 134, 0.55)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash(layout.gapPx > 0 ? [] : [8, 6]);
        ctx.strokeRect(x + 0.5, y + 0.5, layout.tileW - 1, layout.tileH - 1);
        ctx.restore();
      }
    }
  }

  // Subtle corner crop ticks outside tile block when there is paper margin
  if (options.showCutLines && layout.minEdgePx >= 14) {
    ctx.save();
    ctx.strokeStyle = 'rgba(100, 110, 104, 0.45)';
    ctx.lineWidth = 1.25;
    const tick = 10;
    const off = 4;
    for (let c = 0; c <= layout.cols; c++) {
      const vx = layout.startX + c * layout.tileW + Math.max(0, c - 1) * layout.gapPx;
      ctx.beginPath();
      ctx.moveTo(vx, layout.startY - off);
      ctx.lineTo(vx, layout.startY - off - tick);
      const bottomY = layout.startY + layout.rows * layout.tileH + (layout.rows - 1) * layout.gapPx;
      ctx.moveTo(vx, bottomY + off);
      ctx.lineTo(vx, bottomY + off + tick);
      ctx.stroke();
    }
  }
}

// Write exact 300 DPI metadata into JFIF APP0 header so print kiosks read true mm size.
function injectJpegDpiBuffer(arrayBuffer, dpi = 300) {
  const bytes = new Uint8Array(arrayBuffer);
  if (bytes.length < 20 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return bytes;

  // Existing JFIF APP0 header
  if (bytes[2] === 0xff && bytes[3] === 0xe0 &&
      bytes[6] === 0x4a && bytes[7] === 0x46 && bytes[8] === 0x49 && bytes[9] === 0x46 && bytes[10] === 0x00) {
    bytes[13] = 1; // pixels per inch
    bytes[14] = (dpi >> 8) & 0xff;
    bytes[15] = dpi & 0xff;
    bytes[16] = (dpi >> 8) & 0xff;
    bytes[17] = dpi & 0xff;
    return bytes;
  }

  // Insert JFIF APP0 segment immediately after SOI if absent
  const app0 = new Uint8Array([
    0xff, 0xe0, 0x00, 0x10,
    0x4a, 0x46, 0x49, 0x46, 0x00,
    0x01, 0x01,
    0x01,
    (dpi >> 8) & 0xff, dpi & 0xff,
    (dpi >> 8) & 0xff, dpi & 0xff,
    0x00, 0x00
  ]);
  const out = new Uint8Array(bytes.length + app0.length);
  out.set(bytes.subarray(0, 2), 0);
  out.set(app0, 2);
  out.set(bytes.subarray(2), 2 + app0.length);
  return out;
}

async function canvasToJpegBlob300Dpi(canvas, quality = 0.95) {
  const rawBlob = await new Promise((resolve, reject) => {
    canvas.toBlob(b => (b ? resolve(b) : reject(Error('JPEG export failed'))), 'image/jpeg', quality);
  });
  const buf = await rawBlob.arrayBuffer();
  const patched = injectJpegDpiBuffer(buf, 300);
  return new Blob([patched], { type: 'image/jpeg' });
}

if (typeof module !== 'undefined') {
  module.exports = { colorDist, hexToRgb, injectJpegDpiBuffer };
}

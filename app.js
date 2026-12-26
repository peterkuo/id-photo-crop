'use strict';

const el = id => document.getElementById(id);
const LANG_KEY = 'id-photo-crop.language';
const PREFS_KEY = 'id-photo-crop.prefs';
const PREFS_SCHEMA = 1;
const PUBLIC_URL = 'https://peterkuo.github.io/id-photo-crop/';

// Exposed for site.js canApplyUpdate()
let hasUserPhoto = false;

// Crash escape banner (defensive front-end)
function showCrashBanner() {
  const banner = el('crashBanner');
  if (banner) banner.hidden = false;
}
window.addEventListener('error', showCrashBanner);
window.addEventListener('unhandledrejection', showCrashBanner);
const crashResetBtn = el('crashReset');
if (crashResetBtn) {
  crashResetBtn.onclick = () => {
    try {
      localStorage.removeItem(PREFS_KEY);
      localStorage.removeItem(LANG_KEY);
    } catch {}
    const banner = el('crashBanner');
    if (banner) banner.hidden = true;
    state.specId = 'tw-2in-head';
    state.bgColor = 'original';
    state.brightness = 0;
    state.contrast = 0;
    state.warmth = 0;
    loadSamplePhoto();
    translate();
  };
}

// Safe browser storage wrapper with schemaVersion
function loadPrefs() {
  const defaults = { schemaVersion: PREFS_SCHEMA, specId: 'tw-2in-head', showGuides: true, showCutLines: true, gapMm: 2 };
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== PREFS_SCHEMA) return defaults;
    return {
      schemaVersion: PREFS_SCHEMA,
      specId: PHOTO_SPECS.some(s => s.id === parsed.specId) ? parsed.specId : defaults.specId,
      showGuides: typeof parsed.showGuides === 'boolean' ? parsed.showGuides : true,
      showCutLines: typeof parsed.showCutLines === 'boolean' ? parsed.showCutLines : true,
      gapMm: [0, 1, 2].includes(Number(parsed.gapMm)) ? Number(parsed.gapMm) : 2
    };
  } catch {
    return defaults;
  }
}

function savePrefs(prefs) {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify({ ...prefs, schemaVersion: PREFS_SCHEMA }));
  } catch {}
}

// Language setup
const languageSelect = el('language');
const dialog = document.querySelector('dialog');
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}
el('version').textContent = RELEASE;

languageSelect.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) {
  languageSelect.add(new Option(text.name, code));
}

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function t(key) {
  const dict = messages[currentLang()] || messages.en;
  return dict[key] ?? messages.en[key] ?? key;
}

// Editor state
const prefs = loadPrefs();
const state = {
  specId: prefs.specId,
  view: 'crop', // 'crop' | 'sheet'
  mobileTab: 'spec',
  showGuides: prefs.showGuides,
  showCutLines: prefs.showCutLines,
  gapMm: prefs.gapMm,
  zoom: 1,
  panX: 0,      // normalized offset in crop canvas pixels
  panY: 0,
  quarterTurns: 0, // 0, 1, 2, 3
  tiltDeg: 0,
  flipX: false,
  bgColor: 'original', // 'original' | '#ffffff' | '#438edb' | '#d9383a'
  seedRgb: null,
  tolerance: 28,
  feather: 12,
  brightness: 0,
  contrast: 0,
  warmth: 0,
  sampling: false
};

// Offscreen image pipeline canvases
let originalSourceCanvas = null; // Original decoded photo (max 1600px side)
let rawRotatedCanvas = null;     // After 90° quarter turns
let bgProcessedCanvas = null;    // After lightweight flood-fill BG replacement (max 1000px side)
let bgDirty = true;
const cleanCropCanvas = document.createElement('canvas'); // Clean exported photo without guides

const cropCanvas = el('cropCanvas');
const cropCtx = cropCanvas.getContext('2d');
const sheetCanvas = el('sheetCanvas');

let toastTimer = null;
function hideToast() {
  const node = el('toast');
  if (!node) return;
  try {
    if (typeof node.hidePopover === 'function' && node.matches(':popover-open')) {
      node.hidePopover();
    }
  } catch {}
  node.hidden = true;
}

function showToast(msg, undoAction) {
  const node = el('toast');
  if (!node) return;
  node.innerHTML = '';
  const text = document.createElement('span');
  text.textContent = msg;
  node.append(text);
  if (typeof undoAction === 'function') {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toast-undo';
    btn.textContent = t('undo');
    btn.onclick = () => {
      clearTimeout(toastTimer);
      hideToast();
      undoAction();
    };
    node.append(btn);
  }
  node.hidden = false;
  try {
    if (typeof node.showPopover === 'function') {
      if (node.matches(':popover-open')) node.hidePopover();
      node.showPopover();
    }
  } catch {}
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, typeof undoAction === 'function' ? 4200 : 2200);
}

function getSpec() {
  return getSpecById(state.specId);
}

function getLayout() {
  return computeSheetLayout(getSpec(), state.gapMm);
}

function fmt(template, vars) {
  return String(template).replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? String(vars[k]) : ''));
}

function rebuildRotatedCanvas() {
  if (!originalSourceCanvas) return;
  const turns = ((state.quarterTurns % 4) + 4) % 4;
  const swap = turns % 2 === 1;
  const sw = originalSourceCanvas.width;
  const sh = originalSourceCanvas.height;
  const dw = swap ? sh : sw;
  const dh = swap ? sw : sh;
  const canvas = document.createElement('canvas');
  canvas.width = dw;
  canvas.height = dh;
  const ctx = canvas.getContext('2d');
  ctx.translate(dw / 2, dh / 2);
  ctx.rotate((turns * Math.PI) / 2);
  ctx.drawImage(originalSourceCanvas, -sw / 2, -sh / 2);
  rawRotatedCanvas = canvas;
  bgDirty = true;
}

function ensureBgCanvas() {
  if (!rawRotatedCanvas) return null;
  if (state.bgColor === 'original') {
    bgProcessedCanvas = rawRotatedCanvas;
    bgDirty = false;
    return bgProcessedCanvas;
  }
  if (!bgDirty && bgProcessedCanvas) return bgProcessedCanvas;

  // Cap flood-fill working canvas at 1000px longest side to stay fast and memory-safe on phones.
  const maxSide = 1000;
  const sw = rawRotatedCanvas.width;
  const sh = rawRotatedCanvas.height;
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  const work = document.createElement('canvas');
  work.width = Math.max(1, Math.round(sw * scale));
  work.height = Math.max(1, Math.round(sh * scale));
  work.getContext('2d').drawImage(rawRotatedCanvas, 0, 0, work.width, work.height);

  bgProcessedCanvas = createBackgroundReplacedCanvas(
    work,
    state.bgColor,
    state.seedRgb,
    state.tolerance,
    state.feather
  );
  bgDirty = false;
  return bgProcessedCanvas;
}

// Compute cover scale so photo fills the crop frame at zoom=1.
function getBaseScale(srcW, srcH, dstW, dstH) {
  return Math.max(dstW / srcW, dstH / srcH);
}

function getDefaultSampleTransform(spec) {
  if (spec.id === 'tw-2in-head' || spec.id === 'schengen') return { zoom: 1.48, panY: 122 };
  if (spec.id === 'jp-visa') return { zoom: 1.42, panY: 112 };
  if (spec.id === 'tw-1in') return { zoom: 1.26, panY: 68 };
  if (spec.id === 'us-visa') return { zoom: 1.15, panY: 44 };
  if (spec.id === 'tw-2in-half') return { zoom: 1.12, panY: 38 };
  return { zoom: 1, panY: 0 };
}

function resetTransformForSpec() {
  state.zoom = 1;
  state.panX = 0;
  state.panY = 0;
  state.tiltDeg = 0;
  // Fit procedural sample portrait accurately inside each spec's official head guides.
  if (!hasUserPhoto) {
    const def = getDefaultSampleTransform(getSpec());
    state.zoom = def.zoom;
    state.panY = def.panY;
  }
  el('zoomSlider').value = String(state.zoom);
  el('zoomReadout').textContent = Math.round(state.zoom * 100) + '%';
  el('tiltSlider').value = String(state.tiltDeg);
  el('tiltReadout').textContent = state.tiltDeg + '°';
}

function renderCleanCrop() {
  const spec = getSpec();
  const sourceImg = ensureBgCanvas();
  if (!sourceImg) return;
  cleanCropCanvas.width = spec.widthPx;
  cleanCropCanvas.height = spec.heightPx;
  const ctx = cleanCropCanvas.getContext('2d');

  // Fill with chosen background color (or crisp white) behind rotated/panned edges
  ctx.fillStyle = state.bgColor === 'original' ? '#ffffff' : state.bgColor;
  ctx.fillRect(0, 0, spec.widthPx, spec.heightPx);

  const baseScale = getBaseScale(sourceImg.width, sourceImg.height, spec.widthPx, spec.heightPx);
  const drawScale = baseScale * state.zoom;

  ctx.save();
  ctx.translate(spec.widthPx / 2 + state.panX, spec.heightPx / 2 + state.panY);
  if (state.flipX) ctx.scale(-1, 1);
  if (state.tiltDeg) ctx.rotate((state.tiltDeg * Math.PI) / 180);
  ctx.drawImage(
    sourceImg,
    (-sourceImg.width * drawScale) / 2,
    (-sourceImg.height * drawScale) / 2,
    sourceImg.width * drawScale,
    sourceImg.height * drawScale
  );
  ctx.restore();

  applyToneToCanvas(cleanCropCanvas, state.brightness, state.contrast, state.warmth);
}

function drawHeadGuides(ctx, spec) {
  const w = spec.widthPx;
  const h = spec.heightPx;
  const cx = w / 2;

  const topTargetY = h * spec.topTargetRatio;
  const headH = h * spec.headTargetRatio;
  const chinTargetY = topTargetY + headH;
  const ovalRx = headH * 0.36;
  const ovalRy = headH * 0.5;
  const ovalCy = topTargetY + ovalRy;

  const minTopY = (spec.topMinMm / spec.heightMm) * h;
  const maxTopY = (spec.topMaxMm / spec.heightMm) * h;
  const minHeadH = (spec.headMinMm / spec.heightMm) * h;
  const maxHeadH = (spec.headMaxMm / spec.heightMm) * h;

  ctx.save();

  // Subtle green allowed crown band
  ctx.fillStyle = 'rgba(31, 122, 97, 0.14)';
  ctx.fillRect(0, minTopY, w, Math.max(2, maxTopY - minTopY));

  // Subtle green chin band corresponding to min/max head height from target crown
  const chinBandTop = topTargetY + minHeadH;
  const chinBandBot = Math.min(h - 2, topTargetY + maxHeadH);
  ctx.fillRect(0, chinBandTop, w, Math.max(2, chinBandBot - chinBandTop));

  // Vertical centerline
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(cx, 0);
  ctx.lineTo(cx, h);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(31, 122, 97, 0.8)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Eye line (plus US eye-band if applicable)
  if (spec.eyeFromBottomMin && spec.eyeFromBottomMax) {
    const bandTop = h * (1 - spec.eyeFromBottomMax);
    const bandBot = h * (1 - spec.eyeFromBottomMin);
    ctx.fillStyle = 'rgba(36, 94, 75, 0.11)';
    ctx.fillRect(0, bandTop, w, bandBot - bandTop);
  }
  const eyeY = h * spec.eyeLineRatio;
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(w * 0.08, eyeY);
  ctx.lineTo(w * 0.92, eyeY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(31, 122, 97, 0.85)';
  ctx.lineWidth = 1.25;
  ctx.stroke();

  // Target head oval
  ctx.setLineDash([7, 5]);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.ellipse(cx, ovalCy, ovalRx, ovalRy, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(24, 118, 92, 0.95)';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Top crown & bottom chin solid anchor ticks
  ctx.setLineDash([]);
  for (const y of [topTargetY, chinTargetY]) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - ovalRx * 0.55, y);
    ctx.lineTo(cx + ovalRx * 0.55, y);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(24, 118, 92, 0.95)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  ctx.restore();
}

let renderPending = false;
function scheduleRender() {
  if (renderPending) return;
  renderPending = true;
  requestAnimationFrame(() => {
    renderPending = false;
    renderAll();
  });
}

function renderAll() {
  const spec = getSpec();
  const layout = getLayout();
  renderCleanCrop();

  cropCanvas.width = spec.widthPx;
  cropCanvas.height = spec.heightPx;
  cropCtx.drawImage(cleanCropCanvas, 0, 0);
  if (state.showGuides) {
    drawHeadGuides(cropCtx, spec);
  }

  renderPrintSheet(sheetCanvas, cleanCropCanvas, spec, layout, { showCutLines: state.showCutLines });
  updateViewVisibility();
  updateMetadataUI();
}

function updateViewVisibility() {
  const isCrop = state.view === 'crop';
  cropCanvas.hidden = !isCrop;
  sheetCanvas.hidden = isCrop;
  el('viewCrop').classList.toggle('active', isCrop);
  el('viewCrop').setAttribute('aria-selected', String(isCrop));
  el('viewSheet').classList.toggle('active', !isCrop);
  el('viewSheet').setAttribute('aria-selected', String(!isCrop));
  el('guideToggleWrap').hidden = !isCrop;
  el('cropControls').hidden = !isCrop;
  el('sampleBadge').hidden = hasUserPhoto || !isCrop;
  el('eyedropperHint').hidden = !state.sampling || !isCrop;
  cropCanvas.classList.toggle('sampling', state.sampling);
  el('useSampleBtn').hidden = !hasUserPhoto;
  const uploadRow = el('uploadRow');
  if (uploadRow) uploadRow.classList.toggle('mobile-empty', !hasUserPhoto);
}

function updateMetadataUI() {
  const spec = getSpec();
  const layout = getLayout();
  const mmText = `${spec.widthMm}×${spec.heightMm} mm`;
  const pxText = `${spec.widthPx}×${spec.heightPx}`;
  el('stageMeta').textContent = fmt(t('stageMetaFmt'), { mm: mmText, px: pxText, count: layout.count });
  el('detailHead').textContent = `${spec.headMinMm}–${spec.headMaxMm} mm`;
  el('detailMargin').textContent = `${spec.topMinMm}–${spec.topMaxMm} mm`;
  el('exportSummary').textContent = fmt(t('sheetSummaryFmt'), {
    count: layout.count, cols: layout.cols, rows: layout.rows, w: layout.sheetW, h: layout.sheetH
  });

  const notes = [t(spec.noteKey)];
  if (layout.tightEdge) notes.push(t('sheetTightNote'));
  el('stageNote').textContent = notes.join(' ');
}

function populateSpecControls() {
  const pills = el('specPills');
  pills.innerHTML = '';

  for (const spec of PHOTO_SPECS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    const isActive = spec.id === state.specId;
    btn.className = 'spec-pill' + (isActive ? ' active' : '');
    btn.dataset.specId = spec.id;
    btn.setAttribute('aria-pressed', String(isActive));
    btn.title = t(spec.labelKey);
    const title = document.createElement('strong');
    title.textContent = t(spec.shortKey);
    const sub = document.createElement('small');
    sub.textContent = `${spec.widthMm}×${spec.heightMm}`;
    btn.append(title, sub);
    btn.onclick = () => selectSpec(spec.id);
    pills.append(btn);
  }
}

function selectSpec(id) {
  if (!PHOTO_SPECS.some(s => s.id === id)) return;
  const spec = getSpecById(id);
  state.specId = id;
  prefs.specId = id;
  // Auto-switch to 0 mm gap for US 2x2" so 6 exact 600x600px photos fit on 1800x1200px instead of 2.
  if (spec.id === 'us-visa' && computeSheetLayout(spec, state.gapMm).count < 6) {
    state.gapMm = 0;
    prefs.gapMm = 0;
    el('gapSelect').value = '0';
  } else if (spec.id !== 'us-visa' && state.gapMm === 0 && computeSheetLayout(spec, 2).count === computeSheetLayout(spec, 0).count) {
    state.gapMm = 2;
    prefs.gapMm = 2;
    el('gapSelect').value = '2';
  }
  savePrefs(prefs);
  for (const btn of document.querySelectorAll('.spec-pill')) {
    const active = btn.dataset.specId === id;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  }
  resetTransformForSpec();
  scheduleRender();
}

function setMobileTab(tab) {
  state.mobileTab = tab;
  for (const btn of document.querySelectorAll('.tab-btn')) {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-selected', String(active));
  }
  for (const panel of document.querySelectorAll('.panel-card')) {
    panel.classList.toggle('mobile-active', panel.dataset.panel === tab);
  }
}

function updateBgUi() {
  const isOrig = state.bgColor === 'original';
  el('toleranceWrap').hidden = isOrig;
  el('featherWrap').hidden = isOrig;
  for (const sw of document.querySelectorAll('.swatch')) {
    const active = sw.dataset.bg === state.bgColor;
    sw.classList.toggle('active', active);
    sw.setAttribute('aria-pressed', String(active));
  }
  el('sampleBgBtn').setAttribute('aria-pressed', String(state.sampling));
  const resetSeedBtn = el('resetSeedBtn');
  if (resetSeedBtn) resetSeedBtn.hidden = !state.seedRgb || isOrig;
}

function translate() {
  const code = currentLang();
  const dict = messages[code] || messages.en;
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  document.title = dict.appTitle;

  languageSelect.options[0].textContent = dict.auto;
  languageSelect.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) {
    const node = el(id);
    if (node) node.setAttribute('aria-label', dict[id]);
  }
  el('zoomSlider').setAttribute('aria-label', dict.zoomLabel);
  el('rotateLeft').setAttribute('aria-label', dict.rotateLeftLabel);
  el('gapSelect').setAttribute('aria-label', dict.sheetGapLabel);
  el('specPills').setAttribute('aria-label', dict.specLabel);
  el('tiltReadout').title = dict.resetAngle || 'Reset angle';
  for (const node of document.querySelectorAll('[data-text]')) {
    node.textContent = dict[node.dataset.text] ?? messages.en[node.dataset.text] ?? '';
  }
  populateSpecControls();
  updateMetadataUI();
}

languageSelect.onchange = () => {
  choice = matchLanguage(languageSelect.value);
  try {
    if (choice) localStorage.setItem(LANG_KEY, choice);
    else localStorage.removeItem(LANG_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });

// Load user image safely with EXIF orientation & OOM cap
async function loadPhotoFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    showToast(t('invalidFile'));
    return;
  }
  try {
    let drawable;
    if (typeof createImageBitmap === 'function') {
      drawable = await createImageBitmap(file, { imageOrientation: 'from-image' });
    } else {
      const objUrl = URL.createObjectURL(file);
      drawable = await new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => { URL.revokeObjectURL(objUrl); resolve(img); };
        img.onerror = err => { URL.revokeObjectURL(objUrl); reject(err); };
        img.setAttribute('src', objUrl);
      });
    }
    const maxDim = 1600;
    const sw = drawable.width;
    const sh = drawable.height;
    const scale = Math.min(1, maxDim / Math.max(sw, sh));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(sw * scale));
    canvas.height = Math.max(1, Math.round(sh * scale));
    canvas.getContext('2d').drawImage(drawable, 0, 0, canvas.width, canvas.height);
    if (typeof drawable.close === 'function') drawable.close();

    originalSourceCanvas = canvas;
    hasUserPhoto = true;
    state.quarterTurns = 0;
    state.flipX = false;
    state.seedRgb = null;
    state.sampling = false;
    el('flipX').setAttribute('aria-pressed', 'false');
    rebuildRotatedCanvas();
    resetTransformForSpec();
    state.view = 'crop';
    updateBgUi();
    scheduleRender();
    showToast(t('photoLoaded'));
  } catch {
    showToast(t('loadFailed'));
  }
}

function loadSamplePhoto() {
  originalSourceCanvas = createSamplePortrait();
  hasUserPhoto = false;
  state.quarterTurns = 0;
  state.flipX = false;
  state.seedRgb = null;
  state.sampling = false;
  el('flipX').setAttribute('aria-pressed', 'false');
  rebuildRotatedCanvas();
  resetTransformForSpec();
  updateBgUi();
  scheduleRender();
}

// Export download helper
function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.setAttribute('href', url);
  a.setAttribute('download', filename);
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function exportSheet() {
  try {
    const spec = getSpec();
    const layout = getLayout();
    renderCleanCrop();
    renderPrintSheet(sheetCanvas, cleanCropCanvas, spec, layout, { showCutLines: state.showCutLines });
    const blob = await canvasToJpegBlob300Dpi(sheetCanvas, 0.95);
    triggerDownload(blob, `id-photo-4x6-${spec.id}-${layout.count}up-300dpi.jpg`);
    showToast(fmt(t('exportedSheet'), { count: layout.count }));
  } catch {
    showToast(t('exportFailed'));
  }
}

async function exportSingle() {
  try {
    const spec = getSpec();
    renderCleanCrop();
    const blob = await canvasToJpegBlob300Dpi(cleanCropCanvas, 0.95);
    triggerDownload(blob, `id-photo-${spec.id}-${spec.widthPx}x${spec.heightPx}-300dpi.jpg`);
    showToast(fmt(t('exportedSingle'), { px: `${spec.widthPx}×${spec.heightPx}` }));
  } catch {
    showToast(t('exportFailed'));
  }
}

// Bind UI events
el('help').onclick = () => dialog.showModal();
el('viewCrop').onclick = () => { state.view = 'crop'; updateViewVisibility(); };
el('viewSheet').onclick = () => { state.view = 'sheet'; state.sampling = false; updateBgUi(); scheduleRender(); };
el('showGuides').checked = state.showGuides;
el('showGuides').onchange = e => {
  state.showGuides = e.target.checked;
  prefs.showGuides = state.showGuides;
  savePrefs(prefs);
  scheduleRender();
};
el('showCutLines').checked = state.showCutLines;
el('showCutLines').onchange = e => {
  state.showCutLines = e.target.checked;
  prefs.showCutLines = state.showCutLines;
  savePrefs(prefs);
  scheduleRender();
};
el('gapSelect').value = String(state.gapMm);
el('gapSelect').onchange = e => {
  state.gapMm = Number(e.target.value);
  prefs.gapMm = state.gapMm;
  savePrefs(prefs);
  scheduleRender();
};

const openFilePicker = () => el('fileInput').click();
el('uploadBtn').onclick = openFilePicker;
el('mobileUploadBtn').onclick = openFilePicker;
el('fileInput').onchange = e => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (file) loadPhotoFile(file);
};
el('useSampleBtn').onclick = () => {
  loadSamplePhoto();
  showToast(t('sampleLoaded'));
};

el('exportSheetBtn').onclick = exportSheet;
el('mobileExportBtn').onclick = exportSheet;
el('exportSingleBtn').onclick = exportSingle;

function setZoom(next) {
  state.zoom = Math.max(0.5, Math.min(4, Number(next) || 1));
  el('zoomSlider').value = String(state.zoom);
  el('zoomReadout').textContent = Math.round(state.zoom * 100) + '%';
  scheduleRender();
}
el('zoomSlider').oninput = e => setZoom(e.target.value);
el('zoomIn').onclick = () => setZoom(state.zoom + 0.12);
el('zoomOut').onclick = () => setZoom(state.zoom - 0.12);

el('tiltSlider').oninput = e => {
  state.tiltDeg = Number(e.target.value) || 0;
  el('tiltReadout').textContent = state.tiltDeg + '°';
  scheduleRender();
};
el('tiltReadout').onclick = () => {
  if (state.tiltDeg === 0) return;
  const prevTilt = state.tiltDeg;
  state.tiltDeg = 0;
  el('tiltSlider').value = '0';
  el('tiltReadout').textContent = '0°';
  scheduleRender();
  showToast(t('angleReset'), () => {
    state.tiltDeg = prevTilt;
    el('tiltSlider').value = String(prevTilt);
    el('tiltReadout').textContent = prevTilt + '°';
    scheduleRender();
  });
};
el('rotateLeft').onclick = () => {
  state.quarterTurns = (state.quarterTurns + 3) % 4;
  rebuildRotatedCanvas();
  scheduleRender();
};
el('flipX').onclick = () => {
  state.flipX = !state.flipX;
  el('flipX').setAttribute('aria-pressed', String(state.flipX));
  scheduleRender();
};
el('centerPhoto').onclick = () => {
  const targetX = 0;
  const targetY = hasUserPhoto ? 0 : getDefaultSampleTransform(getSpec()).panY;
  if (Math.abs(state.panX - targetX) < 0.5 && Math.abs(state.panY - targetY) < 0.5) return;
  const prevPanX = state.panX;
  const prevPanY = state.panY;
  state.panX = targetX;
  state.panY = targetY;
  scheduleRender();
  showToast(t('recentered'), () => {
    state.panX = prevPanX;
    state.panY = prevPanY;
    scheduleRender();
  });
};

// Background swatches & sliders (debounced flood-fill for smooth mobile dragging)
let bgDebounceTimer = null;
function scheduleBgRender() {
  clearTimeout(bgDebounceTimer);
  bgDebounceTimer = setTimeout(() => {
    bgDirty = true;
    scheduleRender();
  }, 50);
}

for (const sw of document.querySelectorAll('.swatch')) {
  sw.onclick = () => {
    state.bgColor = sw.dataset.bg;
    if (state.bgColor === 'original') state.seedRgb = null;
    bgDirty = true;
    state.sampling = false;
    updateBgUi();
    updateViewVisibility();
    scheduleRender();
  };
}
el('sampleBgBtn').onclick = () => {
  state.sampling = !state.sampling;
  if (state.sampling) state.view = 'crop';
  updateBgUi();
  updateViewVisibility();
};
el('resetSeedBtn').onclick = () => {
  if (!state.seedRgb) return;
  state.seedRgb = null;
  bgDirty = true;
  updateBgUi();
  scheduleRender();
  showToast(t('seedReset'));
};
el('toleranceSlider').oninput = e => {
  state.tolerance = Number(e.target.value);
  el('toleranceReadout').textContent = String(state.tolerance);
  scheduleBgRender();
};
el('featherSlider').oninput = e => {
  state.feather = Number(e.target.value);
  el('featherReadout').textContent = String(state.feather);
  scheduleBgRender();
};

// Light & tone sliders
function bindTone(sliderId, readoutId, field) {
  el(sliderId).oninput = e => {
    state[field] = Number(e.target.value);
    el(readoutId).textContent = (state[field] > 0 ? '+' : '') + state[field];
    scheduleRender();
  };
}
bindTone('brightnessSlider', 'brightnessReadout', 'brightness');
bindTone('contrastSlider', 'contrastReadout', 'contrast');
bindTone('warmthSlider', 'warmthReadout', 'warmth');

el('resetToneBtn').onclick = () => {
  if (state.brightness === 0 && state.contrast === 0 && state.warmth === 0) return;
  const prev = { brightness: state.brightness, contrast: state.contrast, warmth: state.warmth };
  const applyValues = vals => {
    state.brightness = vals.brightness;
    state.contrast = vals.contrast;
    state.warmth = vals.warmth;
    el('brightnessSlider').value = String(vals.brightness);
    el('brightnessReadout').textContent = (vals.brightness > 0 ? '+' : '') + vals.brightness;
    el('contrastSlider').value = String(vals.contrast);
    el('contrastReadout').textContent = (vals.contrast > 0 ? '+' : '') + vals.contrast;
    el('warmthSlider').value = String(vals.warmth);
    el('warmthReadout').textContent = (vals.warmth > 0 ? '+' : '') + vals.warmth;
    scheduleRender();
  };
  applyValues({ brightness: 0, contrast: 0, warmth: 0 });
  showToast(t('toneReset'), () => applyValues(prev));
};

// Mobile section tabs
for (const btn of document.querySelectorAll('.tab-btn')) {
  btn.onclick = () => setMobileTab(btn.dataset.tab);
}

// Share tool link (R053: inside Help dialog top)
el('shareTool').onclick = async () => {
  const shareUrl = location.protocol === 'https:' && location.hostname === 'peterkuo.github.io'
    ? location.origin + '/id-photo-crop/'
    : PUBLIC_URL;
  if (navigator.share) {
    try {
      await navigator.share({ title: t('appTitle'), url: shareUrl });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  try {
    await navigator.clipboard.writeText(shareUrl);
    showToast(t('copiedShare'));
  } catch {
    showToast(shareUrl);
  }
};

// Pointer drag, pinch zoom, and eyedropper background picking on crop canvas
const activePointers = new Map();
let lastPinchDist = null;

function sampleColorAtCanvasEvent(e) {
  if (!rawRotatedCanvas) return;
  const rect = cropCanvas.getBoundingClientRect();
  const cx = ((e.clientX - rect.left) / rect.width) * cropCanvas.width;
  const cy = ((e.clientY - rect.top) / rect.height) * cropCanvas.height;
  // Temporarily render rawRotatedCanvas with current transform to sample the true unreplaced color
  const probe = document.createElement('canvas');
  probe.width = cropCanvas.width;
  probe.height = cropCanvas.height;
  const pCtx = probe.getContext('2d');
  const baseScale = getBaseScale(rawRotatedCanvas.width, rawRotatedCanvas.height, probe.width, probe.height);
  const drawScale = baseScale * state.zoom;
  pCtx.translate(probe.width / 2 + state.panX, probe.height / 2 + state.panY);
  if (state.flipX) pCtx.scale(-1, 1);
  if (state.tiltDeg) pCtx.rotate((state.tiltDeg * Math.PI) / 180);
  pCtx.drawImage(rawRotatedCanvas, (-rawRotatedCanvas.width * drawScale) / 2, (-rawRotatedCanvas.height * drawScale) / 2, rawRotatedCanvas.width * drawScale, rawRotatedCanvas.height * drawScale);
  const px = pCtx.getImageData(Math.max(0, Math.min(probe.width - 1, Math.round(cx))), Math.max(0, Math.min(probe.height - 1, Math.round(cy))), 1, 1).data;
  state.seedRgb = [px[0], px[1], px[2]];
  state.sampling = false;
  if (state.bgColor === 'original') state.bgColor = '#ffffff';
  bgDirty = true;
  updateBgUi();
  updateViewVisibility();
  scheduleRender();
  showToast(t('colorPicked'));
}

cropCanvas.addEventListener('pointerdown', e => {
  if (state.sampling) {
    sampleColorAtCanvasEvent(e);
    return;
  }
  cropCanvas.setPointerCapture(e.pointerId);
  activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  cropCanvas.classList.add('dragging');
  if (activePointers.size === 2) {
    const pts = [...activePointers.values()];
    lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  }
});

cropCanvas.addEventListener('pointermove', e => {
  if (!activePointers.has(e.pointerId)) return;
  const prev = activePointers.get(e.pointerId);
  const curr = { x: e.clientX, y: e.clientY };
  activePointers.set(e.pointerId, curr);

  if (activePointers.size === 1) {
    const rect = cropCanvas.getBoundingClientRect();
    const scaleX = cropCanvas.width / Math.max(1, rect.width);
    const scaleY = cropCanvas.height / Math.max(1, rect.height);
    state.panX += (curr.x - prev.x) * scaleX;
    state.panY += (curr.y - prev.y) * scaleY;
    scheduleRender();
  } else if (activePointers.size === 2) {
    const pts = [...activePointers.values()];
    const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    if (lastPinchDist && dist > 10) {
      setZoom(state.zoom * (dist / lastPinchDist));
    }
    lastPinchDist = dist;
  }
});

function endPointer(e) {
  activePointers.delete(e.pointerId);
  if (activePointers.size < 2) lastPinchDist = null;
  if (activePointers.size === 0) cropCanvas.classList.remove('dragging');
}
cropCanvas.addEventListener('pointerup', endPointer);
cropCanvas.addEventListener('pointercancel', endPointer);

cropCanvas.addEventListener('wheel', e => {
  e.preventDefault();
  setZoom(state.zoom + (e.deltaY < 0 ? 0.08 : -0.08));
}, { passive: false });

cropCanvas.addEventListener('dblclick', () => el('centerPhoto').click());

// Drag & drop photo onto canvas frame
const frame = el('canvasFrame');
const dropOverlay = el('dropOverlay');
frame.addEventListener('dragover', e => {
  e.preventDefault();
  dropOverlay.hidden = false;
});
frame.addEventListener('dragleave', e => {
  if (!frame.contains(e.relatedTarget)) dropOverlay.hidden = true;
});
frame.addEventListener('drop', e => {
  e.preventDefault();
  dropOverlay.hidden = true;
  const file = e.dataTransfer?.files?.[0];
  if (file) loadPhotoFile(file);
});

// Clipboard paste support (desktop convenience)
document.addEventListener('paste', e => {
  const items = e.clipboardData?.items || [];
  for (const item of items) {
    if (item.type.startsWith('image/')) {
      const file = item.getAsFile();
      if (file) { loadPhotoFile(file); break; }
    }
  }
});

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && state.sampling) {
    state.sampling = false;
    updateBgUi();
    updateViewVisibility();
    return;
  }
  if (dialog.open) return;
  const tag = document.activeElement?.tagName;
  if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
  if (e.key === '?') {
    dialog.showModal();
    return;
  }
  const step = e.shiftKey ? 12 : 3;
  if (e.key === 'ArrowLeft') { state.panX -= step; e.preventDefault(); scheduleRender(); }
  else if (e.key === 'ArrowRight') { state.panX += step; e.preventDefault(); scheduleRender(); }
  else if (e.key === 'ArrowUp') { state.panY -= step; e.preventDefault(); scheduleRender(); }
  else if (e.key === 'ArrowDown') { state.panY += step; e.preventDefault(); scheduleRender(); }
  else if (e.key === '+' || e.key === '=') { setZoom(state.zoom + 0.08); e.preventDefault(); }
  else if (e.key === '-') { setZoom(state.zoom - 0.08); e.preventDefault(); }
});

// Boot
setMobileTab('spec');
updateBgUi();
translate();
loadSamplePhoto();

'use strict';

// Official millimeter dimensions converted at exact 300 DPI (1 inch = 25.4 mm).
const MM_PER_INCH = 25.4;
const PRINT_DPI = 300;
const PX_PER_MM = PRINT_DPI / MM_PER_INCH; // ~11.8110236 px/mm

const SHEET_SHORT_PX = 1200; // 4 in @ 300 DPI (101.6 mm)
const SHEET_LONG_PX = 1800;  // 6 in @ 300 DPI (152.4 mm)

const PHOTO_SPECS = [
  {
    id: 'tw-2in-head',
    labelKey: 'specTw2Head',
    shortKey: 'shortTw2Head',
    widthMm: 35,
    heightMm: 45,
    widthPx: 413,
    heightPx: 531,
    headMinMm: 32,
    headMaxMm: 36,
    headTargetRatio: 0.755, // ~34 mm / 45 mm
    topMinMm: 3,
    topMaxMm: 5,
    topTargetRatio: 0.088,  // ~4 mm / 45 mm
    eyeFromBottomMin: null,
    eyeFromBottomMax: null,
    eyeLineRatio: 0.45,     // from top
    suggestedBg: '#ffffff',
    noteKey: 'noteTw2Head'
  },
  {
    id: 'tw-2in-half',
    labelKey: 'specTw2Half',
    shortKey: 'shortTw2Half',
    widthMm: 42,
    heightMm: 47,
    widthPx: 496,
    heightPx: 555,
    headMinMm: 25,
    headMaxMm: 30,
    headTargetRatio: 0.585, // ~27.5 mm / 47 mm
    topMinMm: 3,
    topMaxMm: 6,
    topTargetRatio: 0.095,  // ~4.5 mm / 47 mm
    eyeFromBottomMin: null,
    eyeFromBottomMax: null,
    eyeLineRatio: 0.37,
    suggestedBg: '#ffffff',
    noteKey: 'noteTw2Half'
  },
  {
    id: 'tw-1in',
    labelKey: 'specTw1In',
    shortKey: 'shortTw1In',
    widthMm: 28,
    heightMm: 35,
    widthPx: 331,
    heightPx: 413,
    headMinMm: 20,
    headMaxMm: 25,
    headTargetRatio: 0.643, // ~22.5 mm / 35 mm
    topMinMm: 2.5,
    topMaxMm: 4.5,
    topTargetRatio: 0.10,   // ~3.5 mm / 35 mm
    eyeFromBottomMin: null,
    eyeFromBottomMax: null,
    eyeLineRatio: 0.42,
    suggestedBg: '#ffffff',
    noteKey: 'noteTw1In'
  },
  {
    id: 'us-visa',
    labelKey: 'specUsVisa',
    shortKey: 'shortUsVisa',
    widthMm: 50.8,
    heightMm: 50.8,
    widthPx: 600,
    heightPx: 600,
    headMinMm: 25.4,
    headMaxMm: 35.0,
    headTargetRatio: 0.59,  // ~30 mm / 50.8 mm
    topMinMm: 4.0,
    topMaxMm: 10.0,
    topTargetRatio: 0.125,
    eyeFromBottomMin: 0.56,
    eyeFromBottomMax: 0.69,
    eyeLineRatio: 0.375,    // 62.5% from bottom = 37.5% from top
    suggestedBg: '#ffffff',
    noteKey: 'noteUsVisa'
  },
  {
    id: 'jp-visa',
    labelKey: 'specJpVisa',
    shortKey: 'shortJpVisa',
    widthMm: 45,
    heightMm: 45,
    widthPx: 531,
    heightPx: 531,
    headMinMm: 32,
    headMaxMm: 36,
    headTargetRatio: 0.755,
    topMinMm: 2,
    topMaxMm: 4,
    topTargetRatio: 0.075,
    eyeFromBottomMin: null,
    eyeFromBottomMax: null,
    eyeLineRatio: 0.44,
    suggestedBg: '#ffffff',
    noteKey: 'noteJpVisa'
  },
  {
    id: 'schengen',
    labelKey: 'specSchengen',
    shortKey: 'shortSchengen',
    widthMm: 35,
    heightMm: 45,
    widthPx: 413,
    heightPx: 531,
    headMinMm: 32,
    headMaxMm: 36,
    headTargetRatio: 0.755,
    topMinMm: 2.5,
    topMaxMm: 5.5,
    topTargetRatio: 0.09,
    eyeFromBottomMin: null,
    eyeFromBottomMax: null,
    eyeLineRatio: 0.45,
    suggestedBg: '#ffffff',
    noteKey: 'noteSchengen'
  }
];

function getSpecById(id) {
  return PHOTO_SPECS.find(s => s.id === id) || PHOTO_SPECS[0];
}

// Find optimal 4x6 print layout preserving exact 300 DPI millimeter dimensions.
function computeSheetLayout(spec, gapMm = 2) {
  const safeGapMm = Math.max(0, Math.min(6, Number(gapMm) || 0));
  const gapPx = Math.round(safeGapMm * PX_PER_MM);

  // Test landscape 1800x1200 (6"x4") and portrait 1200x1800 (4"x6"), with photo upright or rotated 90°.
  // Allow zero margin edge fit when needed (e.g. US 2x2" = 600x600 fits 3x2 = 6 seamlessly on 1800x1200).
  const sheets = [
    { sheetW: SHEET_LONG_PX, sheetH: SHEET_SHORT_PX, orientation: 'landscape' },
    { sheetW: SHEET_SHORT_PX, sheetH: SHEET_LONG_PX, orientation: 'portrait' }
  ];
  const preferredMarginPx = Math.round(3.5 * PX_PER_MM); // ~41 px safe margin from kiosk bleed

  let best = null;
  for (const sheet of sheets) {
    for (const rotated of [false, true]) {
      const tileW = rotated ? spec.heightPx : spec.widthPx;
      const tileH = rotated ? spec.widthPx : spec.heightPx;
      // Try with safe margin first, then minimal margin only if it increases count (like 2x2" x 6)
      for (const marginPx of [preferredMarginPx, 0]) {
        const usableW = sheet.sheetW - marginPx * 2;
        const usableH = sheet.sheetH - marginPx * 2;
        const cols = Math.floor((usableW + gapPx) / (tileW + gapPx));
        const rows = Math.floor((usableH + gapPx) / (tileH + gapPx));
        const count = cols * rows;
        if (count <= 0) continue;
        const blockW = cols * tileW + (cols - 1) * gapPx;
        const blockH = rows * tileH + (rows - 1) * gapPx;
        const startX = Math.floor((sheet.sheetW - blockW) / 2);
        const startY = Math.floor((sheet.sheetH - blockH) / 2);
        const minEdge = Math.min(startX, startY, sheet.sheetW - (startX + blockW), sheet.sheetH - (startY + blockH));

        const candidate = {
          sheetW: sheet.sheetW,
          sheetH: sheet.sheetH,
          orientation: sheet.orientation,
          cols,
          rows,
          count,
          rotated,
          tileW,
          tileH,
          gapPx,
          gapMm: safeGapMm,
          startX,
          startY,
          minEdgePx: minEdge,
          tightEdge: minEdge < 18
        };

        if (
          !best ||
          candidate.count > best.count ||
          (candidate.count === best.count && candidate.orientation === 'landscape' && best.orientation === 'portrait' && candidate.minEdgePx >= 18) ||
          (candidate.count === best.count && candidate.orientation === best.orientation && candidate.minEdgePx > best.minEdgePx) ||
          (candidate.count === best.count && candidate.orientation === best.orientation && candidate.minEdgePx === best.minEdgePx && !candidate.rotated && best.rotated)
        ) {
          best = candidate;
        }
      }
    }
  }
  return best;
}

if (typeof module !== 'undefined') {
  module.exports = { PHOTO_SPECS, getSpecById, computeSheetLayout, PRINT_DPI, PX_PER_MM, SHEET_SHORT_PX, SHEET_LONG_PX };
}

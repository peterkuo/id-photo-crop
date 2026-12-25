// Original minimal ID photo crop icon for id-photo-crop.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function isCornerFrame(x, y) {
  const t = 0.068;
  const len = 0.21;
  const m = 0.17;
  const left = x >= m && x <= m + t;
  const right = x <= 1 - m && x >= 1 - m - t;
  const top = y >= m && y <= m + t;
  const bottom = y <= 1 - m && y >= 1 - m - t;
  const inH = (x >= m && x <= m + len) || (x <= 1 - m && x >= 1 - m - len);
  const inV = (y >= m && y <= m + len) || (y <= 1 - m && y >= 1 - m - len);
  return ((left || right) && inV) || ((top || bottom) && inH);
}

function isPortrait(x, y) {
  // Centered head circle
  const hx = x - 0.5;
  const hy = y - 0.415;
  if (hx * hx + hy * hy <= 0.125 * 0.125) return true;
  // Soft shoulder arch inside the crop frame
  if (y >= 0.565 && y <= 0.725) {
    const sx = (x - 0.5) / 0.21;
    const sy = (y - 0.725) / 0.158;
    if (sx * sx + sy * sy <= 1) return true;
  }
  return false;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const bg = [0x24, 0x5e, 0x4b];     // forest green
  const fg = [0xf4, 0xf2, 0xeb];     // warm paper
  const inner = [0x2d, 0x70, 0x5a];  // subtle photo mat tint
  for (let y = 0; y < n; y++) {
    const row = y * (n * 3 + 1);
    data[row] = 0;
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n;
      const ny = (y + 0.5) / n;
      let col = bg;
      if (nx >= 0.25 && nx <= 0.75 && ny >= 0.23 && ny <= 0.77) {
        col = inner;
      }
      if (isPortrait(nx, ny) || isCornerFrame(nx, ny)) {
        col = fg;
      }
      const off = row + 1 + x * 3;
      data[off] = col[0];
      data[off + 1] = col[1];
      data[off + 2] = col[2];
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}

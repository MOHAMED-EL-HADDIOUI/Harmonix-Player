import fs from 'fs';
import zlib from 'zlib';

function makePNG(width, height, drawPixel) {
  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      if (c & 1) c = 0xedb88320 ^ (c >>> 1);
      else c = c >>> 1;
    }
    crcTable[n] = c;
  }

  function crc32(buf) {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function makeChunk(type, data) {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const t = Buffer.from(type, 'ascii');
    const body = Buffer.concat([t, data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(body), 0);
    return Buffer.concat([len, body, crc]);
  }

  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const ihdrChunk = makeChunk('IHDR', ihdr);

  const stride = width * 4;
  const raw = Buffer.alloc(height * (stride + 1));
  for (let y = 0; y < height; y++) {
    const rowOffset = y * (stride + 1);
    raw[rowOffset] = 0;
    for (let x = 0; x < width; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      const [r, g, b, a] = drawPixel(x, y, width, height);
      raw[pxOffset] = r;
      raw[pxOffset + 1] = g;
      raw[pxOffset + 2] = b;
      raw[pxOffset + 3] = a;
    }
  }

  const idatData = zlib.deflateSync(raw, { level: 6 });
  const idatChunk = makeChunk('IDAT', idatData);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([sig, ihdrChunk, idatChunk, iendChunk]);
}

function renderMusicIcon(x, y, size, isMaskable = false) {
  const cx = size / 2;
  const cy = size / 2;
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Background colors: dark charcoal
  let r = 18, g = 17, b = 16, a = 255;

  if (!isMaskable) {
    // Rounded corner squircle
    const rad = size * 0.22;
    const qx = Math.max(0, Math.abs(dx) - (cx - rad));
    const qy = Math.max(0, Math.abs(dy) - (cy - rad));
    const qdist = Math.sqrt(qx * qx + qy * qy);
    if (qdist > rad) {
      return [0, 0, 0, 0];
    }
  }

  // Golden glow
  const glowMax = size * 0.45;
  if (dist < glowMax) {
    const factor = 1 - dist / glowMax;
    r = Math.min(255, Math.floor(r + 40 * factor));
    g = Math.min(255, Math.floor(g + 30 * factor));
    b = Math.min(255, Math.floor(b + 12 * factor));
  }

  // Circular rings (vinyl grooving)
  const ring1 = Math.abs(dist - size * 0.32);
  if (ring1 < size * 0.015) {
    r = 45; g = 38; b = 30;
  }
  const ring2 = Math.abs(dist - size * 0.24);
  if (ring2 < size * 0.012) {
    r = 55; g = 46; b = 36;
  }

  // Scale coordinates inside safe icon zone
  const scale = (isMaskable ? 0.65 : 0.78) * (size / 512);
  const ix = (x - cx) / scale;
  const iy = (y - cy) / scale;

  // Music Note coordinates relative to center (0,0)
  // Left note head around (-50, 60), Right note head around (60, 20)
  // Left stem from (-28, -80) to (-28, 60)
  // Right stem from (82, -120) to (82, 20)
  // Beam connecting (-28, -80) to (82, -120) with thickness ~28

  let isNote = false;

  // Note 1 ellipse rotated ~-20 deg
  const cos20 = 0.94;
  const sin20 = -0.34;
  const n1x = ix - (-50);
  const n1y = iy - 60;
  const rx1 = n1x * cos20 - n1y * sin20;
  const ry1 = n1x * sin20 + n1y * cos20;
  if ((rx1 * rx1) / (40 * 40) + (ry1 * ry1) / (28 * 28) <= 1.0) {
    isNote = true;
  }

  // Note 2 ellipse
  const n2x = ix - 60;
  const n2y = iy - 20;
  const rx2 = n2x * cos20 - n2y * sin20;
  const ry2 = n2x * sin20 + n2y * cos20;
  if ((rx2 * rx2) / (40 * 40) + (ry2 * ry2) / (28 * 28) <= 1.0) {
    isNote = true;
  }

  // Stem 1
  if (ix >= -34 && ix <= -22 && iy >= -80 && iy <= 55) {
    isNote = true;
  }

  // Stem 2
  if (ix >= 76 && ix <= 88 && iy >= -120 && iy <= 15) {
    isNote = true;
  }

  // Beam
  if (ix >= -34 && ix <= 88) {
    const t = (ix - (-34)) / (88 - (-34));
    const topY = -80 * (1 - t) + -120 * t;
    const bottomY = topY + 28;
    if (iy >= topY && iy <= bottomY) {
      isNote = true;
    }
  }

  if (isNote) {
    // Gold gradient (top to bottom)
    const normY = Math.max(0, Math.min(1, (iy + 120) / 200));
    r = Math.floor(242 * (1 - normY) + 180 * normY);
    g = Math.floor(209 * (1 - normY) + 140 * normY);
    b = Math.floor(148 * (1 - normY) + 70 * normY);
  }

  return [r, g, b, a];
}

console.log('Generating PWA icons...');
const icon192 = makePNG(192, 192, (x, y, s) => renderMusicIcon(x, y, s, false));
fs.writeFileSync('public/pwa-192x192.png', icon192);

const icon512 = makePNG(512, 512, (x, y, s) => renderMusicIcon(x, y, s, false));
fs.writeFileSync('public/pwa-512x512.png', icon512);

const iconMaskable = makePNG(512, 512, (x, y, s) => renderMusicIcon(x, y, s, true));
fs.writeFileSync('public/pwa-maskable-512x512.png', iconMaskable);

const appleIcon = makePNG(180, 180, (x, y, s) => renderMusicIcon(x, y, s, false));
fs.writeFileSync('public/apple-touch-icon.png', appleIcon);

fs.writeFileSync('public/favicon.png', makePNG(64, 64, (x, y, s) => renderMusicIcon(x, y, s, false)));

console.log('Done! Generated all PWA icons.');

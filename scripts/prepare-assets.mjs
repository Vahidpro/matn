import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();
const FONTS_OUT = path.join(ROOT, 'public', 'fonts');
const ICONS_OUT = path.join(ROOT, 'public', 'icons');

fs.mkdirSync(FONTS_OUT, { recursive: true });
fs.mkdirSync(ICONS_OUT, { recursive: true });

// ---------------------------------------------------------------------------
// 1. Copy variable WOFF2 fonts (SIL OFL 1.1)
// ---------------------------------------------------------------------------
const FONT_COPIES = [
  {
    src: 'node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-arabic-wght-normal.woff2',
    dest: 'vazirmatn-arabic-variable.woff2',
  },
  {
    src: 'node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-latin-wght-normal.woff2',
    dest: 'vazirmatn-latin-variable.woff2',
  },
  {
    src: 'node_modules/@fontsource-variable/estedad/files/estedad-arabic-wght-normal.woff2',
    dest: 'estedad-arabic-variable.woff2',
  },
  {
    src: 'node_modules/@fontsource-variable/estedad/files/estedad-latin-wght-normal.woff2',
    dest: 'estedad-latin-variable.woff2',
  },
];

for (const entry of FONT_COPIES) {
  const srcPath = path.join(ROOT, entry.src);
  const destPath = path.join(FONTS_OUT, entry.dest);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing expected font file: ${srcPath}`);
  }
  fs.copyFileSync(srcPath, destPath);
  const stat = fs.statSync(destPath);
  console.log(`[fonts] Copied ${entry.dest} (${Math.round(stat.size / 1024)} KB)`);
}

const licensesText = `Matn Bundled Fonts — Open Font License Notices
=============================================

1. Vazirmatn Variable Font
   - Copyright: Saber Rastikerdar and Vazirmatn Project Authors
   - Source: @fontsource-variable/vazirmatn (https://github.com/rastikerdar/vazirmatn)
   - License: SIL Open Font License 1.1 (https://openfontlicense.org)

2. Estedad Variable Font
   - Copyright: Amin Abedi and Estedad Project Authors
   - Source: @fontsource-variable/estedad (https://github.com/aminabedi68/Estedad)
   - License: SIL Open Font License 1.1 (https://openfontlicense.org)
`;
fs.writeFileSync(path.join(FONTS_OUT, 'LICENSES.txt'), licensesText, 'utf8');

// ---------------------------------------------------------------------------
// 2. Generate SVG icon & anti-aliased PNG icons (pure Node + node:zlib)
// ---------------------------------------------------------------------------
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" fill="none">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="128" y2="128" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#34d399" />
      <stop offset="100%" stop-color="#0d9488" />
    </linearGradient>
  </defs>
  <rect x="4" y="4" width="120" height="120" rx="28" fill="url(#bg)" />
  <rect x="28" y="34" width="72" height="12" rx="6" fill="#022c22" />
  <rect x="42" y="56" width="58" height="12" rx="6" fill="#022c22" fill-opacity="0.88" />
  <rect x="28" y="78" width="44" height="12" rx="6" fill="#022c22" fill-opacity="0.78" />
  <circle cx="88" cy="84" r="9" fill="#ecfdf5" />
</svg>
`;
fs.writeFileSync(path.join(ICONS_OUT, 'icon.svg'), iconSvg, 'utf8');

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const scanlines = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    scanlines[rowStart] = 0; // filter: None
    rgba.copy(scanlines, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  const compressed = zlib.deflateSync(scanlines, { level: 9 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function sdfRoundedRect(px, py, x, y, w, h, r) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const dx = Math.abs(px - cx) - (w / 2 - r);
  const dy = Math.abs(py - cy) - (h / 2 - r);
  const outDist = Math.hypot(Math.max(dx, 0), Math.max(dy, 0));
  const inDist = Math.min(Math.max(dx, dy), 0);
  return outDist + inDist - r;
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function blendOver(dst, sr, sg, sb, sa) {
  const alpha = Math.max(0, Math.min(1, sa));
  const inv = 1 - alpha;
  dst[0] = sr * alpha + dst[0] * inv;
  dst[1] = sg * alpha + dst[1] * inv;
  dst[2] = sb * alpha + dst[2] * inv;
  dst[3] = alpha + dst[3] * inv;
}

function sampleIconColor(nx, ny) {
  // Coordinates in 0..128 virtual canvas
  const x = nx * 128;
  const y = ny * 128;
  const px = [0, 0, 0, 0];

  const bgDist = sdfRoundedRect(x, y, 4, 4, 120, 120, 28);
  if (bgDist <= 0.8) {
    const cov = Math.max(0, Math.min(1, 0.5 - bgDist));
    const t = Math.max(0, Math.min(1, (x + y) / 256));
    // Gradient #34d399 -> #0d9488
    blendOver(px, lerp(52, 13, t), lerp(211, 148, t), lerp(153, 136, t), cov);
  }

  // Stylized typographic bars representing Matn ("متن")
  const bars = [
    { x: 28, y: 34, w: 72, h: 12, r: 6, a: 1.0 },
    { x: 42, y: 56, w: 58, h: 12, r: 6, a: 0.88 },
    { x: 28, y: 78, w: 44, h: 12, r: 6, a: 0.78 },
  ];
  for (const bar of bars) {
    const d = sdfRoundedRect(x, y, bar.x, bar.y, bar.w, bar.h, bar.r);
    if (d <= 0.8) {
      const cov = Math.max(0, Math.min(1, 0.5 - d)) * bar.a;
      blendOver(px, 2, 44, 34, cov); // #022c22
    }
  }

  // Accent dot (#ecfdf5)
  const dotDist = Math.hypot(x - 88, y - 84) - 9;
  if (dotDist <= 0.8) {
    const cov = Math.max(0, Math.min(1, 0.5 - dotDist));
    blendOver(px, 236, 253, 245, cov);
  }

  return px;
}

function generateIconPng(size) {
  const ss = size <= 32 ? 4 : 2;
  const rgba = Buffer.alloc(size * size * 4);
  const invSamples = 1 / (ss * ss);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const sample = sampleIconColor((x + (sx + 0.5) / ss) / size, (y + (sy + 0.5) / ss) / size);
          r += sample[0];
          g += sample[1];
          b += sample[2];
          a += sample[3];
        }
      }
      const idx = (y * size + x) * 4;
      const avgA = a * invSamples;
      if (avgA > 0) {
        rgba[idx] = Math.round(Math.min(255, r * invSamples / avgA));
        rgba[idx + 1] = Math.round(Math.min(255, g * invSamples / avgA));
        rgba[idx + 2] = Math.round(Math.min(255, b * invSamples / avgA));
        rgba[idx + 3] = Math.round(Math.min(255, avgA * 255));
      }
    }
  }

  const outPath = path.join(ICONS_OUT, `icon-${size}.png`);
  fs.writeFileSync(outPath, encodePng(size, size, rgba));
  console.log(`[icons] Generated icon-${size}.png`);
}

for (const size of [16, 32, 48, 128]) {
  generateIconPng(size);
}

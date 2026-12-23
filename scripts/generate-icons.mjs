import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const SIZES = [16, 32, 48, 128];
const OUT_DIR = path.resolve(process.cwd(), 'public', 'icons');

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const crcVal = crc32(Buffer.concat([typeBuf, data]));
  crcBuf.writeUInt32BE(crcVal, 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function roundedRectSDF(x, y, cx, cy, hw, hh, r) {
  const qx = Math.abs(x - cx) - hw + r;
  const qy = Math.abs(y - cy) - hh + r;
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return out + inside - r;
}

function blendPixel(rgba, idx, r, g, b, a) {
  const alpha = clamp01(a);
  if (alpha <= 0) return;
  const dr = rgba[idx];
  const dg = rgba[idx + 1];
  const db = rgba[idx + 2];
  const da = rgba[idx + 3] / 255;
  const outA = alpha + da * (1 - alpha);
  if (outA <= 0) return;
  rgba[idx] = Math.round((r * alpha + dr * da * (1 - alpha)) / outA);
  rgba[idx + 1] = Math.round((g * alpha + dg * da * (1 - alpha)) / outA);
  rgba[idx + 2] = Math.round((b * alpha + db * da * (1 - alpha)) / outA);
  rgba[idx + 3] = Math.round(outA * 255);
}

function generateIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const aa = 1.0 / size;

  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      const u = (px + 0.5) / size;
      const v = (py + 0.5) / size;
      const idx = (py * size + px) * 4;

      // Outer rounded square background with indigo -> violet gradient
      const bgDist = roundedRectSDF(u, v, 0.5, 0.5, 0.48, 0.48, 0.22);
      const bgAlpha = clamp01(0.5 - bgDist / (aa * 1.4));
      if (bgAlpha > 0) {
        const t = clamp01((u + v) * 0.5);
        const r = Math.round(79 * (1 - t) + 67 * t); // #4f46e5 -> #4338ca
        const g = Math.round(70 * (1 - t) + 56 * t);
        const b = Math.round(229 * (1 - t) + 202 * t);
        blendPixel(rgba, idx, r, g, b, bgAlpha);
      }

      // Inner shield / redaction mask emblem (white)
      // Upper bar representing redacted text line 1
      const bar1 = roundedRectSDF(u, v, 0.43, 0.34, 0.23, 0.065, 0.045);
      const bar1Alpha = clamp01(0.5 - bar1 / (aa * 1.2));
      blendPixel(rgba, idx, 255, 255, 255, bar1Alpha * 0.96);

      // Middle redacted strip (translucent soft indigo-white pill)
      const bar2 = roundedRectSDF(u, v, 0.5, 0.52, 0.30, 0.075, 0.048);
      const bar2Alpha = clamp01(0.5 - bar2 / (aa * 1.2));
      blendPixel(rgba, idx, 224, 231, 255, bar2Alpha * 0.95);

      // Diagonal shield slash inside middle strip (mask motif)
      const slashDist = Math.abs((u - 0.5) * 0.7 + (v - 0.52) * 0.7);
      const slashMask = roundedRectSDF(u, v, 0.5, 0.52, 0.24, 0.055, 0.03);
      if (slashMask < 0) {
        const sAlpha = clamp01(1 - Math.abs(((u * 12 + v * 0) % 1) - 0.5) * 1.2);
        if (sAlpha > 0.4 && slashDist < 0.28) {
          // Subtle alternating privacy stripes
          const stripe = Math.floor((u + v * 0.6) * 10) % 2 === 0;
          if (stripe) {
            blendPixel(rgba, idx, 79, 70, 229, 0.28);
          }
        }
      }

      // Lower shorter text bar
      const bar3 = roundedRectSDF(u, v, 0.39, 0.70, 0.19, 0.06, 0.042);
      const bar3Alpha = clamp01(0.5 - bar3 / (aa * 1.2));
      blendPixel(rgba, idx, 255, 255, 255, bar3Alpha * 0.9);

      // Accent recording dot / privacy badge at bottom-right
      const dotDist = Math.hypot(u - 0.72, v - 0.70) - 0.105;
      const dotRingAlpha = clamp01(0.5 - (dotDist - 0.03) / (aa * 1.2));
      if (dotRingAlpha > 0) {
        blendPixel(rgba, idx, 67, 56, 202, dotRingAlpha);
      }
      const dotAlpha = clamp01(0.5 - dotDist / (aa * 1.2));
      if (dotAlpha > 0) {
        blendPixel(rgba, idx, 52, 211, 153, dotAlpha); // emerald #34d399
      }
    }
  }

  return encodePNG(size, size, rgba);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  const png = generateIcon(size);
  const target = path.join(OUT_DIR, `icon-${size}.png`);
  fs.writeFileSync(target, png);
  console.log(`Generated ${target} (${png.length} bytes)`);
}

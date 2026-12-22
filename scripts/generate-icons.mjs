/**
 * Pure Node.js PNG icon generator for ClickGravity (zero external dependencies).
 * Renders Logo #3 ("CG Monogram") in 16x16, 48x48, and 128x128 RGBA PNGs
 * for both offline and online (-on) states using 4x4 subpixel supersampling.
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, "..", "extension", "icons");

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n += 1) {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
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
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const mix = (a, b, t) => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

function blendOver(dst, src, alpha) {
  const a = clamp(alpha);
  if (a <= 0) return dst;
  return [
    dst[0] * (1 - a) + src[0] * a,
    dst[1] * (1 - a) + src[1] * a,
    dst[2] * (1 - a) + src[2] * a,
  ];
}

// Signed distance to rounded rectangle centered at (cx, cy) with half-sizes (hx, hy) and radius r
function sdRoundedBox(x, y, cx, cy, hx, hy, r) {
  const qx = Math.abs(x - cx) - hx + r;
  const qy = Math.abs(y - cy) - hy + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

// Distance from point (x, y) to line segment (ax, ay)-(bx, by)
function distToSegment(x, y, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(x - ax, y - ay);
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / l2);
  return Math.hypot(x - (ax + t * dx), y - (ay + t * dy));
}

// Signed distance to closed polygon (negative inside, positive outside)
function sdPolygon(x, y, pts) {
  let d = Infinity;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    const segD = distToSegment(x, y, xj, yj, xi, yi);
    if (segD < d) d = segD;
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside ? -d : d;
}

// Signed distance to circular arc centered at (cx, cy), radius R,
// spanning angles from startAngle to endAngle (counter-clockwise), round caps
function sdOpenArcStroke(x, y, cx, cy, R, halfThickness, openHalfAngle) {
  const dx = x - cx;
  const dy = y - cy;
  const ang = Math.atan2(dy, dx);
  let distCenter;
  if (Math.abs(ang) >= openHalfAngle) {
    distCenter = Math.abs(Math.hypot(dx, dy) - R);
  } else {
    const ex = cx + Math.cos(openHalfAngle) * R;
    const ey1 = cy + Math.sin(openHalfAngle) * R;
    const ey2 = cy - Math.sin(openHalfAngle) * R;
    distCenter = Math.min(Math.hypot(x - ex, y - ey1), Math.hypot(x - ex, y - ey2));
  }
  return distCenter - halfThickness;
}

// Logo #3: "CG Monogram" — bold geometric white C with cursor arrow forming G crossbar
const CURSOR_POLY = [
  [58, 56],
  [104, 72],
  [82, 80],
  [74, 102],
];

function sampleIcon(x, y, size, online) {
  const isSmall = size <= 16;
  const pxScale = 128 / size;
  const aa = 0.72 * pxScale;

  // Rounded squircle tile
  const tileD = sdRoundedBox(x, y, 64, 64, 58, 58, 30);
  const tileAlpha = 1 - smoothstep(-aa, aa, tileD);
  if (tileAlpha <= 0) return [0, 0, 0, 0];

  const gradT = clamp((y - 8) / 112);
  let col = mix([18, 22, 36], [9, 11, 18], gradT);

  // Subtle violet ambient glow behind the CG mark
  const glowDist = Math.hypot(x - 74, y - 70);
  const glowAmt = Math.exp(-(glowDist * glowDist) / (2 * 40 * 40)) * (online ? 0.34 : 0.16);
  col = blendOver(col, online ? [139, 92, 246] : [110, 96, 175], glowAmt);

  // Violet rim stroke inside the squircle edge
  const rimWidth = isSmall ? 5.2 : 3.2;
  const rimMask = smoothstep(-rimWidth - aa, -rimWidth + aa, tileD);
  const rimCol = online ? [139, 92, 246] : [92, 86, 148];
  col = blendOver(col, rimCol, rimMask * (online ? 0.78 : 0.55));

  // Bold geometric white C arc with round caps
  const arcHalfThick = isSmall ? 7.6 : 6.2;
  const arcD = sdOpenArcStroke(x, y, 62, 64, 34, arcHalfThick, 0.76);
  const arcAlpha = 1 - smoothstep(-aa, aa, arcD);
  const cColor = online ? [248, 250, 252] : [218, 224, 238];
  col = blendOver(col, cColor, arcAlpha);

  // Cursor arrow forming G crossbar
  const arrowD = sdPolygon(x, y, CURSOR_POLY);
  const outlineHalf = isSmall ? 3.2 : 2.3;
  const strokeAlpha = 1 - smoothstep(outlineHalf - aa, outlineHalf + aa, arrowD);
  const fillAlpha = 1 - smoothstep(-aa, aa, arrowD);

  // Subtle dark separation shadow behind cursor where it approaches C
  const shadowAlpha = (1 - smoothstep(outlineHalf, outlineHalf + 5.5, arrowD)) * 0.45;
  col = blendOver(col, [9, 11, 18], shadowAlpha);

  const arrowFill = online ? [139, 92, 246] : [116, 102, 188];
  const arrowStroke = online ? [52, 211, 153] : [167, 139, 250];
  col = blendOver(col, arrowStroke, strokeAlpha);
  col = blendOver(col, arrowFill, fillAlpha);

  // Subtle crisp top-edge sheen inside tile
  const sheen = (1 - smoothstep(0, 2.5, y - 8)) * (1 - smoothstep(-aa, aa, tileD)) * 0.1;
  col = blendOver(col, [255, 255, 255], sheen);

  // Online mint status dot (top-right corner)
  if (online) {
    const dotCx = isSmall ? 102 : 100;
    const dotCy = isSmall ? 26 : 28;
    const dotR = isSmall ? 11.5 : 9.0;
    const cutoutR = dotR + (isSmall ? 4.2 : 3.6);
    const dDot = Math.hypot(x - dotCx, y - dotCy);
    const cutAlpha = 1 - smoothstep(cutoutR - aa, cutoutR + aa, dDot);
    const dotAlpha = 1 - smoothstep(dotR - aa, dotR + aa, dDot);
    col = blendOver(col, [11, 13, 20], cutAlpha);
    col = blendOver(col, [52, 211, 153], dotAlpha);
  }

  return [
    Math.round(clamp(col[0], 0, 255)),
    Math.round(clamp(col[1], 0, 255)),
    Math.round(clamp(col[2], 0, 255)),
    Math.round(clamp(tileAlpha * 255, 0, 255)),
  ];
}

function renderIcon(size, online) {
  const samples = 4;
  const rgba = Buffer.alloc(size * size * 4);
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const ux = ((px + (sx + 0.5) / samples) / size) * 128;
          const uy = ((py + (sy + 0.5) / samples) / size) * 128;
          const [sr, sg, sb, sa] = sampleIcon(ux, uy, size, online);
          r += sr * sa;
          g += sg * sa;
          b += sb * sa;
          a += sa;
        }
      }
      const total = samples * samples;
      const outA = a / total;
      const idx = (py * size + px) * 4;
      if (outA > 0) {
        rgba[idx] = Math.round(r / a);
        rgba[idx + 1] = Math.round(g / a);
        rgba[idx + 2] = Math.round(b / a);
        rgba[idx + 3] = Math.round(outA);
      }
    }
  }
  return encodePng(size, size, rgba);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const size of [16, 48, 128]) {
  fs.writeFileSync(path.join(OUT_DIR, `icon-${size}.png`), renderIcon(size, false));
  fs.writeFileSync(path.join(OUT_DIR, `icon-${size}-on.png`), renderIcon(size, true));
}
console.log(`Generated 6 ClickGravity CG Monogram PNG icons in ${OUT_DIR}`);

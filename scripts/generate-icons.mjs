/**
 * Pure Node.js PNG icon generator (zero external dependencies).
 * Renders 16x16, 48x48, and 128x128 RGBA PNG icons from hand-drawn contours.
 * Subpixel sampling keeps the curved tile and emblem crisp.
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

function clamp(value) {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(start, end, value) {
  const t = clamp((value - start) / (end - start));
  return t * t * (3 - 2 * t);
}

function mix(from, to, amount) {
  return [
    from[0] + (to[0] - from[0]) * amount,
    from[1] + (to[1] - from[1]) * amount,
    from[2] + (to[2] - from[2]) * amount,
  ];
}

const OBSIDIAN = [17, 22, 34]; // #111622
const NIGHT = [10, 13, 23];
const RIM = [48, 54, 74]; // #30364a
const RIM_LIGHT = [85, 91, 113]; // #555b71
const INDIGO = [79, 70, 217]; // #4f46d9
const LAVENDER = [167, 162, 255]; // #a7a2ff
const ICE = [240, 245, 255];
const SHADOW = [26, 24, 76];
const EMERALD = [144, 230, 208];

// Closed cubic contours in a shared 100-unit view box. The arch broadens
// into two rounded feet, and the tilted ribbon joins them behind the face.
function cubicOutline(start, curves) {
  const edges = [];
  let [x0, y0] = start;
  for (const [x1, y1, x2, y2, x3, y3] of curves) {
    let ax = x0;
    let ay = y0;
    for (let i = 1; i <= 12; i += 1) {
      const t = i / 12;
      const s = 1 - t;
      const bx = s ** 3 * x0 + 3 * s * s * t * x1 + 3 * s * t * t * x2 + t ** 3 * x3;
      const by = s ** 3 * y0 + 3 * s * s * t * y1 + 3 * s * t * t * y2 + t ** 3 * y3;
      const dx = bx - ax;
      const dy = by - ay;
      edges.push({ ax, ay, by, dx, dy, inverseLengthSquared: 1 / (dx * dx + dy * dy) });
      ax = bx;
      ay = by;
    }
    x0 = x3;
    y0 = y3;
  }
  return edges;
}

const ARCH = cubicOutline([16, 70], [
  [23, 50, 34, 29, 44, 19],
  [47, 16, 52, 16, 56, 20],
  [68, 31, 78, 50, 83, 69],
  [85, 75, 82, 78, 77, 77],
  [72, 76, 69, 73, 68, 68],
  [64, 55, 57, 44, 51, 36],
  [50, 35, 49, 35, 48, 37],
  [40, 47, 33, 60, 27, 73],
  [25, 78, 17, 79, 16, 74],
  [15.5, 73, 15.5, 72, 16, 70],
]);
const CROSSBAR = cubicOutline([24, 64], [
  [39, 59, 51, 54, 65, 53],
  [69, 53, 71, 56, 71, 59],
  [54, 60, 42, 67, 26, 71],
  [23, 72, 22, 67, 24, 64],
]);
const ORBIT = cubicOutline([14, 70], [
  [12, 82, 33, 90, 58, 85],
  [75, 82, 88, 73, 90, 64],
  [87, 71, 73, 78, 57, 81],
  [37, 86, 17, 81, 14, 70],
]);

function sampleOutline(x, y, edges) {
  let inside = false;
  let distanceSquared = Infinity;
  let nearestX = 0;
  let nearestY = 0;
  for (const { ax, ay, by, dx, dy, inverseLengthSquared } of edges) {
    if ((ay > y) !== (by > y) && x < ax + dx * (y - ay) / dy) {
      inside = !inside;
    }
    const offsetX = x - ax;
    const offsetY = y - ay;
    const t = clamp((offsetX * dx + offsetY * dy) * inverseLengthSquared);
    const edgeX = offsetX - t * dx;
    const edgeY = offsetY - t * dy;
    const d2 = edgeX * edgeX + edgeY * edgeY;
    if (d2 < distanceSquared) {
      distanceSquared = d2;
      nearestX = edgeX;
      nearestY = edgeY;
    }
  }
  const distance = Math.sqrt(distanceSquared);
  const light = clamp((0.6 * nearestX + 0.8 * nearestY) / Math.max(distance, 0.001));
  return { inside, distance, light };
}

function sampleTile(x, y, compact, rimWidth) {
  const radius = compact ? 49 : 48;
  const inset = radius - Math.sqrt(Math.sqrt((x - 50) ** 4 + (y - 50) ** 4));
  if (inset < 0) return null;

  if (inset < rimWidth) {
    const light = smoothstep(125, 57, x * 0.56 + y);
    return mix(RIM, RIM_LIGHT, light * (compact ? 0.45 : 0.9));
  }
  if (compact) return OBSIDIAN;

  const light = Math.exp(-(((x - 38) / 43) ** 2 + ((y - 27) / 48) ** 2));
  const base = mix(NIGHT, OBSIDIAN, smoothstep(102, 31, y));
  return mix(base, RIM, light * 0.48);
}

function archColor(x, y, edge, compact) {
  const elevation = smoothstep(77, 20, y);
  if (compact) {
    const body = mix(LAVENDER, ICE, 0.15 + elevation * 0.52);
    return mix(body, INDIGO, smoothstep(52, 83, x) * 0.23);
  }

  const reflection = Math.exp(-(((x + y * 0.47 - 59) / 16) ** 2));
  const face = mix(INDIGO, LAVENDER, 0.25 + elevation * 0.47 + reflection * 0.21);
  const polished = mix(face, ICE, reflection * (0.3 + elevation * 0.36));
  // The upper-left edges catch the light while the opposite bevel stays indigo.
  const bevel = 1 - smoothstep(0.35, 2.8, edge.distance);
  const edgeColor = mix(INDIGO, ICE, 0.17 + edge.light * 0.83);
  return mix(polished, edgeColor, bevel * 0.76);
}

function sampleIcon(x, y, compact, rimWidth) {
  let color = sampleTile(x, y, compact, rimWidth);
  if (!color) return null;

  if (compact) {
    // Center the emblem at toolbar size, where it carries the icon on its own.
    y -= 3;
  } else {
    const contactShadow = Math.exp(-(((x - 51) / 31) ** 2 + ((y - 87) / 4.5) ** 2));
    color = mix(color, NIGHT, contactShadow * 0.8);

    if (y > 63 && y < 88 && x > 12 && x < 91 && sampleOutline(x, y, ORBIT).inside) {
      const orbitLight = smoothstep(15, 79, x);
      color = mix(RIM, LAVENDER, 0.32 + orbitLight * 0.6);
    }
    const spark = Math.hypot(x - 89.5, y - 64.5);
    if (spark < 1.65) {
      color = mix(EMERALD, ICE, 0.6 * (1 - smoothstep(0, 1.65, spark)));
    }
  }

  if (x < 14 || x > 88 || y < 16 || y > 82) return color;

  const arch = sampleOutline(x, y, ARCH);
  if (arch.inside) return archColor(x, y, arch, compact);

  if (!compact && sampleOutline(x - 1.8, y - 2.6, ARCH).inside) {
    color = mix(SHADOW, INDIGO, 0.42);
  }

  if (y >= 52 && y < 72 && x >= 22 && x <= 72) {
    const ribbon = sampleOutline(x, y, CROSSBAR);
    if (ribbon.inside) {
      const face = mix(compact ? LAVENDER : INDIGO, LAVENDER, smoothstep(25, 62, x));
      const edge = (1 - smoothstep(0.1, 1.15, ribbon.distance)) * ribbon.light;
      color = mix(face, ICE, compact ? 0.23 : 0.15 + edge * 0.5);
    }
  }

  return color;
}

function sampleOnlineDot(x, y, compact) {
  const cx = compact ? 79 : 80;
  const cy = compact ? 79 : 80;
  const dotR = compact ? 13 : 11;
  const ringR = compact ? 18.5 : 15.8;
  const d = Math.hypot(x - cx, y - cy);
  if (d > ringR) return null;
  if (d > dotR) return [11, 16, 27]; // Crisp obsidian cutout ring
  // Luminous Aurora Violet (#7c3aed -> #818cf8 -> #c4b5fd -> soft specular white)
  const dx = (x - cx) / dotR;
  const dy = (y - cy) / dotR;
  const gradT = clamp(0.5 - dx * 0.42 - dy * 0.48, 0, 1);
  let col = mix([124, 58, 237], [167, 139, 250], gradT);
  const spec = Math.exp(-((dx + 0.34) ** 2 + (dy + 0.34) ** 2) * 5.2);
  col = mix(col, [245, 243, 255], clamp(spec * 0.85, 0, 0.88));
  return col;
}

function renderIcon(size, { onlineDot = false } = {}) {
  const rgba = Buffer.alloc(size * size * 4);
  const compact = size === 16;
  const samples = compact ? 8 : 4;
  const rimWidth = compact ? 3.75 : Math.max(0.95, 62 / size);
  const step = 100 / size;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let red = 0;
      let green = 0;
      let blue = 0;
      let coverage = 0;

      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const fx = (x + (sx + 0.5) / samples) * step;
          const fy = (y + (sy + 0.5) / samples) * step;
          const color = (onlineDot && sampleOnlineDot(fx, fy, compact)) || sampleIcon(fx, fy, compact, rimWidth);
          if (!color) continue;
          red += color[0];
          green += color[1];
          blue += color[2];
          coverage += 1;
        }
      }

      // Average the covered samples for straight RGB and store coverage as alpha.
      if (coverage === 0) continue;
      const index = (y * size + x) * 4;
      rgba[index] = Math.round(red / coverage);
      rgba[index + 1] = Math.round(green / coverage);
      rgba[index + 2] = Math.round(blue / coverage);
      rgba[index + 3] = Math.round(255 * coverage / (samples * samples));
    }
  }
  return encodePng(size, size, rgba);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const size of [16, 48, 128]) {
  const outPath = path.join(OUT_DIR, `icon-${size}.png`);
  const png = renderIcon(size);
  fs.writeFileSync(outPath, png);
  console.log(`Generated ${outPath} (${size}x${size}, ${png.length} bytes)`);

  const onPath = path.join(OUT_DIR, `icon-${size}-on.png`);
  const onPng = renderIcon(size, { onlineDot: true });
  fs.writeFileSync(onPath, onPng);
  console.log(`Generated ${onPath} (${size}x${size}, ${onPng.length} bytes)`);
}

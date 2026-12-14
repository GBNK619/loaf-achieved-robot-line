// Loaf Achieved: a flour-dusted robot hoists its first sourdough.
// Deterministic procedural picture, Node only, no dependencies.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;
type Color = [number, number, number];
const pixels = new Uint8Array(W * H * 3);

let seed = 20261214;
function rand(): number {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
function clamp(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}
function mix(a: Color, b: Color, t: number): Color {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
}
function setPx(x: number, y: number, c: Color, alpha = 1): void {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H || alpha <= 0) return;
  const i = (yi * W + xi) * 3;
  const a = alpha > 1 ? 1 : alpha;
  pixels[i] = clamp(pixels[i] * (1 - a) + c[0] * a);
  pixels[i + 1] = clamp(pixels[i + 1] * (1 - a) + c[1] * a);
  pixels[i + 2] = clamp(pixels[i + 2] * (1 - a) + c[2] * a);
}
function fillRect(x: number, y: number, w: number, h: number, c: Color, alpha = 1): void {
  for (let yy = Math.floor(y); yy < y + h; yy++)
    for (let xx = Math.floor(x); xx < x + w; xx++) setPx(xx, yy, c, alpha);
}
function fillEllipse(cx: number, cy: number, rx: number, ry: number, c: Color, alpha = 1): void {
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) setPx(x, y, c, alpha);
    }
}
function fillCircle(cx: number, cy: number, r: number, c: Color, alpha = 1): void {
  fillEllipse(cx, cy, r, r, c, alpha);
}
function roundedRect(x: number, y: number, w: number, h: number, r: number, c: Color, alpha = 1): void {
  for (let yy = Math.floor(y); yy < y + h; yy++)
    for (let xx = Math.floor(x); xx < x + w; xx++) {
      const qx = Math.max(x + r - xx, 0, xx - (x + w - r - 1));
      const qy = Math.max(y + r - yy, 0, yy - (y + h - r - 1));
      if (qx * qx + qy * qy <= r * r) setPx(xx, yy, c, alpha);
    }
}
function thickLine(x1: number, y1: number, x2: number, y2: number, width: number, c: Color, alpha = 1): void {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(1, Math.ceil(dist));
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    fillCircle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, width / 2, c, alpha);
  }
}
function polygon(points: Array<[number, number]>, c: Color, alpha = 1): void {
  let minX = W, maxX = 0, minY = H, maxY = 0;
  for (const [x, y] of points) {
    minX = Math.min(minX, x); maxX = Math.max(maxX, x);
    minY = Math.min(minY, y); maxY = Math.max(maxY, y);
  }
  for (let y = Math.floor(minY); y <= maxY; y++)
    for (let x = Math.floor(minX); x <= maxX; x++) {
      let inside = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [xi, yi] = points[i];
        const [xj, yj] = points[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) setPx(x, y, c, alpha);
    }
}
function glow(cx: number, cy: number, r: number, c: Color, maxAlpha: number): void {
  for (let y = Math.floor(cy - r); y <= cy + r; y++)
    for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const d = Math.hypot(x - cx, y - cy) / r;
      if (d < 1) setPx(x, y, c, maxAlpha * (1 - d) * (1 - d));
    }
}
function arc(cx: number, cy: number, r: number, a0: number, a1: number, width: number, c: Color, alpha = 1): void {
  const steps = 60;
  let px = cx + Math.cos(a0) * r;
  let py = cy + Math.sin(a0) * r;
  for (let s = 1; s <= steps; s++) {
    const a = a0 + ((a1 - a0) * s) / steps;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    thickLine(px, py, x, y, width, c, alpha);
    px = x; py = y;
  }
}

// ---------- warm kitchen ----------
for (let y = 0; y < H; y++) {
  const c = mix([255, 238, 208], [248, 196, 152], Math.min(1, y / 720));
  fillRect(0, y, W, 1, c);
}
glow(175, 165, 360, [255, 255, 232], 0.55);
roundedRect(58, 62, 218, 272, 18, [255, 250, 226], 0.5);
thickLine(167, 66, 167, 330, 10, [176, 124, 82], 0.55);
thickLine(62, 198, 272, 198, 10, [176, 124, 82], 0.55);
roundedRect(48, 52, 238, 292, 20, [176, 124, 82], 0.18);

// shelves with muted jars, kept to the corners
function jar(x: number, y: number, w: number, h: number, c: Color): void {
  roundedRect(x, y, w, h, 12, c, 0.82);
  fillRect(x + 4, y - 10, w - 8, 12, [120, 82, 54], 0.9);
  fillRect(x + 9, y + 14, 9, h - 30, [255, 255, 255], 0.28);
}
fillRect(36, 392, 252, 18, [150, 98, 60]);
jar(58, 318, 52, 74, [112, 164, 156]);
jar(126, 300, 62, 92, [226, 150, 112]);
jar(204, 330, 48, 62, [238, 214, 166]);
fillRect(748, 318, 240, 18, [150, 98, 60]);
jar(772, 248, 54, 70, [238, 214, 166]);
jar(842, 232, 62, 86, [112, 164, 156]);
jar(918, 258, 50, 60, [226, 150, 112]);

// hanging lamp, upper right
glow(884, 150, 230, [255, 214, 140], 0.5);
thickLine(884, 0, 884, 92, 7, [110, 76, 50]);
polygon([[824, 158], [944, 158], [908, 92], [860, 92]], [66, 132, 130]);
fillEllipse(884, 164, 34, 22, [255, 220, 150]);
fillCircle(884, 166, 17, [255, 240, 190]);

// wooden counter across the bottom third
for (let y = 706; y < H; y++) {
  const c = mix([196, 132, 80], [138, 86, 50], (y - 706) / (H - 706));
  fillRect(0, y, W, 1, c);
}
fillRect(0, 700, W, 14, [226, 168, 108]);
for (const y of [772, 842, 912, 978]) fillRect(0, y, W, 5, [105, 64, 38], 0.45);
for (let i = 0; i < 7; i++) fillRect(90 + i * 145 + (i % 2) * 40, 714, 5, 62, [105, 64, 38], 0.3);
fillEllipse(512, 946, 252, 38, [70, 40, 24], 0.28);

// ---------- robot arms (behind head and torso) ----------
const metal: Color = [94, 140, 142];
const metalDark: Color = [58, 104, 108];
thickLine(408, 792, 338, 622, 70, metalDark);
thickLine(338, 622, 296, 448, 66, metalDark);
thickLine(616, 792, 688, 622, 70, metalDark);
thickLine(688, 622, 732, 448, 66, metalDark);
thickLine(408, 792, 338, 622, 56, [72, 158, 156]);
thickLine(338, 622, 296, 448, 52, [72, 158, 156]);
thickLine(616, 792, 688, 622, 56, [72, 158, 156]);
thickLine(688, 622, 732, 448, 52, [72, 158, 156]);
thickLine(396, 778, 330, 624, 14, [150, 216, 208], 0.55);
thickLine(330, 620, 292, 462, 12, [150, 216, 208], 0.55);
thickLine(628, 778, 696, 624, 14, [150, 216, 208], 0.55);
thickLine(696, 620, 736, 462, 12, [150, 216, 208], 0.55);
fillCircle(338, 622, 38, [240, 226, 198]);
fillCircle(688, 622, 38, [240, 226, 198]);
fillCircle(338, 622, 15, [232, 166, 76]);
fillCircle(688, 622, 15, [232, 166, 76]);

// antenna peeking out beside the board, warm bulb
thickLine(438, 478, 362, 398, 13, metalDark);
glow(352, 388, 62, [255, 205, 110], 0.65);
fillCircle(352, 388, 24, [255, 196, 92]);
fillCircle(344, 380, 8, [255, 244, 205]);

// ---------- the lopsided sourdough ----------
function loafMass(cx: number, cy: number, rx: number, ry: number, angle: number): void {
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const reach = Math.max(rx, ry) + 4;
  for (let y = Math.floor(cy - reach); y <= cy + reach; y++)
    for (let x = Math.floor(cx - reach); x <= cx + reach; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const u = dx * cosA + dy * sinA;
      const v = -dx * sinA + dy * cosA;
      const q = (u / rx) * (u / rx) + (v / ry) * (v / ry);
      if (q > 1) continue;
      const t = Math.min(1, Math.max(0, (v / ry + 1) / 2));
      let c = mix([232, 166, 84], [158, 92, 42], t);
      if (q > 0.72) c = mix(c, [104, 54, 24], Math.min(0.85, (q - 0.72) * 3.0));
      const hash = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      if (hash % 991 < 4) c = mix(c, [110, 60, 28], 0.55);
      if (hash % 887 < 3) c = mix(c, [255, 214, 150], 0.5);
      setPx(x, y, c);
    }
}
loafMass(382, 278, 178, 118, -0.12);
loafMass(692, 338, 176, 126, 0.16);
loafMass(518, 302, 302, 156, -0.07);
// scored slashes
for (const [x1, y1, x2, y2] of [[352, 232, 466, 288], [492, 210, 612, 268], [632, 244, 732, 302]] as Array<[number, number, number, number]>) {
  thickLine(x1, y1 + 7, x2, y2 + 7, 17, [146, 84, 38], 0.8);
  thickLine(x1, y1, x2, y2, 15, [255, 228, 182], 0.95);
}
// flour dusting on the crust: broad pale sourdough bloom across the top
fillEllipse(430, 194, 150, 42, [255, 250, 238], 0.72);
fillEllipse(620, 220, 118, 34, [255, 250, 238], 0.62);
fillEllipse(300, 262, 66, 26, [255, 250, 238], 0.5);
fillEllipse(512, 178, 110, 30, [255, 252, 244], 0.55);

// ---------- board the loaf is hoisted on ----------
roundedRect(202, 408, 624, 44, 20, [166, 105, 58]);
fillRect(222, 414, 584, 9, [214, 154, 92], 0.9);
thickLine(240, 434, 790, 434, 5, [118, 72, 40], 0.55);
thickLine(300, 444, 700, 444, 4, [118, 72, 40], 0.4);
// dark contact shadow where the loaf meets the board
fillEllipse(500, 416, 296, 17, [84, 46, 22], 0.42);
fillEllipse(500, 410, 250, 11, [64, 34, 16], 0.35);
// one modest sag drooping over the right edge of the board
loafMass(748, 428, 62, 76, 0.18);
fillEllipse(756, 496, 25, 21, [176, 104, 48]);
fillEllipse(738, 462, 22, 34, [232, 166, 84], 0.5);
// hands gripping under the board
fillCircle(296, 452, 34, [240, 226, 198]);
fillCircle(732, 452, 34, [240, 226, 198]);
for (const hx of [296, 732])
  for (let f = -1; f <= 1; f++) thickLine(hx + f * 15, 432, hx + f * 17, 458, 9, [214, 192, 158]);

// ---------- robot torso, apron, bow, feet ----------
fillEllipse(444, 942, 60, 24, metalDark);
fillEllipse(582, 942, 60, 24, metalDark);
roundedRect(382, 744, 260, 196, 56, [62, 145, 143]);
roundedRect(382, 744, 260, 60, 30, [86, 170, 164], 0.7);
roundedRect(428, 768, 168, 170, 38, [255, 250, 240]);
thickLine(452, 776, 486, 736, 13, [255, 250, 240]);
thickLine(572, 776, 540, 736, 13, [255, 250, 240]);
roundedRect(474, 856, 76, 58, 14, [238, 228, 208]);
fillRect(474, 856, 76, 8, [214, 198, 170]);
// flour handprints and splotches on the apron
function handprint(cx: number, cy: number, s: number): void {
  fillEllipse(cx, cy, 17 * s, 20 * s, [226, 212, 186], 0.95);
  for (let f = -2; f <= 2; f++)
    thickLine(cx + f * 9 * s, cy - 14 * s, cx + f * 12 * s, cy - (30 - Math.abs(f) * 4) * s, 8 * s, [226, 212, 186], 0.95);
}
handprint(478, 824, 0.9);
handprint(556, 796, 0.7);
fillEllipse(512, 902, 52, 20, [255, 255, 252], 0.75);
fillEllipse(402, 806, 26, 40, [255, 255, 252], 0.55);
fillEllipse(624, 830, 24, 38, [255, 255, 252], 0.55);
// teal bow at the neck
polygon([[512, 750], [452, 722], [452, 780]], [34, 110, 112]);
polygon([[512, 750], [572, 722], [572, 780]], [34, 110, 112]);
fillCircle(512, 750, 19, [24, 88, 92]);
fillCircle(505, 743, 6, [140, 220, 210], 0.8);

// ---------- robot head and hopeful face ----------
fillEllipse(512, 620, 208, 176, [64, 140, 140]);
fillEllipse(512, 612, 196, 166, [255, 243, 220]);
fillCircle(316, 618, 40, metalDark);
fillCircle(708, 618, 40, metalDark);
fillCircle(316, 618, 20, [232, 166, 76]);
fillCircle(708, 618, 20, [232, 166, 76]);
for (let i = 0; i < 10; i++) {
  const a = (i / 10) * Math.PI * 2 + 0.3;
  fillCircle(512 + Math.cos(a) * 186, 614 + Math.sin(a) * 156, 6, [176, 158, 128], 0.9);
}
roundedRect(362, 514, 300, 196, 72, [23, 58, 64]);
fillEllipse(448, 552, 96, 30, [140, 220, 210], 0.16);
// left eye: glowing amber squint of pride; right eye: wide and hopeful
glow(452, 608, 58, [255, 190, 90], 0.55);
arc(452, 618, 36, Math.PI * 1.08, Math.PI * 1.92, 15, [255, 196, 92]);
fillEllipse(580, 600, 31, 40, [255, 252, 244]);
fillCircle(580, 604, 21, [245, 170, 70]);
fillCircle(580, 606, 11, [28, 34, 38]);
fillCircle(588, 592, 6, [255, 255, 255]);
arc(452, 566, 34, Math.PI * 1.15, Math.PI * 1.8, 9, [255, 214, 150], 0.85);
arc(580, 548, 32, Math.PI * 1.15, Math.PI * 1.85, 9, [255, 214, 150], 0.85);
// small open proud smile
fillEllipse(512, 672, 36, 27, [112, 44, 40]);
fillRect(468, 640, 88, 24, [23, 58, 64]);
fillEllipse(512, 684, 22, 12, [240, 130, 130]);
arc(512, 656, 38, Math.PI * 0.12, Math.PI * 0.88, 9, [255, 214, 150]);
// rosy cheeks and flour dust on head and face edge
fillEllipse(402, 664, 30, 18, [248, 150, 140], 0.65);
fillEllipse(624, 664, 30, 18, [248, 150, 140], 0.65);
fillEllipse(428, 462, 92, 30, [255, 255, 252], 0.85);
fillEllipse(596, 466, 74, 26, [255, 255, 252], 0.8);
fillEllipse(344, 540, 34, 62, [255, 255, 252], 0.6);
fillEllipse(682, 556, 30, 54, [255, 255, 252], 0.55);
fillEllipse(392, 700, 44, 20, [255, 255, 252], 0.45);
fillEllipse(640, 702, 40, 18, [255, 255, 252], 0.45);

// ---------- steam curls rising off the loaf ----------
for (const baseX of [398, 522, 646]) {
  for (let s = 0; s < 26; s++) {
    const t = s / 25;
    const x = baseX + Math.sin(t * Math.PI * 2.2 + baseX) * 26 * t;
    const y = 168 - t * 118;
    fillCircle(x, y, 9 + t * 13, [255, 252, 246], 0.34 * (1 - t * 0.65));
  }
}

// ---------- flour cloud puffs: the punchline in the air ----------
for (let i = 0; i < 26; i++) {
  const a = rand() * Math.PI * 2;
  const ring = 1.02 + rand() * 0.34;
  const x = 512 + Math.cos(a) * 340 * ring;
  const y = 560 + Math.sin(a) * 310 * ring;
  fillCircle(x, y, 5 + rand() * 13, [255, 255, 252], 0.04 + rand() * 0.07);
}
for (let i = 0; i < 55; i++) {
  const x = 120 + rand() * 790;
  const y = 720 + rand() * 250;
  fillCircle(x, y, 1.5 + rand() * 3.5, [255, 255, 252], 0.18 + rand() * 0.25);
}
fillEllipse(272, 490, 52, 20, [255, 255, 252], 0.18);
fillEllipse(752, 496, 54, 21, [255, 255, 252], 0.16);
fillEllipse(512, 726, 170, 22, [255, 255, 252], 0.16);

// ---------- tipped flour sack with a white spill ----------
fillEllipse(268, 950, 150, 28, [255, 255, 252], 0.85);
fillEllipse(168, 876, 98, 80, [196, 154, 102]);
fillEllipse(150, 852, 74, 58, [214, 174, 120]);
fillEllipse(176, 802, 74, 30, [255, 252, 244]);
fillEllipse(176, 798, 52, 20, [255, 255, 255]);
thickLine(108, 830, 132, 922, 7, [150, 110, 66], 0.7);
thickLine(226, 826, 208, 924, 7, [150, 110, 66], 0.7);
roundedRect(128, 862, 84, 52, 10, [240, 226, 198]);
fillEllipse(170, 888, 24, 15, [214, 150, 84]);
thickLine(158, 874, 182, 902, 6, [160, 104, 54]);
thickLine(182, 874, 158, 902, 6, [160, 104, 54]);

// ---------- rolling pin and wheat stalks on the counter ----------
thickLine(786, 908, 946, 848, 40, [222, 178, 122]);
thickLine(786, 908, 946, 848, 16, [240, 202, 150], 0.8);
thickLine(752, 922, 790, 906, 17, [150, 98, 60]);
thickLine(942, 850, 980, 836, 17, [150, 98, 60]);
for (let s = 0; s < 3; s++) {
  const bx = 892 + s * 32;
  const lean = 18 - s * 16;
  thickLine(bx, 966, bx + lean, 826, 5, [178, 132, 62]);
  // angled kernels fanning up from the top of each stalk
  for (let g = 0; g < 6; g++) {
    const t = g / 5;
    const gy = 896 - t * 62;
    const gx = bx + lean * (966 - gy) / 140;
    const spread = 20 - t * 7;
    thickLine(gx, gy, gx - spread, gy - 24, 10, [232, 184, 96]);
    thickLine(gx, gy, gx + spread, gy - 24, 10, [222, 168, 80]);
    fillCircle(gx - spread, gy - 24, 5, [246, 206, 122]);
    fillCircle(gx + spread, gy - 24, 5, [238, 194, 108]);
  }
  thickLine(bx + lean, 842, bx + lean - 4, 806, 9, [238, 194, 108]);
}

// ---------- wooden caption sign with a tiny 5x7 bitmap font ----------
const FONT: Record<string, string[]> = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  D: ['11110', '10001', '10001', '10001', '10001', '10001', '11110'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['01110', '00100', '00100', '00100', '00100', '00100', '01110'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};
function drawCaption(text: string, cx: number, cy: number, scale: number): void {
  const advance = 5 * scale + 7;
  const totalW = text.length * advance - 7;
  let x = cx - totalW / 2;
  const y0 = cy - (7 * scale) / 2;
  for (const ch of text) {
    const glyph = FONT[ch] ?? FONT[' '];
    for (let row = 0; row < 7; row++)
      for (let col = 0; col < 5; col++)
        if (glyph[row][col] === '1')
          fillRect(x + col * scale, y0 + row * scale, scale, scale, [255, 240, 210]);
    x += advance;
  }
}
fillEllipse(512, 1012, 330, 20, [60, 34, 20], 0.35);
roundedRect(202, 930, 620, 76, 16, [92, 58, 36]);
roundedRect(214, 940, 596, 56, 12, [112, 72, 44]);
fillCircle(232, 968, 7, [214, 178, 128]);
fillCircle(792, 968, 7, [214, 178, 128]);
drawCaption('I AM A GRANDMOTHER NOW', 512, 968, 4);

// ---------- warm vignette to close the frame ----------
for (let y = 0; y < H; y++)
  for (let x = 0; x < W; x++) {
    const dx = (x - 512) / 640;
    const dy = (y - 512) / 640;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d > 0.78) setPx(x, y, [74, 42, 26], Math.min(0.42, (d - 0.78) * 0.85));
  }

// ---------- PNG encoder ----------
const crcTable = new Int32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}
const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 3 + 1)] = 0;
  Buffer.from(pixels.buffer, y * W * 3, W * 3).copy(raw, y * (W * 3 + 1) + 1);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 2; // truecolour RGB
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? join(dirname(fileURLToPath(import.meta.url)), 'out');
mkdirSync(outDir, { recursive: true });
const outPath = join(outDir, 'entry.png');
writeFileSync(outPath, png);

// ---------- validation: read back, signature, size gate ----------
const written = readFileSync(outPath);
const signature = [137, 80, 78, 71, 13, 10, 26, 10];
for (let i = 0; i < signature.length; i++) {
  if (written[i] !== signature[i]) throw new Error('entry.png is missing the PNG signature');
}
if (written.length > 1048576) {
  throw new Error(`entry.png is ${written.length} bytes, over the 1048576 byte limit`);
}
console.log(`entry.png written: ${written.length} bytes`);

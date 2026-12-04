// news-image-20261204 — "The World in One Day — Friday, 4 December 2026".
// A newspaper front page drawn from scratch in code: masthead, one lead story,
// five illustrated panels and an ALSO strip, all about Friday 4 December 2026.
// Node 22, standard library only, no network, deterministic: two runs write
// the same bytes. Run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const W = 1024;
const H = 1024;

// ---- palette: a printed broadsheet ----------------------------------------
const PAPER = [246, 241, 227];
const INK = [26, 26, 26];
const RED = [160, 30, 30];
const BLUE = [30, 74, 122];
const GREEN = [34, 96, 58];
const GOLD = [176, 132, 40];
const SKY = [178, 208, 224];
const GREY = [110, 110, 104];
const LIGHT = [232, 224, 205];

// ---- 5x7 bitmap font (uppercase, digits, punctuation) --------------------
// Each glyph is 7 rows of 5 bits, most significant bit on the left.
const FONT: Record<string, number[]> = {
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0f],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  '0': [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  '1': [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  '2': [0x0e, 0x11, 0x01, 0x06, 0x08, 0x10, 0x1f],
  '3': [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  '4': [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  '5': [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  '6': [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  '7': [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  '8': [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  '9': [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ' ': [0, 0, 0, 0, 0, 0, 0],
  '.': [0, 0, 0, 0, 0, 0x0c, 0x0c],
  ',': [0, 0, 0, 0, 0x0c, 0x04, 0x08],
  ':': [0, 0x0c, 0x0c, 0, 0x0c, 0x0c, 0],
  ';': [0, 0x0c, 0x0c, 0, 0x0c, 0x04, 0x08],
  "'": [0x04, 0x04, 0x08, 0, 0, 0, 0],
  '-': [0, 0, 0, 0x1f, 0, 0, 0],
  $: [0x04, 0x0f, 0x14, 0x0e, 0x05, 0x1e, 0x04],
  '%': [0x19, 0x19, 0x02, 0x04, 0x08, 0x13, 0x13],
  '(': [0x02, 0x04, 0x08, 0x08, 0x08, 0x04, 0x02],
  ')': [0x08, 0x04, 0x02, 0x02, 0x02, 0x04, 0x08],
  '/': [0x01, 0x01, 0x02, 0x04, 0x08, 0x10, 0x10],
  '&': [0x0c, 0x12, 0x14, 0x08, 0x15, 0x12, 0x0d],
  '+': [0, 0x04, 0x04, 0x1f, 0x04, 0x04, 0],
  '=': [0, 0, 0x1f, 0, 0x1f, 0, 0],
  '?': [0x0e, 0x11, 0x01, 0x02, 0x04, 0, 0x04],
  '!': [0x04, 0x04, 0x04, 0x04, 0x04, 0, 0x04],
  '"': [0x0a, 0x0a, 0x0a, 0, 0, 0, 0],
  '•': [0, 0x04, 0x0e, 0x0e, 0x0e, 0x04, 0],
};

// ---- canvas ----------------------------------------------------------------
const px = new Uint8Array(W * H * 3);
for (let i = 0; i < W * H; i++) {
  px[i * 3] = PAPER[0];
  px[i * 3 + 1] = PAPER[1];
  px[i * 3 + 2] = PAPER[2];
}
function set(x: number, y: number, c: number[]): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}
function rect(x: number, y: number, w: number, h: number, c: number[]): void {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c);
}
function hline(x: number, y: number, w: number, c: number[], t = 1): void {
  rect(x, y, w, t, c);
}
function vline(x: number, y: number, h: number, c: number[], t = 1): void {
  rect(x, y, t, h, c);
}
function line(x0: number, y0: number, x1: number, y1: number, c: number[]): void {
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0;
  let y = y0;
  for (;;) {
    set(x, y, c);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}
function disc(cx: number, cy: number, r: number, c: number[]): void {
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if ((x - cx) * (x - cx) + (y - cy) * (y - cy) <= r * r) set(x, y, c);
    }
  }
}
function triangle(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, c: number[]): void {
  const minX = Math.min(x0, x1, x2);
  const maxX = Math.max(x0, x1, x2);
  const minY = Math.min(y0, y1, y2);
  const maxY = Math.max(y0, y1, y2);
  const d = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number =>
    (cx - ax) * (by - ay) - (bx - ax) * (cy - ay);
  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const d0 = d(x0, y0, x1, y1, x, y);
      const d1 = d(x1, y1, x2, y2, x, y);
      const d2 = d(x2, y2, x0, y0, x, y);
      const neg = d0 < 0 || d1 < 0 || d2 < 0;
      const pos = d0 > 0 || d1 > 0 || d2 > 0;
      if (!(neg && pos)) set(x, y, c);
    }
  }
}

// ---- text ------------------------------------------------------------------
function textWidth(s: string, scale: number): number {
  return s.length * 6 * scale - scale;
}
function drawText(s: string, x: number, y: number, scale: number, c: number[]): void {
  const up = s.toUpperCase();
  for (let ci = 0; ci < up.length; ci++) {
    const g = FONT[up[ci]!] ?? FONT['?']!;
    for (let row = 0; row < 7; row++) {
      for (let col = 0; col < 5; col++) {
        if ((g[row]! >> (4 - col)) & 1) {
          rect(x + ci * 6 * scale + col * scale, y + row * scale, scale, scale, c);
        }
      }
    }
  }
}
function centerText(s: string, y: number, scale: number, c: number[]): void {
  drawText(s, Math.round((W - textWidth(s, scale)) / 2), y, scale, c);
}
function wrap(s: string, maxChars: number): string[] {
  const words = s.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if (cur === '') cur = w;
    else if (cur.length + 1 + w.length <= maxChars) cur += ' ' + w;
    else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur !== '') lines.push(cur);
  return lines;
}
function para(s: string, x: number, y: number, scale: number, maxChars: number, c: number[], gap = 3): number {
  const lines = wrap(s, maxChars);
  lines.forEach((ln, i) => drawText(ln, x, y + i * (7 * scale + gap), scale, c));
  return y + lines.length * (7 * scale + gap);
}

// ---- PNG encoder (zlib deflate, CRC32) --------------------------------------
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type: truecolour RGB
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---- illustrations ----------------------------------------------------------
function drawTrainHall(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, SKY);
  disc(x + w - 52, y + 34, 24, [240, 214, 130]); // sun
  // Great Hall silhouette, left
  rect(x + 16, y + h - 108, 150, 108, [122, 96, 78]);
  triangle(x + 8, y + h - 108, x + 91, y + h - 138, x + 174, y + h - 108, [96, 74, 58]);
  for (let i = 0; i < 5; i++) rect(x + 28 + i * 28, y + h - 96, 10, 84, [206, 188, 158]);
  rect(x + 16, y + h - 16, 150, 16, [96, 74, 58]);
  vline(x + 91, y + h - 166, 30, INK, 2);
  triangle(x + 91, y + h - 166, x + 91, y + h - 148, x + 116, y + h - 157, RED);
  // armoured train, right, green with red stripe
  const tx = x + 190;
  const ty = y + h - 92;
  rect(tx, ty, 200, 56, GREEN);
  rect(tx, ty + 22, 200, 8, RED);
  for (let i = 0; i < 4; i++) rect(tx + 14 + i * 46, ty + 8, 28, 12, [220, 232, 228]);
  disc(tx + 34, ty + 58, 12, INK);
  disc(tx + 100, ty + 58, 12, INK);
  disc(tx + 166, ty + 58, 12, INK);
  hline(x, y + h - 22, w, INK, 3);
  hline(x, y + h - 12, w, GREY, 2);
  drawText('BEIJING', tx + 58, ty + 38, 2, [255, 255, 255]);
}
function drawWheat(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [214, 186, 138]);
  disc(x + w - 30, y + 26, 18, [240, 214, 130]);
  for (let i = 0; i < 4; i++) {
    const sx = x + 24 + i * 26;
    vline(sx, y + 40, h - 52, [120, 92, 40], 3);
    for (let j = 0; j < 4; j++) line(sx - 8, y + 44 + j * 10, sx, y + 38 + j * 10, [150, 116, 44]);
    for (let j = 0; j < 4; j++) line(sx + 8, y + 44 + j * 10, sx, y + 38 + j * 10, [150, 116, 44]);
  }
  rect(x, y + h - 14, w, 14, [120, 92, 40]);
  drawText('$2.8BN', x + 14, y + h - 44, 3, RED);
}
function drawParliament(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [196, 214, 226]);
  // dome, drawn first so the columns show in front of it
  disc(x + w / 2, y + 56, 26, [120, 96, 70]);
  rect(x + w / 2 - 26, y + 56, 52, 10, [120, 96, 70]);
  rect(x + w / 2 - 2, y + 24, 4, 8, GOLD);
  disc(x + w / 2, y + 24, 4, GOLD);
  // columns and base
  rect(x + 34, y + 66, w - 68, 8, [232, 226, 210]);
  for (let i = 0; i < 5; i++) rect(x + 44 + i * 42, y + 74, 12, 34, [232, 226, 210]);
  rect(x + 24, y + 108, w - 48, 10, [96, 74, 58]);
  rect(x + 14, y + h - 22, w - 28, 22, [96, 74, 58]);
  drawText('177-65', x + 18, y + h - 20, 2, [255, 255, 255]);
}
function drawRocket(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [24, 32, 56]);
  for (let i = 0; i < 14; i++) {
    const sx = x + 12 + ((i * 53) % (w - 24));
    const sy = y + 10 + ((i * 37) % (h - 20));
    drawText('+', sx, sy, 1, [255, 255, 255]);
  }
  // rocket 1, rising
  const rx = x + w / 2 - 14;
  rect(rx, y + 22, 28, 62, [232, 232, 228]);
  triangle(rx, y + 22, rx + 28, y + 22, rx + 14, y + 2, RED);
  triangle(rx, y + 84, rx - 12, y + 100, rx, y + 78, RED);
  triangle(rx + 28, y + 84, rx + 40, y + 100, rx + 28, y + 78, RED);
  triangle(rx + 6, y + 84, rx + 22, y + 84, rx + 14, y + 112, [240, 160, 40]);
  triangle(rx + 10, y + 84, rx + 18, y + 84, rx + 14, y + 100, [250, 220, 90]);
  drawText('NROL-132', rx - 26, y + 8, 1, [255, 255, 255]);
  // small second rocket
  const rx2 = x + 34;
  rect(rx2, y + h - 52, 16, 34, [200, 200, 196]);
  triangle(rx2, y + h - 52, rx2 + 16, y + h - 52, rx2 + 8, y + h - 66, RED);
  triangle(rx2 + 3, y + h - 18, rx2 + 13, y + h - 18, rx2 + 8, y + h - 2, [240, 160, 40]);
}
function drawMountains(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [168, 196, 214]);
  triangle(x + 6, y + h - 30, x + 90, y + 18, x + 170, y + h - 30, [96, 116, 138]);
  triangle(x + 96, y + h - 30, x + 190, y + 34, x + w - 8, y + h - 30, [74, 94, 118]);
  triangle(x + 78, y + 34, x + 90, y + 18, x + 102, y + 34, [240, 240, 236]);
  triangle(x + 180, y + 46, x + 190, y + 34, x + 200, y + 46, [240, 240, 236]);
  // flood waves at the foot
  for (let i = 0; i < 3; i++) {
    const wy = y + h - 26 + i * 8;
    for (let wx = x + 4; wx < x + w - 4; wx += 16) line(wx, wy, wx + 8, wy - 4, [30, 90, 140]);
  }
  // a small house
  rect(x + w - 78, y + h - 62, 44, 30, [150, 110, 70]);
  triangle(x + w - 84, y + h - 62, x + w - 56, y + h - 82, x + w - 28, y + h - 62, RED);
}
function drawChess(x: number, y: number, w: number, h: number): void {
  rect(x, y, w, h, [232, 224, 206]);
  const bs = Math.min(116, h - 16);
  const bx = x + 14;
  const by = y + 6;
  const sq = bs / 8;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if ((r + c) % 2 === 0) rect(bx + Math.round(c * sq), by + Math.round(r * sq), Math.ceil(sq), Math.ceil(sq), [232, 224, 206]);
      else rect(bx + Math.round(c * sq), by + Math.round(r * sq), Math.ceil(sq), Math.ceil(sq), INK);
    }
  }
  // king (white) and queen (black) facing off
  disc(bx + Math.round(3.5 * sq), by + Math.round(3.5 * sq), 9, [255, 255, 255]);
  drawText('K', bx + Math.round(3.5 * sq) - 5, by + Math.round(3.5 * sq) - 7, 2, INK);
  disc(bx + Math.round(4.5 * sq), by + Math.round(4.5 * sq), 9, INK);
  drawText('Q', bx + Math.round(4.5 * sq) - 5, by + Math.round(4.5 * sq) - 7, 2, [255, 255, 255]);
  drawText('GAME 7: DRAW', x + w - 132, y + h - 24, 1, INK);
}

// ---- page layout ------------------------------------------------------------
function panel(x: number, y: number, w: number, h: number, kicker: string, headline: string, body: string, art: (x: number, y: number, w: number, h: number) => void, artH = 118): void {
  rect(x, y, w, h, [255, 255, 255]);
  vline(x, y, h, INK, 2);
  vline(x + w - 2, y, h, INK, 2);
  hline(x, y, w, INK, 2);
  hline(x, y + h - 2, w, INK, 2);
  art(x + 2, y + 2, w - 4, artH);
  hline(x, y + 2 + artH, w, INK, 1);
  let cy = y + 2 + artH + 8;
  drawText(kicker, x + 12, cy, 2, RED);
  cy += 20;
  const headLines = wrap(headline, Math.floor((w - 24) / (6 * 3)));
  headLines.forEach((ln) => {
    drawText(ln, x + 12, cy, 3, INK);
    cy += 7 * 3 + 3;
  });
  cy += 4;
  para(body, x + 12, cy, 2, Math.floor((w - 24) / 12), INK);
}

// masthead
hline(24, 18, 976, INK, 2);
centerText('THE WORLD IN ONE DAY', 28, 5, INK);
centerText('FRIDAY, 4 DECEMBER 2026', 74, 4, RED);
centerText("ONE DAY - ONE PAGE - THE WORLD'S NEWS", 112, 2, GREY);
hline(24, 134, 976, INK, 3);
hline(24, 140, 976, INK, 1);

// lead story
drawText('LEAD STORY - BEIJING', 24, 152, 2, RED);
drawText('KIM ROLLS INTO', 24, 176, 4, INK);
drawText('BEIJING FOR FIRST', 24, 208, 4, INK);
drawText('STATE VISIT', 24, 240, 4, INK);
para(
  "North Korea's Kim Jong Un arrived by armoured train for a summit with China's Xi Jinping - the first state visit by a North Korean leader in more than 40 years. A 21-gun salute greeted him at the Great Hall of the People.",
  24,
  284,
  2,
  44,
  INK,
);
drawTrainHall(584, 152, 416, 248);
hline(24, 412, 976, INK, 2);

// row 1: three panels
panel(24, 424, 320, 268, 'HORN OF AFRICA', 'FAMINE WARNING: UN SEEKS $2.8BN', 'Guterres seeks $2.8bn as famine looms; 19m in Sudan face acute hunger.', drawWheat);
panel(352, 424, 320, 268, 'INDIA', "WOMEN'S QUOTA PASSES", 'Rajya Sabha votes 177-65; Lok Sabha to grow to 850 seats, a third for women.', drawParliament);
panel(680, 424, 320, 268, 'SPACE', 'SPACEX FLIES TWO IN A DAY', 'NROL-132 lifts off from Vandenberg; CHORUS flies from Cape Canaveral.', drawRocket);

// row 2: two wide panels, shorter art so the text fits inside the frame
panel(24, 704, 488, 206, 'NEPAL', '3,915 MISSING DECLARED DEAD', 'Nepal declares those missing in the August floods dead.', drawMountains, 88);
panel(512, 704, 488, 206, 'CHESS - GENEVA', 'GUKESH DRAWS GAME 7', 'D Gukesh holds Sindarov to a draw in game seven in Geneva.', drawChess, 88);

// ALSO strip
hline(24, 922, 976, INK, 2);
drawText('ALSO TODAY', 24, 934, 2, RED);
const also = [
  'UAE quits the Sudan peace Quad',
  'Rubio warns Ukraine war could spill over',
  'Russia summons French and British envoys',
  'Israel approves limited Gaza stabilisation force',
  'Strongest El Nino on record to peak Dec-Jan',
  'M5.5 quake hits Corum in Turkey',
];
also.forEach((item, i) => {
  const col = i % 3;
  const row = Math.floor(i / 3);
  const ax = 24 + col * 330;
  const ay = 962 + row * 22;
  drawText('•', ax, ay, 2, RED);
  drawText(item, ax + 16, ay, 1, INK);
});
hline(24, 1012, 976, INK, 1);

// ---- write ------------------------------------------------------------------
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(outDir, { recursive: true });
const png = encodePNG();
writeFileSync(join(outDir, 'entry.png'), png);
// Local self-check: PNG signature, IHDR size, every chunk CRC, IEND last.
const sigOk = png.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
let at = 8;
let crcOk = true;
let lastType = '';
while (at + 8 <= png.length) {
  const len = png.readUInt32BE(at);
  const type = png.toString('ascii', at + 4, at + 8);
  const data = png.subarray(at + 8, at + 8 + len);
  const crc = png.readUInt32BE(at + 8 + len);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  if (crc32(td) !== crc) crcOk = false;
  lastType = type;
  at += 12 + len;
  if (type === 'IEND') break;
}
const wOk = png.readUInt32BE(16) === W && png.readUInt32BE(20) === H;
console.log(`wrote entry.png: ${png.length} bytes, ${W}x${H}`);
console.log(`self-check: signature=${sigOk} ihdr=${wOk} crc=${crcOk} last=${lastType} under1MiB=${png.length <= 1048576}`);

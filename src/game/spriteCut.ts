// Cuts the walking sheet into clean frames. Each drawing is found by its own pixels rather than
// by a rigid grid, so nothing is sliced off and no neighbour peeks into the frame.

export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
  /** Where the middle of the head is, from the left edge: frames are lined up by it. */
  anchor: number;
  /** RGBA pixels of the frame on a transparent background. */
  pixels: Uint8ClampedArray;
}

const ALPHA = 40;
const TOLERANCE = 26;

const FRINGE_DIRECTIONS: readonly (readonly [number, number])[] = [
  [-1, -1], [0, -1], [1, -1],
  [-1, 0],             [1, 0],
  [-1, 1],  [0, 1],  [1, 1],
];

/** Makes a flat (or checkered) backdrop transparent, starting from the edges of the picture. */
export function clearBackdrop(data: Uint8ClampedArray, width: number, height: number): void {
  const border: number[] = [];
  for (let x = 0; x < width; x++) border.push(x, (height - 1) * width + x);
  for (let y = 0; y < height; y++) border.push(y * width, y * width + width - 1);

  const counts = new Map<string, { n: number; rgb: [number, number, number] }>();
  for (const i of border) {
    if ((data[i * 4 + 3] ?? 0) < ALPHA) continue;
    const rgb: [number, number, number] = [data[i * 4] ?? 0, data[i * 4 + 1] ?? 0, data[i * 4 + 2] ?? 0];
    const key = rgb.map((v) => v >> 3).join();
    const entry = counts.get(key) ?? { n: 0, rgb };
    entry.n++;
    counts.set(key, entry);
  }
  const colours = [...counts.values()].filter((c) => c.n > border.length * 0.1).map((c) => c.rgb);

  const isBackdrop = (i: number) =>
    (data[i * 4 + 3] ?? 0) < ALPHA ||
    colours.some((c) => c.every((v, k) => Math.abs((data[i * 4 + k] ?? 0) - v) <= TOLERANCE));

  const seen = new Uint8Array(width * height);
  const stack = border.filter(isBackdrop);
  for (const i of stack) seen[i] = 1;
  while (stack.length > 0) {
    const i = stack.pop() as number;
    data[i * 4 + 3] = 0;
    const x = i % width;
    for (const j of [x > 0 ? i - 1 : -1, x < width - 1 ? i + 1 : -1, i - width, i + width]) {
      if (j < 0 || j >= width * height || seen[j] || !isBackdrop(j)) continue;
      seen[j] = 1;
      stack.push(j);
    }
  }
}

/** Frames row by row; `null` for an empty cell. */
export function cutFrames(data: Uint8ClampedArray, width: number, height: number, cols: number, rows: number): (Frame | null)[] {
  const cellW = width / cols;
  const cellH = height / rows;
  const cellAt = (x: number, y: number) => Math.min(rows - 1, Math.floor(y / cellH)) * cols + Math.min(cols - 1, Math.floor(x / cellW));
  const cells: number[][] = Array.from({ length: cols * rows }, () => []);
  const seen = new Uint8Array(width * height);
  const solid = (i: number) => (data[i * 4 + 3] ?? 0) >= ALPHA;

  for (let start = 0; start < width * height; start++) {
    if (seen[start] || !solid(start)) continue;
    const blob = [start];
    seen[start] = 1;
    let minX = width, maxX = 0, minY = height, maxY = 0, sumX = 0, sumY = 0;
    for (let head = 0; head < blob.length; head++) {
      const i = blob[head] as number;
      const x = i % width;
      const y = Math.floor(i / width);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      sumX += x; sumY += y;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
          const j = ny * width + nx;
          if (seen[j] || !solid(j)) continue;
          seen[j] = 1;
          blob.push(j);
        }
      }
    }
    if (blob.length < 8) continue; // specks
    // A drawing belongs to the cell of its middle. Two drawings that touch are split by the grid.
    const merged = maxX - minX > cellW * 1.3 || maxY - minY > cellH * 1.3;
    const home = cellAt(sumX / blob.length, sumY / blob.length);
    for (const i of blob) cells[merged ? cellAt(i % width, Math.floor(i / width)) : home]?.push(i);
  }

  return cells.map((pixels) => {
    if (pixels.length === 0) return null;
    let minX = width, maxX = 0, minY = height, maxY = 0;
    for (const i of pixels) {
      const x = i % width;
      const y = Math.floor(i / width);
      minX = Math.min(minX, x); maxX = Math.max(maxX, x);
      minY = Math.min(minY, y); maxY = Math.max(maxY, y);
    }
    const w = maxX - minX + 1;
    const h = maxY - minY + 1;
    const out = new Uint8ClampedArray(w * h * 4);
    let headSum = 0;
    let headCount = 0;
    for (const i of pixels) {
      const x = (i % width) - minX;
      const y = Math.floor(i / width) - minY;
      out.set(data.subarray(i * 4, i * 4 + 4), (y * w + x) * 4);
      if (y < h * 0.3) { headSum += x; headCount++; }
    }
    return { x: minX, y: minY, w, h, anchor: headCount ? headSum / headCount : w / 2, pixels: out };
  });
}

/** Removes pale anti-aliased halos only when they touch the transparent outer edge. */
export function trimLightFringe(frame: Frame, hair = false): Frame {
  const pixels = new Uint8ClampedArray(frame.pixels);
  const width = frame.w;
  const height = frame.h;
  // In the hair part (above the socks) greyer edges count too.
  const inHair = (i: number) => hair && Math.floor(i / 4 / width) < height * 0.65;
  const isPale = (i: number) => {
    const r = pixels[i] ?? 0, g = pixels[i + 1] ?? 0, b = pixels[i + 2] ?? 0;
    const spread = Math.max(r, g, b) - Math.min(r, g, b);
    return (pixels[i + 3] ?? 0) >= ALPHA
      && (inHair(i) ? Math.min(r, g, b) >= 165 && spread <= 26 : Math.min(r, g, b) >= 205 && spread <= 34);
  };
  const seen = new Uint8Array(width * height);
  const queue: number[] = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const p = y * width + x;
    if (!isPale(p * 4)) continue;
    const touchesTransparent = FRINGE_DIRECTIONS.some((direction) => {
      const dx = direction[0] ?? 0;
      const dy = direction[1] ?? 0;
      const nx = x + dx, ny = y + dy;
      return nx < 0 || ny < 0 || nx >= width || ny >= height || (pixels[(ny * width + nx) * 4 + 3] ?? 0) < ALPHA;
    });
    if (touchesTransparent) { seen[p] = 1; queue.push(p); }
  }
  for (let head = 0; head < queue.length; head++) {
    const p = queue[head] as number;
    pixels[p * 4 + 3] = 0;
    const x = p % width, y = Math.floor(p / width);
    for (const direction of FRINGE_DIRECTIONS) {
      const dx = direction[0] ?? 0;
      const dy = direction[1] ?? 0;
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const next = ny * width + nx;
      if (seen[next] || !isPale(next * 4)) continue;
      seen[next] = 1;
      queue.push(next);
    }
  }
  // White streaks locked inside the hair never touch the outside, so they are removed directly.
  if (hair) {
    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i] ?? 0, g = pixels[i + 1] ?? 0, b = pixels[i + 2] ?? 0;
      if (inHair(i) && Math.min(r, g, b) >= 222 && Math.max(r, g, b) - Math.min(r, g, b) <= 24) pixels[i + 3] = 0;
    }
  }
  return { ...frame, pixels };
}

const isSkin = (r: number, g: number, b: number) => r > 150 && g > 90 && b > 70 && r > g + 15 && g >= b - 5 && r - b > 30;

/** Which way a side view looks: the face is on that side of the head. */
export function looksLeft(frame: Frame): boolean {
  let skinSum = 0;
  let skin = 0;
  let sum = 0;
  let count = 0;
  for (let y = 0; y < frame.h * 0.35; y++) {
    for (let x = 0; x < frame.w; x++) {
      const i = (y * frame.w + x) * 4;
      if ((frame.pixels[i + 3] ?? 0) < ALPHA) continue;
      sum += x; count++;
      if (isSkin(frame.pixels[i] ?? 0, frame.pixels[i + 1] ?? 0, frame.pixels[i + 2] ?? 0)) { skinSum += x; skin++; }
    }
  }
  return skin === 0 || count === 0 ? true : skinSum / skin < sum / count;
}

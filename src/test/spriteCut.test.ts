import { describe, expect, it } from "vitest";
import { START, canStand, findPath, smoothPath } from "@/game/apartment";
import { clearBackdrop, cutFrames, looksLeft, trimLightFringe, type Frame } from "@/game/spriteCut";

function sheet(width: number, height: number) {
  const data = new Uint8ClampedArray(width * height * 4).fill(255);
  const paint = (x: number, y: number, w: number, h: number, rgb: [number, number, number]) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) data.set([...rgb, 255], (j * width + i) * 4);
  };
  return { data, paint };
}

describe("вырезание персонажей", () => {
  it("убирает фон и не режет рисунок по сетке и не берёт кусок соседа", () => {
    const { data, paint } = sheet(40, 20);
    paint(4, 4, 18, 12, [40, 20, 60]); // выступает за свою клетку 0..19
    paint(26, 4, 8, 12, [40, 20, 60]);
    clearBackdrop(data, 40, 20);
    const [a, b] = cutFrames(data, 40, 20, 2, 1);
    expect([a?.x, a?.w]).toEqual([4, 18]);
    expect([b?.x, b?.w]).toEqual([26, 8]);
  });

  it("убирает белую кайму, соединённую с прозрачным краем по диагонали, но сохраняет внутренние светлые детали", () => {
    const pixels = new Uint8ClampedArray(7 * 7 * 4);
    const put = (x: number, y: number, rgba: [number, number, number, number]) =>
      pixels.set(rgba, (y * 7 + x) * 4);
    put(1, 1, [245, 245, 245, 255]);
    put(2, 2, [245, 245, 245, 255]); // diagonal connection to transparent edge
    for (let y = 3; y <= 5; y++) {
      for (let x = 3; x <= 5; x++) put(x, y, [60, 30, 80, 255]);
    }
    put(4, 4, [245, 245, 245, 255]); // fully enclosed light detail
    const result = trimLightFringe({ x: 0, y: 0, w: 7, h: 7, anchor: 3, pixels });
    expect(result.pixels[(1 * 7 + 1) * 4 + 3]).toBe(0);
    expect(result.pixels[(2 * 7 + 2) * 4 + 3]).toBe(0);
    expect(result.pixels[(4 * 7 + 4) * 4 + 3]).toBe(255);
  });

  it("понимает, в какую сторону смотрит профиль", () => {
    const side = (faceX: number) => {
      const { data, paint } = sheet(20, 30);
      paint(5, 2, 10, 26, [40, 20, 60]);
      paint(faceX, 3, 4, 6, [230, 170, 140]);
      clearBackdrop(data, 20, 30);
      return cutFrames(data, 20, 30, 1, 1)[0] as Frame;
    };
    expect(looksLeft(side(5))).toBe(true);
    expect(looksLeft(side(11))).toBe(false);
  });
});

describe("ровная ходьба", () => {
  it("путь спрямляется и не проходит сквозь стены", () => {
    const open = ["kitchen"] as const;
    const raw = findPath(START, { x: 1440, y: 390 }, open);
    const path = smoothPath(START, raw, open);
    expect(path.length).toBeLessThan(raw.length / 4);
    expect(path.at(-1)).toEqual(raw.at(-1));
    expect(path.every((p) => canStand(p, open))).toBe(true);
  });
});

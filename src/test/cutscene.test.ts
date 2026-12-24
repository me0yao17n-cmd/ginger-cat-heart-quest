import { describe, expect, it } from "vitest";
import { cutsceneShots } from "@/game/cutscene";
import { trimLightFringe } from "@/game/spriteCut";

describe("финальная кат-сцена", () => {
  it("слова зависят от ответов и заканчиваются титром", () => {
    const line = (flags: Record<string, string>) => cutsceneShots(flags)[2]?.text;
    expect(line({ ending: "family" })).not.toBe(line({ ending: "sunday" }));
    expect(line({ ending: "free", catTrust: "yes" })).toContain("выбрал вас");
    expect(cutsceneShots({}).at(-1)?.text).toBe("Конец");
  });
});

describe("белые линии в волосах", () => {
  it("пропадают внутри волос, а белые носки остаются", () => {
    const pixels = new Uint8ClampedArray(3 * 10 * 4);
    for (let i = 0; i < pixels.length; i += 4) pixels.set([40, 20, 60, 255], i);
    const white = [240, 240, 240, 255];
    pixels.set(white, (2 * 3 + 1) * 4);
    pixels.set(white, (8 * 3 + 1) * 4);
    const out = trimLightFringe({ x: 0, y: 0, w: 3, h: 10, anchor: 1, pixels }, true).pixels;
    expect(out[(2 * 3 + 1) * 4 + 3]).toBe(0);
    expect(out[(8 * 3 + 1) * 4 + 3]).toBe(255);
  });
});

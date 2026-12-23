import { describe, expect, it } from "vitest";
import { getNode, stageFor } from "@/game/engine";
import { SPRITE_URLS, withPicture } from "@/game/assets";
import { NODES } from "@/game/story";

describe("одежда второго дня", () => {
  it("у каждой карточки выбора есть картинка превью", () => {
    const missing = NODES.flatMap((node) => node.choices ?? [])
      .flatMap((choice) => (choice.preview && !SPRITE_URLS[choice.preview] ? [choice.preview] : []));
    // чёрная зипка и бомбер ещё не нарисованы
    expect(missing).toEqual([]);
  });

  it("выбранная джинсовая куртка надета в следующей сцене", () => {
    const stage = stageFor(getNode("d2_look"), { alinaDay: "dress", sashaDay: "denim" });
    expect(stage.sprite).toEqual({ alina: "alina-day-dress-happy", sasha: "sasha-day-denim-happy" });
    expect(SPRITE_URLS[withPicture("sasha-day-denim-happy")]).toBeTruthy();
  });
});

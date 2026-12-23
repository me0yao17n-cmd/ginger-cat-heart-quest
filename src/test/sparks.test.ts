import { describe, expect, it } from "vitest";
import {
  SPARK_GOAL,
  expireSparks,
  freeCells,
  newRound,
  roundStars,
  roundStatus,
  sparkLife,
  spawnDelay,
  spawnSpark,
  tapSpark,
  type SparkRound,
} from "@/game/sparks";
import { voicePitchStep } from "@/game/audio";
import { loadSettings, writeSettings, DEFAULT_SETTINGS } from "@/game/save";

/** Spawns a spark on the first free cell and returns the round with the new spark's id. */
function withSpark(round: SparkRound, kind: "warm" | "cold", now = 0): [SparkRound, number] {
  const cell = freeCells(round)[0] ?? 0;
  return [spawnSpark(round, cell, kind, now), round.nextId];
}

describe("ночные искры", () => {
  it("гирлянда зажигается после двенадцати пойманных розовых искр", () => {
    let round = newRound();
    for (let i = 0; i < SPARK_GOAL; i++) {
      expect(roundStatus(round)).toBe("playing");
      const [next, id] = withSpark(round, "warm");
      round = tapSpark(next, id);
    }
    expect(round.lit).toBe(12);
    expect(roundStatus(round)).toBe("won");
    expect(roundStars(round)).toBe(3);
  });

  it("упущенная розовая искра стоит одной попытки, три промаха заканчивают раунд", () => {
    let round = newRound();
    for (let i = 0; i < 3; i++) {
      const [next] = withSpark(round, "warm", 0);
      expect(expireSparks(next, sparkLife(0) - 1)).toBe(next);
      round = expireSparks(next, sparkLife(0));
      expect(round.lives).toBe(2 - i);
    }
    expect(roundStatus(round)).toBe("lost");
    expect(roundStars(round)).toBe(0);
    expect(spawnSpark(round, 0, "warm", 0)).toBe(round);
  });

  it("холодную искру нельзя трогать, а погаснуть сама она может бесплатно", () => {
    const [round, id] = withSpark(newRound(), "cold");
    const touched = tapSpark(round, id);
    expect(touched.lives).toBe(2);
    expect(touched.lit).toBe(0);
    const faded = expireSparks(round, 10_000);
    expect(faded.lives).toBe(3);
    expect(faded.sparks).toEqual([]);
  });

  it("не засчитывает повторное нажатие и не ставит две искры в одну клетку", () => {
    const [round, id] = withSpark(newRound(), "warm");
    const caught = tapSpark(round, id);
    expect(tapSpark(caught, id)).toBe(caught);
    expect(tapSpark(caught, 999)).toBe(caught);
    const cell = round.sparks[0]?.cell ?? 0;
    expect(spawnSpark(round, cell, "warm", 0)).toBe(round);
    expect(spawnSpark(round, 99, "warm", 0)).toBe(round);
  });

  it("к концу раунда искры гаснут и появляются быстрее", () => {
    expect(sparkLife(0)).toBe(1800);
    expect(sparkLife(SPARK_GOAL)).toBe(1100);
    expect(spawnDelay(0)).toBe(850);
    expect(spawnDelay(SPARK_GOAL)).toBe(520);
    expect(sparkLife(6)).toBeLessThan(sparkLife(5));
  });

  it("победа на последней попытке даёт одну звезду", () => {
    const round: SparkRound = { ...newRound(), lit: SPARK_GOAL, lives: 1 };
    expect(roundStars(round)).toBe(1);
  });
});

describe("голоса героев", () => {
  it("гласные звучат на разной высоте, согласные держатся у основного тона", () => {
    expect(voicePitchStep("а")).toBe(0);
    expect(voicePitchStep("И")).toBe(5);
    expect(voicePitchStep("я")).toBe(7);
    for (const letter of "бвгджзклмнпрст") expect(Math.abs(voicePitchStep(letter))).toBeLessThanOrEqual(1);
  });
});
describe("настройки", () => {
  it("сохраняет отдельные звук, движение и скорость", () => {
    const settings = { ...DEFAULT_SETTINGS, sound: false, effects: true, voices: false, motion: false, textSpeed: "instant" as const };
    writeSettings(settings);
    expect(loadSettings()).toEqual(settings);
  });
  it("читает старые настройки без потери имён и музыки", () => {
    localStorage.setItem("alina-sasha:settings:v1", JSON.stringify({ names: "short", sound: false }));
    expect(loadSettings()).toEqual({ ...DEFAULT_SETTINGS, names: "short", sound: false });
  });
});
import { describe, expect, it } from "vitest";
import { catchStatus, drop, fall, moveTo, newCatch } from "@/game/catch";
import { finishLock, startState } from "@/game/engine";

describe("квадратный чердак", () => {
  it("ловит ключ рядом и пропускает дальний", () => {
    expect(fall(drop(newCatch(), 50, "key"), 80).caught).toBe(1);
    expect(fall(drop(moveTo(newCatch(), 15), 80, "key"), 80).caught).toBe(0);
  });
  it("три облака пыли заканчивают раунд", () => {
    let round = newCatch();
    for (let i = 0; i < 3; i++) round = fall(drop(round, 50, "dust"), 80);
    expect(catchStatus(round)).toBe("lost");
  });
  it("победа и помощь кота ведут в разные сцены", () => {
    const at = { ...startState(), nodeId: "d2_lock" };
    expect(finishLock(at, true).nodeId).toBe("d2_lock_won");
    expect(finishLock(at, false).nodeId).toBe("d2_lock_cat");
  });
});

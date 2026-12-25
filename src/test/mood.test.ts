import { describe, expect, it } from "vitest";
import { moodFor } from "@/game/audio";

describe("настроение сцены", () => {
  it("зависит от места и света", () => {
    expect(moodFor("yard")).toBe("outside");
    expect(moodFor("living", "dark")).toBe("night");
    expect(moodFor("greenhouse")).toBe("magic");
    expect(moodFor("kitchen", "dusk")).toBe("day");
  });
});

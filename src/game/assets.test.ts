import { describe, expect, it } from "vitest";
import { withPicture } from "./assets";

describe("withPicture", () => {
  it("does not silently replace the selected denim outfit with a hoodie", () => {
    expect(withPicture("sasha-day-denim-happy")).toBe("sasha-day-denim-happy");
  });

  it("does not silently replace the selected flannel outfit with a hoodie", () => {
    expect(withPicture("sasha-day-flannel-thinking")).toBe("sasha-day-flannel-thinking");
  });

  it("keeps an explicitly selected hoodie", () => {
    expect(withPicture("sasha-day-hoodie-happy")).toBe("sasha-day-hoodie-happy");
  });
});

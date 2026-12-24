import { beforeEach, describe, expect, it } from "vitest";
import { clearSave, loadSave, loadSettings, writeSave, writeSettings, DEFAULT_SETTINGS } from "@/game/save";
import { startState } from "@/game/engine";

const SAVE_KEY = "alina-sasha:save:v1";
const SETTINGS_KEY = "alina-sasha:settings:v1";

describe("сохранения и настройки", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("сохраняет и восстанавливает обычный прогресс без изменений", () => {
    const state = { ...startState(), nodeId: "a2_basket", sparks: 4, basket: ["twix", "pelmeni"] };
    writeSave(state);
    expect(loadSave()).toEqual(state);
  });

  it("отбрасывает неизвестные и повторяющиеся товары из повреждённой корзины", () => {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({
      nodeId: "a2_basket",
      flags: { catTrust: "yes", broken: 42 },
      sparks: 3,
      basket: ["pelmeni", "made-up-item", "pelmeni", 17, "tea"],
    }));
    expect(loadSave()).toEqual({
      nodeId: "a2_basket",
      flags: { catTrust: "yes" },
      sparks: 3,
      basket: ["pelmeni", "tea"],
    });
  });

  it("не допускает отрицательные и дробные значения искр", () => {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({
      nodeId: "a1_card", flags: {}, sparks: -2.8, basket: [],
    }));
    expect(loadSave()?.sparks).toBe(0);
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({
      nodeId: "a1_card", flags: {}, sparks: 5.9, basket: [],
    }));
    expect(loadSave()?.sparks).toBe(5);
  });

  it("игнорирует неизвестную сцену и некорректный JSON", () => {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify({ nodeId: "not-a-scene" }));
    expect(loadSave()).toBeNull();
    window.localStorage.setItem(SAVE_KEY, "{broken");
    expect(loadSave()).toBeNull();
  });

  it("восстанавливает безопасные значения настроек из неполной записи", () => {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify({
      names: "unknown", sound: "yes", motion: false, haptics: true, textSpeed: "turbo",
    }));
    expect(loadSettings()).toEqual({
      ...DEFAULT_SETTINGS, motion: false, haptics: true,
    });
  });

  it("очищает только сохранение, не настройки", () => {
    writeSave(startState());
    writeSettings({ ...DEFAULT_SETTINGS, sound: false });
    clearSave();
    expect(loadSave()).toBeNull();
    expect(loadSettings().sound).toBe(false);
  });
});

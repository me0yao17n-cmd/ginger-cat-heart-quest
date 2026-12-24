import { hasNode, type GameState } from "./engine";
import { SHOP_ITEMS } from "./story";
import type { NameMode } from "./names";

export interface Settings {
  names: NameMode;
  sound: boolean;
  effects: boolean;
  voices: boolean;
  motion: boolean;
  haptics: boolean;
  textSpeed: "slow" | "normal" | "instant";
}

export const DEFAULT_SETTINGS: Settings = { names: "full", sound: true, effects: true, voices: true, motion: true, haptics: false, textSpeed: "normal" };

const SAVE_KEY = "alina-sasha:save:v1";
const SETTINGS_KEY = "alina-sasha:settings:v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function read(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as unknown) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be full or blocked; the game still works without saving.
  }
}

export function loadSave(): GameState | null {
  const data = read(SAVE_KEY);
  if (!isRecord(data)) return null;
  const nodeId = data["nodeId"];
  if (typeof nodeId !== "string" || !hasNode(nodeId)) return null;
  const flags: Record<string, string> = {};
  const rawFlags = data["flags"];
  if (isRecord(rawFlags)) {
    for (const [key, value] of Object.entries(rawFlags)) {
      if (typeof value === "string") flags[key] = value;
    }
  }
  const sparks = data["sparks"];
  const basket = data["basket"];
  const validItemIds = new Set(SHOP_ITEMS.map((item) => item.id));
  const cleanBasket = Array.isArray(basket)
    ? [...new Set(basket.filter((id): id is string => typeof id === "string" && validItemIds.has(id)))]
    : [];
  return {
    nodeId,
    flags,
    sparks: typeof sparks === "number" && Number.isFinite(sparks) ? Math.max(0, Math.floor(sparks)) : 0,
    basket: cleanBasket,
  };
}

export function writeSave(state: GameState): void {
  write(SAVE_KEY, state);
}

export function clearSave(): void {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Nothing to clear.
  }
}

export function loadSettings(): Settings {
  const data = read(SETTINGS_KEY);
  if (!isRecord(data)) return DEFAULT_SETTINGS;
  return {
    names: data["names"] === "short" ? "short" : "full",
    sound: data["sound"] !== false,
    effects: data["effects"] !== false,
    voices: data["voices"] !== false,
    motion: data["motion"] !== false,
    haptics: data["haptics"] === true,
    textSpeed: data["textSpeed"] === "slow" || data["textSpeed"] === "instant" ? data["textSpeed"] : "normal",
  };
}

export function writeSettings(settings: Settings): void {
  write(SETTINGS_KEY, settings);
}

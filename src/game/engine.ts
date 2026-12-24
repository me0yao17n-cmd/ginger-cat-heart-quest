import { ALINA_DAY, ALINA_WEAR, DAY_TWO_ACT, NODES, SASHA_DAY, SASHA_WEAR, SHOP_ITEMS, SEARCH_SPOTS, START_ID, type AlinaWear, type Flags, type Prop, type SashaWear, type Stage, type StoryNode } from "./story";

export interface GameState {
  nodeId: string;
  flags: Flags;
  sparks: number;
  basket: string[];
}

const NODE_MAP = new Map(NODES.map((node) => [node.id, node]));

export function hasNode(id: string): boolean {
  return NODE_MAP.has(id);
}

export function getNode(id: string): StoryNode {
  const node = NODE_MAP.get(id) ?? NODE_MAP.get(START_ID);
  if (!node) throw new Error("Story has no start node");
  return node;
}

export function startState(): GameState {
  return { nodeId: START_ID, flags: {}, sparks: 0, basket: [] };
}

/** Start directly at the opening card of a selected act for quick testing. */
export function startStateAtAct(act: number): GameState {
  const first = NODES.find((node) => node.act === act && node.kind === "card")
    ?? NODES.find((node) => node.act === act);
  if (!first) return startState();
  const flags: Flags = act >= DAY_TWO_ACT ? { alinaDay: "overalls", sashaDay: "denim" } : {};
  return { nodeId: first.id, flags, sparks: 0, basket: [] };
}

export function resolveNext(node: StoryNode, flags: Flags): string | undefined {
  for (const cond of node.when ?? []) {
    if (flags[cond.flag] === cond.eq) return cond.next;
  }
  return node.next;
}

/** Passes over the lines that belong to answers the player did not give. */
export function land(id: string, flags: Flags): string {
  let node = getNode(id);
  while (node.only && flags[node.only.flag] !== node.only.eq) {
    const next = resolveNext(node, flags);
    if (!next) break;
    node = getNode(next);
  }
  return node.id;
}

const BED_PROPS: Record<string, Prop> = { window: "bed-window", sofa: "bed-sofa", box: "bed-box" };
const BAG_PROPS: Record<string, Prop> = { sasha: "bags-sasha", both: "bags-both" };
const GARLAND_PROPS: Record<string, Prop> = { lit: "garland-lit", dim: "garland-dim" };

/** Night clothes the player picked; before the choice it is the AC/DC shirt and the grey pajamas. */
export function wearOf(flags: Flags): { alina: AlinaWear; sasha: SashaWear } {
  return {
    alina: ALINA_WEAR.find((wear) => wear === flags["alinaWear"]) ?? "acdc",
    sasha: SASHA_WEAR.find((wear) => wear === flags["sashaWear"]) ?? "grey",
  };
}

/** Sprites for the day clothes already picked on day two, following the face the story asks for. */
export function daySprites(stage: Stage, flags: Flags): { alina?: string; sasha?: string } {
  const out: { alina?: string; sasha?: string } = {};
  const alina = ALINA_DAY.find((wear) => wear === flags["alinaDay"]);
  const savedSashaDay = flags["sashaDay"];
  const sasha = SASHA_DAY.find((wear) => wear === savedSashaDay) ?? (savedSashaDay === "zip" || savedSashaDay === "white" ? "hoodie" : undefined);
  if (alina && stage.alina) {
    const face = ["happy", "sparkle", "shy"].includes(stage.alina) ? "-happy" : stage.alina === ("sad" as string) ? "-sad" : "";
    out.alina = `alina-day-${alina}${face}`;
  }
  if (sasha && stage.sasha) {
    const face = ["happy", "blush"].includes(stage.sasha) ? "-happy" : ["thinking", "confused"].includes(stage.sasha) ? "-thinking" : "";
    out.sasha = `sasha-day-${sasha}${face}`;
  }
  return out;
}

/**
 * What a scene shows once earlier choices are taken into account: the cat bed stays where it was
 * put, whoever took the grocery bags still has them in the yard, the garland over the door is as
 * the player left it, and at night both wear what was picked for them.
 */
export function stageFor(node: StoryNode, flags: Flags): Stage {
  if (node.kind === "card") return node.stage;
  const wear = wearOf(flags);
  if (node.stage.scene) {
    if (node.stage.scene === "sleep") return { ...node.stage, scene: `sleep-${wear.alina}-${wear.sasha}` };
    if (node.stage.scene === "hug-day") {
      // The hug is composed from the selected day-outfit sprites instead of a fixed illustration.
      const { scene: _picture, ...cast } = node.stage;
      const outfitStage: Stage = { ...cast, alina: "happy", sasha: "blush" };
      return { ...outfitStage, sprite: daySprites(outfitStage, flags) };
    }
    return node.stage;
  }
  let stage: Stage = node.stage.home ? { ...node.stage, wear } : node.stage;
  // Keep the chosen home outfit while allowing the available sad Alina variants to show.
  if (node.stage.home && node.stage.alina === "sad" && ["acdc", "hoodie"].includes(wear.alina)) {
    stage = { ...stage, sprite: { alina: `alina-home-${wear.alina}-sad` } };
  }
  if (node.act >= DAY_TWO_ACT) {
    const sprite = daySprites(stage, flags);
    if (sprite.alina || sprite.sasha) stage = { ...stage, sprite };
  }
  const props: Prop[] = [];
  const bed = node.bg === "living" ? BED_PROPS[flags["bedSpot"] ?? ""] : undefined;
  if (bed) props.push(bed);
  const hasPeople = Boolean(stage.alina || stage.sasha || stage.duo);
  const bags = node.bg === "yard" && hasPeople ? BAG_PROPS[flags["bags"] ?? ""] : undefined;
  if (bags) props.push(bags);
  const garland = node.bg === "yard" ? GARLAND_PROPS[flags["garland"] ?? ""] : undefined;
  if (garland) props.push(garland);
  return props.length > 0 ? { ...stage, props } : stage;
}

/** Moves to the next line. Choices, the basket quest, the spark game and the ending need their own action. */
export function advance(state: GameState): GameState {
  const node = getNode(state.nodeId);
  if (node.choices || node.kind === "basket" || node.kind === "sparks" || node.kind === "walk" || node.kind === "search" || node.kind === "end") return state;
  const next = resolveNext(node, state.flags);
  return next ? { ...state, nodeId: land(next, state.flags) } : state;
}

export function choose(state: GameState, index: number): GameState {
  const choice = getNode(state.nodeId).choices?.[index];
  if (!choice) return state;
  const flags = { ...state.flags, ...choice.set };
  return {
    ...state,
    nodeId: land(choice.next, flags),
    flags,
    sparks: state.sparks + (choice.sparks ?? 0),
  };
}

export function pickItem(state: GameState, itemId: string): GameState {
  if (getNode(state.nodeId).kind !== "basket") return state;
  if (state.basket.includes(itemId) || !SHOP_ITEMS.some((item) => item.id === itemId)) return state;
  return { ...state, basket: [...state.basket, itemId] };
}

/** The basket is ready once every item from the shopping list is in it. */
export function basketDone(basket: string[]): boolean {
  return SHOP_ITEMS.filter((item) => item.required).every((item) => basket.includes(item.id));
}

export function checkout(state: GameState): GameState {
  const node = getNode(state.nodeId);
  if (node.kind !== "basket" || !basketDone(state.basket)) return state;
  const flags = { ...state.flags, catFood: state.basket.includes("catfood") ? "yes" : "no" };
  const next = resolveNext(node, flags);
  return next ? { ...state, flags, nodeId: land(next, flags) } : state;
}

/**
 * Ends the spark game inside the story. Each star is one spark for the couple; with no stars the
 * garland stays dark and the story goes on with the cat's single light.
 */
export function finishSparks(state: GameState, stars: number): GameState {
  const node = getNode(state.nodeId);
  if (node.kind !== "sparks") return state;
  const won = Math.max(0, Math.min(3, Math.floor(stars)));
  const flags = { ...state.flags, garland: won > 0 ? "lit" : "dim" };
  const next = resolveNext(node, flags);
  return next ? { ...state, flags, sparks: state.sparks + won, nodeId: land(next, flags) } : state;
}

/** Ends the attic mini-game: the couple opened the lock, or the cat did it for them. */
export function finishLock(state: GameState, picked: boolean): GameState {
  const node = getNode(state.nodeId);
  if (node.kind !== "lock") return state;
  const flags = { ...state.flags, lock: picked ? "picked" : "cat" };
  const next = resolveNext(node, flags);
  return next ? { ...state, flags, sparks: state.sparks + (picked ? 1 : 0), nodeId: land(next, flags) } : state;
}

/** Completes the attic search only after all three required clues have been inspected. */
export function finishSearch(state: GameState, foundIds: string[]): GameState {
  const node = getNode(state.nodeId);
  if (node.kind !== "search") return state;
  const found = new Set(foundIds);
  const complete = SEARCH_SPOTS.filter((spot) => spot.required).every((spot) => found.has(spot.id));
  if (!complete) return state;
  const flags = { ...state.flags, atticSearch: "done" };
  const next = resolveNext(node, flags);
  return next ? { ...state, flags, sparks: state.sparks + 1, nodeId: land(next, flags) } : state;
}

/** Ends an errand in the apartment: done by the player, or skipped. */
export function finishWalk(state: GameState, done: boolean, photo = false): GameState {
  const node = getNode(state.nodeId);
  if (node.kind !== "walk") return state;
  const flags: Flags = {
    ...state.flags,
    [node.mission === "mouse" ? "walkMouse" : "walkLight"]: done ? "yes" : "skip",
    ...(photo ? { photo: "yes" } : {}),
  };
  const next = resolveNext(node, flags);
  return next ? { ...state, flags, sparks: state.sparks + (done ? 1 : 0), nodeId: land(next, flags) } : state;
}

/** The name of the ending: by the last answers, otherwise by how many sparks the couple collected. */
export function endingTitle(sparks: number, flags: Flags = {}): string {
  if (flags["ending"] === "family") return "Большая семья";
  if (flags["ending"] === "sunday") return "Воскресный пирог";
  if (flags["ending"] === "free") return flags["catTrust"] === "yes" ? "Он выбрал вас" : "Кот на два дома";
  if (sparks >= 11) return "Дом, где искрит";
  if (sparks >= 6) return "Тёплый дом";
  return "Дом, который только начинается";
}

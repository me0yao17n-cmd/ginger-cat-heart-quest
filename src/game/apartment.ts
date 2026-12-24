// Rules of the apartment walk: where the heroes can stand, which doors block the way,
// what every spot gives and how the chain of tasks moves on. Pure functions, no UI.
import type { Sfx } from "./audio";

export interface Point { x: number; y: number }
interface Rect { x: number; y: number; w: number; h: number }

/** World size in pixels of the apartment picture. */
export const WORLD = { w: 1672, h: 941 } as const;
export const START: Point = { x: 520, y: 372 };
export const REACH = 100;

export const FLOORS: readonly Rect[] = [
  { x: 440, y: 312, w: 400, h: 113 }, // bedroom
  { x: 120, y: 385, w: 330, h: 40 }, // strip in front of the bed
  { x: 585, y: 420, w: 262, h: 432 }, // corridor
  { x: 847, y: 440, w: 75, h: 55 }, // corner by the kitchen
  { x: 940, y: 368, w: 540, h: 58 }, // kitchen
  { x: 160, y: 748, w: 435, h: 100 }, // hall
  { x: 935, y: 862, w: 95, h: 18 }, // living room, past the plants
  { x: 1020, y: 798, w: 580, h: 82 }, // living room
  { x: 1345, y: 722, w: 125, h: 80 }, // living room, by the window
];

/** One source of truth for the separately layered furniture in the apartment.
 * Render placement, collision footprint and interaction point stay together.
 * Collision rectangles intentionally describe solid footprints, not full sprite bounds.
 */
export type SpotId = "shelf" | "bed" | "nightstand" | "stove" | "fridge" | "sofa" | "table" | "window" | "catbed" | "tv";
export interface FurnitureDefinition {
  id: SpotId;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  anchorY: number;
  collision: Rect;
  interaction: Point;
}

export const APARTMENT_FURNITURE: readonly FurnitureDefinition[] = [
  { id: "shelf", label: "Стеллаж в спальне", x: 160, y: 330, width: 76, height: 76, anchorY: 42, collision: { x: 136, y: 294, w: 48, h: 65 }, interaction: { x: 160, y: 330 } },
  { id: "bed", label: "Кровать", x: 310, y: 335, width: 76, height: 76, anchorY: 42, collision: { x: 280, y: 307, w: 60, h: 60 }, interaction: { x: 310, y: 335 } },
  { id: "nightstand", label: "Тумбочка", x: 468, y: 275, width: 76, height: 76, anchorY: 42, collision: { x: 444, y: 299, w: 48, h: 65 }, interaction: { x: 468, y: 275 } },
  { id: "stove", label: "Плита", x: 950, y: 300, width: 76, height: 76, anchorY: 42, collision: { x: 921, y: 267, w: 58, h: 69 }, interaction: { x: 950, y: 300 } },
  { id: "fridge", label: "Холодильник", x: 1440, y: 300, width: 76, height: 76, anchorY: 42, collision: { x: 1405, y: 263, w: 70, h: 109 }, interaction: { x: 1440, y: 300 } },
  { id: "sofa", label: "Диван", x: 1100, y: 745, width: 76, height: 76, anchorY: 42, collision: { x: 1069, y: 713, w: 60, h: 52 }, interaction: { x: 1100, y: 745 } },
  { id: "table", label: "Журнальный столик", x: 1280, y: 762, width: 76, height: 76, anchorY: 42, collision: { x: 1249, y: 748, w: 62, h: 83 }, interaction: { x: 1280, y: 762 } },
  { id: "window", label: "Окно гостиной", x: 1400, y: 660, width: 76, height: 76, anchorY: 42, collision: { x: 1364, y: 622, w: 72, h: 68 }, interaction: { x: 1400, y: 660 } },
  { id: "catbed", label: "Лежанка", x: 1183, y: 748, width: 76, height: 76, anchorY: 42, collision: { x: 1154, y: 733, w: 58, h: 79 }, interaction: { x: 1183, y: 748 } },
  { id: "tv", label: "Телевизор", x: 1545, y: 745, width: 76, height: 76, anchorY: 42, collision: { x: 1507, y: 715, w: 76, h: 72 }, interaction: { x: 1545, y: 745 } },
];

export type DoorId = "kitchen" | "living" | "wardrobe" | "entrance";
export interface Door {
  id: DoorId;
  label: string;
  /** Marker and interaction point. */
  x: number;
  y: number;
  /** Doorway the door closes; doors without one are opened in place. */
  passage?: Rect;
}

export const DOORS: readonly Door[] = [
  { id: "kitchen", label: "Дверь на кухню", x: 905, y: 425, passage: { x: 870, y: 390, w: 90, h: 70 } },
  { id: "living", label: "Дверь в гостиную", x: 890, y: 840, passage: { x: 840, y: 800, w: 105, h: 78 } },
  { id: "wardrobe", label: "Шкаф в прихожей", x: 400, y: 700 },
  { id: "entrance", label: "Входная дверь", x: 130, y: 700 },
];

export interface Spot { id: SpotId; label: string; x: number; y: number }

export const SPOTS: readonly Spot[] = APARTMENT_FURNITURE.map(({ id, label, interaction }) => ({
  id, label, x: interaction.x, y: interaction.y,
}));

export type Item = "key" | "garland" | "toy" | "photo";
export const ITEM_LABELS: Record<Item, string> = {
  key: "Розовый ключ",
  garland: "Гирлянда",
  toy: "Кошачья мышка",
  photo: "Фото вдвоём",
};

/** The chain of tasks, in order. The last one means everything is done. */
export const TASKS = ["key", "wardrobe", "garland", "knock", "close", "done"] as const;
export type Task = (typeof TASKS)[number];
export const TASK_TEXT: Record<Task, string> = {
  key: "Найди розовый ключ от шкафа",
  wardrobe: "Открой шкаф в прихожей",
  garland: "Повесь гирлянду у окна в гостиной",
  knock: "Кто-то скребётся. Открой входную дверь",
  close: "Закрой кухню, пока Рыжий не добрался до йогурта",
  done: "Все дела сделаны ♥",
};

export interface Walk {
  open: readonly DoorId[];
  items: readonly Item[];
  searched: readonly SpotId[];
  active: readonly SpotId[];
  task: Task;
}

export function newWalk(): Walk {
  return { open: [], items: [], searched: [], active: [], task: "key" };
}

function inside(r: Rect, p: Point): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

/** True when feet can be at this point: on a floor or in an open doorway, never in a closed one. */
export function canStand(p: Point, open: readonly DoorId[]): boolean {
  let onFloor = false;
  for (const door of DOORS) {
    if (!door.passage || !inside(door.passage, p)) continue;
    if (!open.includes(door.id)) return false;
    onFloor = true;
  }
  if (APARTMENT_FURNITURE.some((object) => inside(object.collision, p))) return false;
  return onFloor || FLOORS.some((r) => inside(r, p));
}

/** Checks the whole movement segment, not just its destination, so long steps cannot skip through walls. */
function canMove(from: Point, to: Point, open: readonly DoorId[]): boolean {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  const samples = Math.max(1, Math.ceil(distance / 4));
  for (let i = 1; i <= samples; i++) {
    const p = {
      x: from.x + ((to.x - from.x) * i) / samples,
      y: from.y + ((to.y - from.y) * i) / samples,
    };
    if (!canStand(p, open)) return false;
  }
  return true;
}

/** One step; slides along a wall when only one axis is free. */
export function stepBy(from: Point, dx: number, dy: number, open: readonly DoorId[]): Point {
  const both = { x: from.x + dx, y: from.y + dy };
  if (canMove(from, both, open)) return both;
  const sideways = { x: from.x + dx, y: from.y };
  if (dx !== 0 && canMove(from, sideways, open)) return sideways;
  const along = { x: from.x, y: from.y + dy };
  if (dy !== 0 && canMove(from, along, open)) return along;
  return from;
}

const CELL = 12;
const COLS = Math.ceil(WORLD.w / CELL);
const ROWS = Math.ceil(WORLD.h / CELL);

/** Way around walls and closed doors to the reachable point closest to the target. */
export function findPath(from: Point, to: Point, open: readonly DoorId[]): Point[] {
  const cellOf = (p: Point) => Math.floor(p.y / CELL) * COLS + Math.floor(p.x / CELL);
  const centre = (cell: number): Point => ({ x: (cell % COLS) * CELL + CELL / 2, y: Math.floor(cell / COLS) * CELL + CELL / 2 });
  const free = (cell: number) => canStand(centre(cell), open);
  const start = cellOf(from);
  const goal = cellOf(to);
  const prev = new Map<number, number>([[start, -1]]);
  const queue = [start];
  let best = start;
  let bestDistance = Infinity;
  for (let head = 0; head < queue.length; head++) {
    const cell = queue[head] ?? start;
    const c = centre(cell);
    const distance = Math.hypot(c.x - to.x, c.y - to.y);
    if (distance < bestDistance) { best = cell; bestDistance = distance; }
    if (cell === goal) { best = cell; break; }
    const col = cell % COLS;
    const row = Math.floor(cell / COLS);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const nc = col + dc;
      const nr = row + dr;
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
      const next = nr * COLS + nc;
      if (prev.has(next) || !free(next)) continue;
      prev.set(next, cell);
      queue.push(next);
    }
  }
  const path: Point[] = [];
  for (let cell = best; cell !== start && cell !== -1; cell = prev.get(cell) ?? -1) path.push(centre(cell));
  path.reverse();
  if (best === goal && canStand(to, open) && path.length > 0) path[path.length - 1] = to;
  return path;
}

export type Target = { kind: "door"; door: Door } | { kind: "spot"; spot: Spot };

/** The door or spot close enough to use, the nearest one first. */
export function nearestTarget(p: Point): Target | null {
  let best: Target | null = null;
  let bestDistance = REACH;
  for (const door of DOORS) {
    const distance = Math.hypot(door.x - p.x, door.y - p.y);
    if (distance < bestDistance) { best = { kind: "door", door }; bestDistance = distance; }
  }
  for (const spot of SPOTS) {
    const distance = Math.hypot(spot.x - p.x, spot.y - p.y);
    if (distance < bestDistance) { best = { kind: "spot", spot }; bestDistance = distance; }
  }
  return best;
}

export interface Outcome { walk: Walk; message: string; sound: Sfx }

const say = (walk: Walk, message: string, sound: Sfx = "blip"): Outcome => ({ walk, message, sound });
const give = (walk: Walk, item: Item): Walk => (walk.items.includes(item) ? walk : { ...walk, items: [...walk.items, item] });
const toggleSpot = (walk: Walk, id: SpotId): Walk => ({ ...walk, active: walk.active.includes(id) ? walk.active.filter((spot) => spot !== id) : [...walk.active, id] });

/** Opens or closes a door. `bodies` are the heroes' feet: a door never closes on them. */
export function useDoor(walk: Walk, id: DoorId, bodies: readonly Point[] = []): Outcome {
  const isOpen = walk.open.includes(id);
  const door = DOORS.find((d) => d.id === id);
  if (!door) return say(walk, "Здесь нет двери.", "miss");

  if (id === "wardrobe") {
    if (isOpen) return say(walk, "В шкафу остались только куртки и пустая коробка.");
    if (!walk.items.includes("key")) return say(walk, "Шкаф заперт на маленький замок. Нужен розовый ключ.", "miss");
    return say(
      { ...give(walk, "garland"), open: [...walk.open, id], task: walk.task === "wardrobe" || walk.task === "key" ? "garland" : walk.task },
      "Ключ подошёл! В коробке на дне шкафа лежит гирлянда со звёздочками.",
      "pick",
    );
  }

  if (id === "entrance") {
    if (isOpen) {
      return say(
        { ...walk, open: walk.open.filter((doorId) => doorId !== id) },
        "Входная дверь закрыта на ночь. Рыжий внутри, все дома.",
      );
    }
    if (walk.task !== "knock") return say(walk, "Входная дверь заперта на ночь. Выходить пока незачем.", "miss");
    const kitchenOpen = walk.open.includes("kitchen");
    return say(
      { ...walk, open: [...walk.open, id], task: kitchenOpen ? "close" : "done" },
      kitchenOpen
        ? "За дверью сидит Рыжий. Он важно заходит и сразу поворачивает к кухне. Там же йогурт!"
        : "За дверью сидит Рыжий. Кухня закрыта, так что он вздыхает и идёт на лежанку. Все дела сделаны ♥",
      kitchenOpen ? "meow" : "win",
    );
  }

  if (isOpen) {
    if (door.passage && bodies.some((p) => door.passage && inside(door.passage, p))) {
      return say(walk, "Сначала отойдите от двери, в проёме кто-то стоит.", "miss");
    }
    const closed = { ...walk, open: walk.open.filter((d) => d !== id) };
    if (id === "kitchen" && walk.task === "close") {
      return say({ ...closed, task: "done" }, "Кухня закрыта. Рыжий обиженно мяукает и уходит на лежанку. Все дела сделаны ♥", "win");
    }
    return say(closed, `${door.label} закрыта.`);
  }
  return say({ ...walk, open: [...walk.open, id] }, `${door.label} открыта. Можно пройти.`);
}

/** Looks at a spot: gives its item once and moves the task on when it was the one needed. */
export function searchSpot(walk: Walk, id: SpotId): Outcome {
  if (id === "window") {
    if (walk.task === "garland" && walk.items.includes("garland")) {
      return say({ ...walk, items: walk.items.filter((i) => i !== "garland"), task: "knock", active: walk.active.includes("window") ? walk.active : [...walk.active, "window"] }, "Гирлянда загорелась над окном. И тут из прихожей слышно: шкряб-шкряб…", "spark");
    }
    const next = toggleSpot(walk, "window");
    return say(next, next.active.includes("window") ? "Вы раздвинули шторы. Ночной город красиво отражается в стекле." : "Шторы закрыты. В комнате стало уютнее.");
  }
  const repeatable: SpotId[] = ["bed", "stove", "fridge", "sofa", "table", "catbed", "tv"];
  if (walk.searched.includes(id) && !repeatable.includes(id)) return say(walk, "Здесь ты уже смотрела. Больше ничего нет.");
  if (walk.searched.includes(id)) {
    const next = toggleSpot(walk, id);
    const messages: Partial<Record<SpotId, [string, string]>> = {
      bed: ["Вы встали с кровати.", "Вы присели на край кровати. Можно немного отдохнуть."],
      stove: ["Конфорка выключена. Чайник остывает.", "Вы включили плиту. Чайник начинает тихо шуметь."],
      fridge: ["Холодильник закрыт.", "Холодильник открыт. На полке всё ещё стоит йогурт."],
      sofa: ["Вы поднялись с дивана.", "Вы устроились на диване. Подушки мягкие и тёплые."],
      table: ["Вы убрали кружки со столика.", "Вы поставили кружки на столик. Маленький домашний перерыв."],
      catbed: ["Вы поправили подушечку на лежанке.", "Лежанка аккуратно поправлена для Рыжего."],
      tv: ["Телевизор выключен. В комнате снова тихо.", "Телевизор включён. На экране мерцает заставка."],
    };
    const pair = messages[id];
    return say(next, pair ? (next.active.includes(id) ? pair[1] : pair[0]) : "Вы осмотрели предмет ещё раз.");
  }
  const seen = { ...walk, searched: [...walk.searched, id] };
  switch (id) {
    case "shelf":
      return say(seen, "Между книг записка: «Ищи там, где холодно, но всегда горит свет».", "page");
    case "fridge":
      return say(
        { ...give(seen, "key"), task: walk.task === "key" ? "wardrobe" : walk.task },
        "За баночкой йогурта блестит розовый ключ! Теперь можно открыть шкаф в прихожей.",
        "pick",
      );
    case "sofa":
      return say(give(seen, "toy"), "Под подушкой нашлась кошачья мышка. Рыжий будет доволен.", "pick");
    case "table":
      return say(give(seen, "photo"), "На столике две кружки и маленькое фото вас двоих.", "pick");
    case "bed":
      return say(toggleSpot(seen, "bed"), "Вы присели на край кровати. Можно немного отдохнуть.");
    case "nightstand":
      return say(seen, "В тумбочке зарядка, резинка для волос и фантик.");
    case "stove":
      return say(toggleSpot(seen, "stove"), "Вы включили плиту. Чайник начинает тихо шуметь.");
    case "catbed":
      return walk.items.includes("toy")
        ? say({ ...toggleSpot(seen, "catbed"), items: seen.items.filter((item) => item !== "toy") }, "Вы положили мышку в лежанку. Рыжему точно понравится.", "pick")
        : say(toggleSpot(seen, "catbed"), "Вы поправили подушечку на лежанке. Интересно, где ходит Рыжий?");
    case "tv":
      return say(toggleSpot(seen, "tv"), "Вы включили телевизор. На экране мерцает заставка.");
  }
}

/** True when feet can go from one point to the other in a straight line. */
function clearLine(a: Point, b: Point, open: readonly DoorId[]): boolean {
  const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4);
  for (let i = 1; i <= steps; i++) {
    if (!canStand({ x: a.x + ((b.x - a.x) * i) / steps, y: a.y + ((b.y - a.y) * i) / steps }, open)) return false;
  }
  return true;
}

/** Turns the grid way into long straight legs, so the heroes do not twitch from side to side. */
export function smoothPath(from: Point, path: readonly Point[], open: readonly DoorId[]): Point[] {
  const out: Point[] = [];
  let here = from;
  for (let i = 0; i < path.length; ) {
    let far = path.length - 1;
    while (far > i && !clearLine(here, path[far] as Point, open)) far--;
    here = path[far] as Point;
    out.push(here);
    i = far + 1;
  }
  return out;
}

/** Advances a companion toward a delayed trail point without crossing walls or closed doors. */
export function followStep(from: Point, target: Point, open: readonly DoorId[], maxStep = 8): Point {
  const route = smoothPath(from, findPath(from, target, open), open);
  const waypoint = route[0] ?? target;
  const dx = waypoint.x - from.x;
  const dy = waypoint.y - from.y;
  const length = Math.hypot(dx, dy);
  if (length < 0.5) return from;
  const pace = Math.min(maxStep, length);
  return stepBy(from, (dx / length) * pace, (dy / length) * pace, open);
}

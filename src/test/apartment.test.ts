import { describe, expect, it } from "vitest";
import { DOORS, SPOTS, START, canStand, findPath, nearestTarget, newWalk, searchSpot, stepBy, useDoor, missionDone } from "@/game/apartment";

const inKitchenDoor = { x: 900, y: 430 };
const fridgeFloor = { x: 1440, y: 390 };

describe("прогулка по квартире", () => {
  it("закрытая дверь не пускает, открытая пускает", () => {
    expect(canStand(inKitchenDoor, [])).toBe(false);
    expect(stepBy({ x: 860, y: 450 }, 30, -15, [])).not.toEqual({ x: 890, y: 435 });
    expect(canStand(inKitchenDoor, ["kitchen"])).toBe(true);
  });

  it("не позволяет перепрыгнуть через закрытый дверной проём длинным шагом", () => {
    const from = { x: 847, y: 450 };
    const destination = { x: 970, y: 423 };
    expect(canStand(from, [])).toBe(true);
    expect(canStand(destination, [])).toBe(true);
    expect(stepBy(from, destination.x - from.x, 0, [])).toEqual(from);
    const route = findPath(from, destination, ["kitchen"]);
    expect(route.at(-1)).toEqual(destination);
    expect(route.every((point) => canStand(point, ["kitchen"]))).toBe(true);
  });

  it("мебель блокирует проход, но точки взаимодействия остаются достижимыми", () => {
    expect(canStand({ x: 310, y: 335 }, [])).toBe(false); // bed
    expect(canStand({ x: 1280, y: 762 }, ["living"])).toBe(false); // coffee table
    expect(canStand({ x: 1100, y: 745 }, ["living"])).toBe(false); // sofa
    for (const spot of SPOTS) {
      const end = findPath(START, spot, ["kitchen", "living"]).at(-1) ?? START;
      expect(Math.hypot(end.x - spot.x, end.y - spot.y), spot.label).toBeLessThan(100);
      expect(canStand(end, ["kitchen", "living"]), spot.label).toBe(true);
    }
  });

  it("до холодильника можно дойти только через открытую кухню", () => {
    const blocked = findPath(START, fridgeFloor, []);
    expect(blocked.at(-1)).not.toEqual(fridgeFloor);
    const free = findPath(START, fridgeFloor, ["kitchen"]);
    expect(free.at(-1)).toEqual(fridgeFloor);
    expect(free.every((p) => canStand(p, ["kitchen"]))).toBe(true);
  });

  it("дверь не закрывается, пока кто-то стоит в проёме", () => {
    const open = useDoor(newWalk(), "kitchen").walk;
    expect(open.open).toContain("kitchen");
    expect(useDoor(open, "kitchen", [inKitchenDoor]).walk.open).toContain("kitchen");
    expect(useDoor(open, "kitchen", [START]).walk.open).not.toContain("kitchen");
  });

  it("шкаф заперт без розового ключа", () => {
    const locked = useDoor(newWalk(), "wardrobe");
    expect(locked.walk.open).not.toContain("wardrobe");
    expect(locked.walk.items).toEqual([]);
  });

  it("входную дверь можно закрыть после того, как кот вошёл", () => {
    const ready = { ...newWalk(), task: "knock" as const };
    const opened = useDoor(ready, "entrance").walk;
    expect(opened.open).toContain("entrance");
    const closed = useDoor(opened, "entrance").walk;
    expect(closed.open).not.toContain("entrance");
  });

  it("входная дверь не открывается раньше задания", () => {
    expect(useDoor(newWalk(), "entrance").walk.open).not.toContain("entrance");
  });

  it("задания идут по цепочке до конца", () => {
    let walk = newWalk();
    expect(walk.task).toBe("key");
    walk = useDoor(walk, "kitchen").walk;
    walk = searchSpot(walk, "fridge").walk;
    expect(walk.items).toContain("key");
    expect(walk.task).toBe("wardrobe");
    walk = useDoor(walk, "wardrobe").walk;
    expect(walk.items).toContain("garland");
    expect(walk.task).toBe("garland");
    walk = useDoor(walk, "living").walk;
    walk = searchSpot(walk, "window").walk;
    expect(walk.items).not.toContain("garland");
    expect(walk.task).toBe("knock");
    walk = useDoor(walk, "entrance").walk;
    expect(walk.task).toBe("close");
    walk = useDoor(walk, "kitchen", [START]).walk;
    expect(walk.task).toBe("done");
  });

  it("если кухня уже закрыта, кот сразу идёт на лежанку", () => {
    const walk = { ...newWalk(), task: "knock" as const };
    expect(useDoor(walk, "entrance").walk.task).toBe("done");
  });

  it("мебель переключает состояние при повторном взаимодействии", () => {
    let walk = newWalk();
    walk = searchSpot(walk, "tv").walk;
    expect(walk.active).toContain("tv");
    walk = searchSpot(walk, "tv").walk;
    expect(walk.active).not.toContain("tv");
    walk = searchSpot(walk, "bed").walk;
    expect(walk.active).toContain("bed");
  });

  it("предмет рядом находится, далёкий нет", () => {
    expect(nearestTarget({ x: 1440, y: 380 })).toMatchObject({ kind: "spot", spot: { id: "fridge" } });
    expect(nearestTarget({ x: 700, y: 620 })).toBeNull();
  });
});

describe("до каждой вещи и двери можно дойти", () => {
  it("с открытыми дверями Алина подходит к любой цели", () => {
    for (const t of [...SPOTS, ...DOORS]) {
      const end = findPath(START, t, ["kitchen", "living"]).at(-1) ?? START;
      expect(Math.hypot(end.x - t.x, end.y - t.y), t.label).toBeLessThan(100);
    }
  });

  it("закрытую дверь можно открыть, подойдя к ней", () => {
    for (const id of ["kitchen", "living"] as const) {
      const door = DOORS.find((d) => d.id === id)!;
      const end = findPath(START, door, []).at(-1) ?? START;
      expect(Math.hypot(end.x - door.x, end.y - door.y), door.label).toBeLessThan(100);
    }
  });
});

describe("задания из истории выполнимы", () => {
  const visit = (from: { x: number; y: number }, id: string, open: readonly ("kitchen" | "living")[]) => {
    const target = [...SPOTS, ...DOORS].find((t) => t.id === id)!;
    const end = findPath(from, target, open).at(-1) ?? from;
    expect(Math.hypot(end.x - target.x, end.y - target.y), target.label).toBeLessThan(110);
    return end;
  };

  it("гирлянда: холодильник, шкаф, окно", () => {
    const open = ["kitchen", "living"] as const;
    let walk = newWalk();
    let here = visit(START, "fridge", open);
    walk = searchSpot(walk, "fridge").walk;
    here = visit(here, "wardrobe", open);
    walk = useDoor(walk, "wardrobe").walk;
    visit(here, "window", open);
    expect(missionDone("light", walk)).toBe(false);
    expect(missionDone("light", searchSpot(walk, "window").walk)).toBe(true);
  });

  it("мышка: диван и лежанка в любом порядке", () => {
    const here = visit(START, "sofa", ["living"]);
    visit(here, "catbed", ["living"]);
    let walk = searchSpot(newWalk(), "catbed").walk;
    expect(missionDone("mouse", walk)).toBe(false);
    walk = searchSpot(walk, "sofa").walk;
    expect(missionDone("mouse", walk)).toBe(false);
    expect(missionDone("mouse", searchSpot(walk, "catbed").walk)).toBe(true);
  });
});

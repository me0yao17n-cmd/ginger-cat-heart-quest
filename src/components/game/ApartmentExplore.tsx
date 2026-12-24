import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch, MouseEvent, SetStateAction } from "react";
import apartmentAsset from "@/assets/apartment/apartment.webp.asset.json";
import charactersAsset from "@/assets/apartment/characters.png.asset.json";
import {
  DOORS, ITEM_LABELS, MISSION_DONE_TEXT, SPOTS, START, WORLD, missionDone, missionText,
  FLOORS, canStand, findPath, nearestTarget, searchSpot, smoothPath, stepBy, useDoor as toggleDoor,
} from "@/game/apartment";
import type { Door, Mission, Point, Target, Walk } from "@/game/apartment";
import { sfx } from "@/game/audio";
import { useWalkSprites } from "./walkSprites";
import { FurnitureLayer } from "./FurnitureLayer";
import type { WalkSet } from "./walkSprites";

const characterSheet = charactersAsset.url;

/** The part of the apartment that fits on a phone screen; the camera follows the heroine. */
const CAMERA = { w: 760, h: 660 };
const STEP = 9;
const TAP_RADIUS = 60;

/** Where to stand to use a door without being in its doorway. */
const DOOR_SIDES: Partial<Record<Door["id"], Point[]>> = {
  kitchen: [{ x: 855, y: 450 }, { x: 975, y: 400 }],
  living: [{ x: 815, y: 835 }, { x: 965, y: 870 }],
};

type Direction = "front" | "back" | "side-left" | "side-right";
function directionFromDelta(dx: number, dy: number): Direction {
  if (Math.abs(dx) > Math.abs(dy)) return dx < 0 ? "side-left" : "side-right";
  return dy < 0 ? "back" : "front";
}

/** Keeps the current view on near-diagonals, so the picture does not flicker. */
function turn(current: Direction, dx: number, dy: number): Direction {
  if (dx === 0 && dy === 0) return current;
  const sideNow = current === "side-left" || current === "side-right";
  const side = Math.abs(dx) > Math.abs(dy) * (sideNow ? 0.75 : 1.35);
  if (side) return dx < 0 ? "side-left" : "side-right";
  return dy < 0 ? "back" : "front";
}

interface Hero extends Point { direction: Direction }

/** Standing, step, standing, other step. */
const CYCLE = [1, 0, 2, 0];

function PixelAvatar({ who, hero, step, set }: { who: "alina" | "sasha"; hero: Hero; step: number | null; set: WalkSet | undefined }) {
  const height = who === "alina" ? 134 : 150;
  const view = ["front", "back", "side-left", "side-right"].indexOf(hero.direction);
  const pose = step === null ? 0 : (CYCLE[step % CYCLE.length] ?? 0);
  const lift = step !== null && pose === 0 ? 3 : 0;
  const shadow = <ellipse cx={hero.x} cy={hero.y - 3} rx={who === "alina" ? 30 : 32} ry="9" fill="#100a19" opacity=".45" />;
  const cut = set?.views[view];
  const frame = cut?.frames[pose];

  if (set && cut && frame) {
    // Every pose is brought to the same height, so he does not grow and shrink while walking.
    const scale = height / frame.h;
    return (
      <g pointerEvents="none">
        {shadow}
        <g transform={`translate(${hero.x} ${hero.y - lift}) scale(${cut.mirrored ? -scale : scale} ${scale})`}>
          <image href={frame.url} x={-frame.anchor} y={-frame.h} width={frame.w} height={frame.h} style={{ imageRendering: "pixelated" }} />
        </g>
      </g>
    );
  }

  // Until the frames are cut out: the plain grid of the sheet.
  const column = (who === "alina" ? 0 : 4) + view;
  const width = height * 0.66;
  return (
    <g pointerEvents="none">
      {shadow}
      <svg x={hero.x - width / 2} y={hero.y - height - lift + 6} width={width} height={height} viewBox={`${column * 103.5} ${pose * (475 / 3)} 103.5 ${475 / 3}`} overflow="hidden">
        <image href={characterSheet} x="0" y="0" width="828" height="475" preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
      </svg>
    </g>
  );
}

const targetPoint = (t: Target): Point => (t.kind === "door" ? t.door : t.spot);
const targetLabel = (t: Target): string => (t.kind === "door" ? t.door.label : t.spot.label);
const sameTarget = (a: Target, b: Target) => targetLabel(a) === targetLabel(b);
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

export function ApartmentExplore({ walk, onWalk, mission, intro, onFinish }: {
  walk: Walk;
  onWalk: Dispatch<SetStateAction<Walk>>;
  mission: Mission;
  /** The line of the story that sends the player into the apartment. */
  intro: string;
  onFinish: (done: boolean) => void;
}) {
  const done = missionDone(mission, walk);
  const [alina, setAlina] = useState<Hero>({ ...START, direction: "front" });
  const [sasha, setSasha] = useState<Hero>({ x: START.x + 90, y: START.y, direction: "side-left" });
  const [path, setPath] = useState<Point[]>([]);
  const [goal, setGoal] = useState<Target | null>(null);
  const [frame, setFrame] = useState(0);
  const [sashaFrame, setSashaFrame] = useState(0);
  const [sashaPath, setSashaPath] = useState<Point[]>([]);
  const [sashaRoams, setSashaRoams] = useState(true);
  const [wholeMap, setWholeMap] = useState(false);
  const [message, setMessage] = useState(`${intro} Коснись кружка или двери, чтобы подойти.`);
  const sprites = useWalkSprites(characterSheet);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const view = wholeMap
    ? { x: 0, y: 0, w: WORLD.w, h: WORLD.h }
    : {
        x: Math.max(0, Math.min(WORLD.w - CAMERA.w, alina.x - CAMERA.w / 2)),
        y: Math.max(0, Math.min(WORLD.h - CAMERA.h, alina.y - CAMERA.h / 2)),
        w: CAMERA.w,
        h: CAMERA.h,
      };

  const interact = useCallback((target: Target) => {
    if (done) return;
    let outcome;
    if (target.kind === "door") {
      const passage = target.door.passage;
      // Sasha steps out of the doorway himself.
      if (passage && walk.open.includes(target.door.id)
        && sasha.x >= passage.x && sasha.x <= passage.x + passage.w && sasha.y >= passage.y && sasha.y <= passage.y + passage.h) {
        setSasha({ ...alina });
        setSashaPath([]);
      }
      outcome = toggleDoor(walk, target.door.id, [alina]);
    } else {
      outcome = searchSpot(walk, target.spot.id);
    }
    onWalk(outcome.walk);
    setMessage(missionDone(mission, outcome.walk) ? MISSION_DONE_TEXT[mission] : outcome.message);
    if (target.kind === "door") {
      sfx("door");
      if (outcome.sound !== "blip") sfx(outcome.sound);
    } else {
      sfx(outcome.sound);
    }
  }, [walk, alina, sasha, onWalk, mission, done]);

  const goTo = useCallback((point: Point, target: Target | null) => {
    let to = point;
    if (target?.kind === "door") {
      const sides = DOOR_SIDES[target.door.id];
      if (sides && walk.open.includes(target.door.id)) {
        to = [...sides].sort((a, b) => distance(a, alina) - distance(b, alina))[0] ?? point;
      }
    }
    setGoal(target);
    setPath(smoothPath(alina, findPath(alina, to, walk.open), walk.open));
  }, [alina, walk.open]);

  // Walking: one step per tick along the path, then use what was tapped.
  useEffect(() => {
    if (path.length === 0 && !goal) {
      if (frame !== 0) setFrame(0);
      return;
    }
    const timer = window.setTimeout(() => {
      const next = path[0];
      if (!next) {
        if (goal && distance(alina, targetPoint(goal)) < 110) interact(goal);
        // Arrived: she turns to what she came for, he turns to her.
        if (goal) setAlina((a) => ({ ...a, direction: directionFromDelta(targetPoint(goal).x - a.x, targetPoint(goal).y - a.y) }));
        setSasha((s) => ({ ...s, direction: directionFromDelta(alina.x - s.x, alina.y - s.y) }));
        setGoal(null);
        setFrame(0);
        return;
      }
      const dx = next.x - alina.x;
      const dy = next.y - alina.y;
      const length = Math.hypot(dx, dy);
      const step = Math.min(STEP, length);
      const moved = length <= STEP ? next : { x: alina.x + (dx / length) * step, y: alina.y + (dy / length) * step };
      if (length <= STEP) setPath(path.slice(1));
      if (length < 0.5) return;
      setAlina({ ...moved, direction: turn(alina.direction, dx, dy) });
      if (frame % 4 === 0) sfx("footstep");
      setFrame((f) => f + 1);
    }, path.length ? 30 : 0);
    return () => window.clearTimeout(timer);
  }, [path, goal, alina, frame, interact]);

  // Sasha is an independent NPC: he picks a reachable point on the current
  // connected floor area, walks there around obstacles, then pauses before wandering again.
  useEffect(() => {
    if (!sashaRoams) {
      if (sashaPath.length) setSashaPath([]);
      if (sashaFrame !== 0) setSashaFrame(0);
      return;
    }

    const timer = window.setTimeout(() => {
      if (sashaPath.length === 0) {
        const destinations: Array<{ point: Point; path: Point[] }> = [];
        for (let attempt = 0; attempt < 36; attempt++) {
          const floor = FLOORS[Math.floor(Math.random() * FLOORS.length)];
          if (!floor) continue;
          const point = {
            x: floor.x + 8 + Math.random() * Math.max(1, floor.w - 16),
            y: floor.y + 8 + Math.random() * Math.max(1, floor.h - 16),
          };
          if (!canStand(point, walk.open) || distance(point, alina) < 90) continue;
          const route = findPath(sasha, point, walk.open);
          const end = route[route.length - 1];
          if (!end || distance(end, point) > 22 || distance(point, sasha) < 65) continue;
          destinations.push({ point, path: smoothPath(sasha, route, walk.open) });
        }
        const choice = destinations[Math.floor(Math.random() * destinations.length)];
        if (choice?.path.length) {
          setSashaPath(choice.path);
          setSashaFrame(0);
        } else {
          // Retry after a short pause if the current room has no suitable destination.
          setSashaFrame((f) => f + 1);
        }
        return;
      }

      const waypoint = sashaPath[0];
      if (!waypoint) {
        setSashaPath([]);
        return;
      }
      const dx = waypoint.x - sasha.x;
      const dy = waypoint.y - sasha.y;
      const length = Math.hypot(dx, dy);
      if (length < 0.5) {
        setSashaPath(sashaPath.slice(1));
        return;
      }
      const pace = Math.min(4.5, length);
      const moved = stepBy(sasha, (dx / length) * pace, (dy / length) * pace, walk.open);
      if (distance(moved, sasha) < 0.1) {
        setSashaPath([]);
        setSashaFrame(0);
        return;
      }
      setSasha({ ...moved, direction: turn(sasha.direction, dx, dy) });
      if (length <= pace + 0.5) setSashaPath(sashaPath.slice(1));
      setSashaFrame((f) => f + 1);
    }, sashaPath.length ? 55 : 1200 + Math.random() * 1200);

    return () => window.clearTimeout(timer);
  }, [sashaRoams, sashaPath, sasha, sashaFrame, walk.open, alina]);

  const handleTap = (event: MouseEvent<SVGSVGElement>) => {
    const matrix = svgRef.current?.getScreenCTM();
    if (!matrix) return;
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const targets: Target[] = [
      ...DOORS.map((door): Target => ({ kind: "door", door })),
      ...SPOTS.map((spot): Target => ({ kind: "spot", spot })),
    ];
    const hit = targets
      .filter((t) => distance(targetPoint(t), p) < TAP_RADIUS)
      .sort((a, b) => distance(targetPoint(a), p) - distance(targetPoint(b), p))[0] ?? null;
    goTo(hit ? targetPoint(hit) : { x: p.x, y: p.y }, hit);
  };

  const near = nearestTarget(alina);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const move = ["arrowleft", "a", "ф"].includes(k) ? [-24, 0]
        : ["arrowright", "d", "в"].includes(k) ? [24, 0]
        : ["arrowup", "w", "ц"].includes(k) ? [0, -24]
        : ["arrowdown", "s", "ы"].includes(k) ? [0, 24]
        : null;
      if (move) {
        e.preventDefault();
        setGoal(null);
        const to = stepBy(alina, move[0] ?? 0, move[1] ?? 0, walk.open);
        setPath(to === alina ? [] : [{ x: to.x, y: to.y }]);
      } else if (near && (k === "e" || k === "у" || k === "enter")) {
        e.preventDefault();
        interact(near);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [alina, walk.open, near, interact]);

  const step = path.length ? Math.floor(frame / 5) : null;
  const sashaStep = sashaPath.length && sashaFrame > 0 ? Math.floor(sashaFrame / 5) : null;
  const actionText = !near ? "Подойди к кружку или двери"
    : near.kind === "spot" ? `Осмотреть: ${near.spot.label}`
    : near.door.id === "wardrobe" && walk.open.includes("wardrobe") ? "Шкаф уже открыт"
    : `${walk.open.includes(near.door.id) ? "Закрыть" : "Открыть"}: ${near.door.label}`;
  return (
    <section className="flex flex-col gap-2 px-2 py-2" aria-label="Пиксельная прогулка по квартире">
      <div className="flex items-start justify-between gap-2 border-2 border-primary bg-card px-3 py-2 font-body text-card-foreground">
        <div>
          <p className="font-pixel text-[10px] text-neon-cyan">ЗАДАНИЕ</p>
          <p className="text-lg">{missionText(mission, walk)}</p>
        </div>
        {done ? null : <button type="button" onClick={() => onFinish(false)} className="pixel-btn min-h-10 shrink-0 bg-secondary px-3 text-base text-secondary-foreground">Пропустить</button>}
      </div>
      <div className="relative w-full overflow-hidden border-[3px] border-[#9b78a8] bg-[#21172c]">
        <svg ref={svgRef} onClick={handleTap} viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} role="img" aria-label="Квартира: спальня, коридор, кухня, прихожая и гостиная" className="block h-auto w-full touch-manipulation select-none">
          <image href={apartmentAsset.url} x="0" y="0" width={WORLD.w} height={WORLD.h} preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
          <FurnitureLayer />
          {DOORS.map((door) => door.passage && !walk.open.includes(door.id) ? (
            <rect key={door.id} x={door.passage.x + door.passage.w / 2 - 10} y={door.passage.y} width="20" height={door.passage.h} fill="#7a4a63" stroke="#f3b7dc" strokeWidth="3" />
          ) : null)}
          {[...DOORS.map((door): Target => ({ kind: "door", door })), ...SPOTS.map((spot): Target => ({ kind: "spot", spot }))].map((t) => {
            const p = targetPoint(t);
            const done = t.kind === "spot" && walk.searched.includes(t.spot.id);
            const icon = t.kind === "spot" ? (done ? "✓" : "?")
              : walk.open.includes(t.door.id) ? "↔"
              : t.door.id === "wardrobe" && !walk.items.includes("key") ? "🔒" : "🚪";
            return (
              <g key={targetLabel(t)} aria-label={targetLabel(t)}>
                <circle cx={p.x} cy={p.y} r="22" fill={done ? "#6d5a78" : "#f2a4d1"} opacity=".88" stroke={near && sameTarget(near, t) ? "#ffe9a8" : "#ffe4f5"} strokeWidth={near && sameTarget(near, t) ? 7 : 3} />
                <text x={p.x} y={p.y + 8} textAnchor="middle" fontSize="23" fill="#2a1733">{icon}</text>
              </g>
            );
          })}
          {sasha.y <= alina.y ? <PixelAvatar who="sasha" hero={sasha} step={sashaStep} set={sprites?.sasha} /> : null}
          <PixelAvatar who="alina" hero={alina} step={step} set={sprites?.alina} />
          {sasha.y > alina.y ? <PixelAvatar who="sasha" hero={sasha} step={sashaStep} set={sprites?.sasha} /> : null}
        </svg>
        <div className="absolute right-2 top-2 flex flex-col items-end gap-2">
          <button type="button" onClick={() => setWholeMap((v) => !v)} className="pixel-btn bg-night/90 px-2 py-1 font-body text-sm text-white">{wholeMap ? "Ближе" : "Вся квартира"}</button>
          <button type="button" onClick={() => { setSashaRoams((v) => !v); setSashaPath([]); setSashaFrame(0); }} className="pixel-btn bg-night/90 px-2 py-1 font-body text-sm text-white">{sashaRoams ? "Саша: гуляет" : "Саша: отдыхает"}</button>
        </div>
      </div>
      {done ? (
        <button type="button" onClick={() => onFinish(true)} className="pixel-btn min-h-11 bg-primary px-4 font-body text-lg font-bold text-primary-foreground">Продолжить историю →</button>
      ) : (
        <button type="button" onClick={() => near && interact(near)} disabled={!near} className="pixel-btn min-h-11 bg-primary px-4 font-body text-base font-bold text-primary-foreground disabled:opacity-40">{actionText}</button>
      )}
      <div className="min-h-16 border-2 border-secondary bg-card px-3 py-2 font-body text-base text-card-foreground" aria-live="polite">{message}</div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-pixel text-[10px] text-neon-cyan">РЮКЗАК</span>
        {walk.items.length ? walk.items.map((item) => <span key={item} className="pixel-btn bg-night/90 px-3 py-1 font-body text-sm text-white">✦ {ITEM_LABELS[item]}</span>) : <span className="font-body text-sm text-muted-foreground">пока пусто</span>}
      </div>
    </section>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";
import type { Dispatch, MouseEvent, SetStateAction } from "react";
import apartmentAsset from "@/assets/apartment/apartment.webp.asset.json";
import charactersAsset from "@/assets/apartment/characters.png.asset.json";
import {
  DOORS, ITEM_LABELS, SPOTS, START, TASK_TEXT, WORLD,
  FLOORS, canStand, findPath, nearestTarget, newWalk, searchSpot, smoothPath, stepBy, useDoor as toggleDoor,
} from "@/game/apartment";
import type { Door, Point, Target, Walk } from "@/game/apartment";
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
    const scale = height / set.height;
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

export function ApartmentExplore({ walk, onWalk, onClose }: {
  walk: Walk;
  onWalk: Dispatch<SetStateAction<Walk>>;
  onClose: () => void;
}) {
  const [alina, setAlina] = useState<Hero>({ ...START, direction: "front" });
  const [sasha, setSasha] = useState<Hero>({ x: START.x + 90, y: START.y, direction: "side-left" });
  const [path, setPath] = useState<Point[]>([]);
  const [goal, setGoal] = useState<Target | null>(null);
  const [frame, setFrame] = useState(0);
  const [sashaFrame, setSashaFrame] = useState(0);
  const [sashaPath, setSashaPath] = useState<Point[]>([]);
  const [sashaRoams, setSashaRoams] = useState(true);
  const [wholeMap, setWholeMap] = useState(false);
  const [message, setMessage] = useState("Коснись пола, чтобы идти. Коснись кружка или двери — Алина подойдёт и проверит.");
  const sprites = useWalkSprites(characterSheet);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Mutable simulation state keeps the animation loop independent from React renders.
  const alinaRef = useRef<Hero>(alina);
  const sashaRef = useRef<Hero>(sasha);
  const pathRef = useRef<Point[]>(path);
  const goalRef = useRef<Target | null>(goal);
  const sashaPathRef = useRef<Point[]>(sashaPath);
  const sashaRoamsRef = useRef(sashaRoams);
  const openRef = useRef(walk.open);
  const interactRef = useRef<(target: Target) => void>(() => undefined);
  const frameRef = useRef(frame);
  const sashaFrameRef = useRef(sashaFrame);
  const sashaPauseRef = useRef(1200);

  // React remains the UI source of truth; refs provide the latest snapshot to the fixed-step loop.
  alinaRef.current = alina;
  sashaRef.current = sasha;
  pathRef.current = path;
  goalRef.current = goal;
  sashaPathRef.current = sashaPath;
  sashaRoamsRef.current = sashaRoams;
  openRef.current = walk.open;
  frameRef.current = frame;
  sashaFrameRef.current = sashaFrame;

  const initialCamera = {
    x: Math.max(0, Math.min(WORLD.w - CAMERA.w, START.x - CAMERA.w / 2)),
    y: Math.max(0, Math.min(WORLD.h - CAMERA.h, START.y - CAMERA.h / 2)),
  };
  const [camera, setCamera] = useState(initialCamera);
  const cameraRef = useRef(camera);
  const cameraTargetRef = useRef(camera);
  cameraTargetRef.current = wholeMap ? { x: 0, y: 0 } : {
    x: Math.max(0, Math.min(WORLD.w - CAMERA.w, alina.x - CAMERA.w / 2)),
    y: Math.max(0, Math.min(WORLD.h - CAMERA.h, alina.y - CAMERA.h / 2)),
  };

  const view = wholeMap
    ? { x: 0, y: 0, w: WORLD.w, h: WORLD.h }
    : { x: camera.x, y: camera.y, w: CAMERA.w, h: CAMERA.h };

  const interact = useCallback((target: Target) => {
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
    setMessage(outcome.message);
    sfx(outcome.sound);
  }, [walk, alina, sasha, onWalk]);
  interactRef.current = interact;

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

  // One fixed 30 ms simulation step drives both characters. Rendering cadence no longer
  // determines movement speed, and the loop is created only once.
  useEffect(() => {
    const FIXED_STEP = 30;
    let animationId = 0;
    let previousTime = 0;
    let accumulator = 0;

    const tick = () => {
      const currentPath = pathRef.current;
      const currentGoal = goalRef.current;
      const currentAlina = alinaRef.current;

      if (currentPath.length > 0) {
        const next = currentPath[0];
        if (next) {
          const dx = next.x - currentAlina.x;
          const dy = next.y - currentAlina.y;
          const length = Math.hypot(dx, dy);
          if (length < 0.5) {
            pathRef.current = currentPath.slice(1);
            setPath(pathRef.current);
          } else {
            const distanceToMove = Math.min(STEP, length);
            const moved = length <= STEP
              ? next
              : { x: currentAlina.x + (dx / length) * distanceToMove, y: currentAlina.y + (dy / length) * distanceToMove };
            if (length <= STEP) {
              pathRef.current = currentPath.slice(1);
              setPath(pathRef.current);
            }
            const updated: Hero = { ...moved, direction: turn(currentAlina.direction, dx, dy) };
            alinaRef.current = updated;
            setAlina(updated);
            frameRef.current += 1;
            setFrame(frameRef.current);
          }
        }
      } else if (currentGoal) {
        if (distance(currentAlina, targetPoint(currentGoal)) < 110) interactRef.current(currentGoal);
        const facing = directionFromDelta(targetPoint(currentGoal).x - currentAlina.x, targetPoint(currentGoal).y - currentAlina.y);
        const updatedAlina = { ...currentAlina, direction: facing };
        const currentSasha = sashaRef.current;
        const updatedSasha = { ...currentSasha, direction: directionFromDelta(currentAlina.x - currentSasha.x, currentAlina.y - currentSasha.y) };
        alinaRef.current = updatedAlina;
        sashaRef.current = updatedSasha;
        setAlina(updatedAlina);
        setSasha(updatedSasha);
        goalRef.current = null;
        setGoal(null);
        frameRef.current = 0;
        setFrame(0);
      } else if (frameRef.current !== 0) {
        frameRef.current = 0;
        setFrame(0);
      }

      if (!sashaRoamsRef.current) {
        if (sashaPathRef.current.length) {
          sashaPathRef.current = [];
          setSashaPath([]);
        }
        if (sashaFrameRef.current !== 0) {
          sashaFrameRef.current = 0;
          setSashaFrame(0);
        }
        return;
      }

      const currentSashaPath = sashaPathRef.current;
      const currentSasha = sashaRef.current;
      if (currentSashaPath.length === 0) {
        sashaPauseRef.current -= FIXED_STEP;
        if (sashaPauseRef.current <= 0) {
          const destinations: Array<{ point: Point; path: Point[] }> = [];
          for (let attempt = 0; attempt < 36; attempt++) {
            const floor = FLOORS[Math.floor(Math.random() * FLOORS.length)];
            if (!floor) continue;
            const point = {
              x: floor.x + 8 + Math.random() * Math.max(1, floor.w - 16),
              y: floor.y + 8 + Math.random() * Math.max(1, floor.h - 16),
            };
            if (!canStand(point, openRef.current) || distance(point, alinaRef.current) < 90) continue;
            const route = findPath(currentSasha, point, openRef.current);
            const end = route[route.length - 1];
            if (!end || distance(end, point) > 22 || distance(point, currentSasha) < 65) continue;
            destinations.push({ point, path: smoothPath(currentSasha, route, openRef.current) });
          }
          const choice = destinations[Math.floor(Math.random() * destinations.length)];
          if (choice?.path.length) {
            sashaPathRef.current = choice.path;
            setSashaPath(choice.path);
            sashaFrameRef.current = 0;
            setSashaFrame(0);
          }
          sashaPauseRef.current = 1200 + Math.random() * 1200;
        }
        return;
      }

      const waypoint = currentSashaPath[0];
      if (!waypoint) {
        sashaPathRef.current = [];
        setSashaPath([]);
        sashaPauseRef.current = 1200;
        return;
      }
      const dx = waypoint.x - currentSasha.x;
      const dy = waypoint.y - currentSasha.y;
      const length = Math.hypot(dx, dy);
      if (length < 0.5) {
        sashaPathRef.current = currentSashaPath.slice(1);
        setSashaPath(sashaPathRef.current);
        return;
      }
      const pace = Math.min(4.5, length);
      const moved = stepBy(currentSasha, (dx / length) * pace, (dy / length) * pace, openRef.current);
      if (distance(moved, currentSasha) < 0.1) {
        sashaPathRef.current = [];
        setSashaPath([]);
        sashaFrameRef.current = 0;
        setSashaFrame(0);
        sashaPauseRef.current = 1200;
        return;
      }
      const updatedSasha: Hero = { ...moved, direction: turn(currentSasha.direction, dx, dy) };
      sashaRef.current = updatedSasha;
      setSasha(updatedSasha);
      if (length <= pace + 0.5) {
        sashaPathRef.current = currentSashaPath.slice(1);
        setSashaPath(sashaPathRef.current);
      }
      sashaFrameRef.current += 1;
      setSashaFrame(sashaFrameRef.current);
    };

    const animate = (now: number) => {
      if (previousTime === 0) previousTime = now;
      accumulator += Math.min(now - previousTime, 100);
      previousTime = now;
      while (accumulator >= FIXED_STEP) {
        tick();
        accumulator -= FIXED_STEP;
      }
      animationId = window.requestAnimationFrame(animate);
    };

    animationId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(animationId);
  }, []);

  // Smooth camera easing is independent from the simulation tick. Integer viewBox
  // coordinates keep the pixel-art background and furniture from sub-pixel shimmer.
  useEffect(() => {
    let animationId = 0;
    const follow = () => {
      const current = cameraRef.current;
      const target = cameraTargetRef.current;
      const next = {
        x: Math.round(Math.abs(target.x - current.x) < 0.6 ? target.x : current.x + (target.x - current.x) * 0.18),
        y: Math.round(Math.abs(target.y - current.y) < 0.6 ? target.y : current.y + (target.y - current.y) * 0.18),
      };
      if (next.x !== current.x || next.y !== current.y) {
        cameraRef.current = next;
        setCamera(next);
      }
      animationId = window.requestAnimationFrame(follow);
    };
    animationId = window.requestAnimationFrame(follow);
    return () => window.cancelAnimationFrame(animationId);
  }, []);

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
  const restart = () => {
    onWalk(newWalk());
    setAlina({ ...START, direction: "front" });
    setSasha({ x: START.x + 90, y: START.y, direction: "side-left" });
    setPath([]);
    setGoal(null);
    setSashaPath([]);
    setSashaFrame(0);
    setMessage("Начинаем заново. Где же розовый ключ?");
  };

  return (
    <section className="flex flex-col gap-2 px-2 py-2" aria-label="Пиксельная прогулка по квартире">
      <div className="flex items-start justify-between gap-2 border-2 border-primary bg-card px-3 py-2 font-body text-card-foreground">
        <div>
          <p className="font-pixel text-[10px] text-neon-cyan">ЗАДАНИЕ</p>
          <p className="text-lg">{TASK_TEXT[walk.task]}</p>
        </div>
        <button type="button" onClick={onClose} className="pixel-btn min-h-10 shrink-0 bg-secondary px-3 text-base text-secondary-foreground">К сюжету ×</button>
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
      <button type="button" onClick={() => near && interact(near)} disabled={!near} className="pixel-btn min-h-11 bg-primary px-4 font-body text-base font-bold text-primary-foreground disabled:opacity-40">{actionText}</button>
      <div className="min-h-16 border-2 border-secondary bg-card px-3 py-2 font-body text-base text-card-foreground" aria-live="polite">{message}</div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-pixel text-[10px] text-neon-cyan">РЮКЗАК</span>
        {walk.items.length ? walk.items.map((item) => <span key={item} className="pixel-btn bg-night/90 px-3 py-1 font-body text-sm text-white">✦ {ITEM_LABELS[item]}</span>) : <span className="font-body text-sm text-muted-foreground">пока пусто</span>}
      </div>
      {walk.task === "done" ? <button type="button" onClick={restart} className="pixel-btn min-h-11 bg-secondary px-4 font-body text-base text-secondary-foreground">Пройти заново</button> : null}
    </section>
  );
}

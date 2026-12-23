import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent } from "react";
import apartmentMap from "@/assets/apartment/apartment-map.jpg";

type Point = { x: number; y: number };
type DoorId = "bedroom" | "kitchen" | "storage" | "living";
type Door = { id: DoorId; x: number; y: number; label: string; room: string; locked?: boolean };
type SearchSpot = { id: string; x: number; y: number; label: string; result: string; item?: string };

const W = 800;
const H = 600;
const DOORS: Door[] = [
  { id: "bedroom", x: 330, y: 205, label: "Дверь в спальню", room: "СПАЛЬНЯ" },
  { id: "kitchen", x: 465, y: 205, label: "Дверь на кухню", room: "КУХНЯ" },
  { id: "storage", x: 255, y: 390, label: "Дверь в комнату с коробками", room: "КОМНАТА С КОРОБКАМИ", locked: true },
  { id: "living", x: 465, y: 420, label: "Дверь в гостиную", room: "ГОСТИНАЯ" },
];
const SEARCH_SPOTS: SearchSpot[] = [
  { id: "plant", x: 350, y: 170, label: "Цветочный горшок у окна", result: "Под листьями что-то блеснуло. Ты нашла маленький розовый ключ!", item: "key" },
  { id: "shelf", x: 95, y: 430, label: "Стеллаж с книгами", result: "Между книг спрятана записка: «Ищи там, где всегда тепло и пахнет цветами»." },
  { id: "boxes", x: 205, y: 500, label: "Коробки после переезда", result: "В коробке только гирлянда, пара носков и фантик. Зато гирлянда целая." },
  { id: "sofa", x: 585, y: 485, label: "Диван", result: "Под подушкой нашлась кошачья игрушка. Рыжий явно будет доволен.", item: "toy" },
  { id: "table", x: 625, y: 535, label: "Журнальный столик", result: "На столике две кружки и маленькая фотография вас двоих." },
  { id: "fridge", x: 710, y: 220, label: "Холодильник", result: "На полке лежит записка и любимый йогурт. Ключа тут нет." },
];

function PixelAvatar({ who, x, y, facing }: { who: "alina" | "sasha"; x: number; y: number; facing: number }) {
  const alina = who === "alina";
  return (
    <g transform={`translate(${x} ${y}) scale(${facing} 1)`} shapeRendering="crispEdges">
      <ellipse cx="0" cy="2" rx="13" ry="4" fill="#100a19" opacity=".55" />
      {alina ? (
        <>
          <path d="M-10 -43h20v9h5v23h-4v9h-5v-5H4v8h-8v-5h-5v-8h-5v-10h-4v-16h5z" fill="#211321" stroke="#100b16" strokeWidth="2"/>
          <path d="M-9 -39h5v-4h9v4h6v10h-4v-7H-6v8h-5z" fill="#39243a"/>
          <path d="M-7 -39h14v15H-7z" fill="#e9b8b4"/>
          <path d="M-9 -41h18v6h-4v-2H-2v3h-7z" fill="#2a192b"/>
          <path d="M-8 -34h4v4h-4zM4 -34h4v4H4z" fill="#241727"/>
          <path d="M-8 -31h7v5h-7zM2 -31h7v5H2z" fill="none" stroke="#110d18" strokeWidth="2"/>
          <path d="M-1 -29h3" stroke="#110d18" strokeWidth="2"/>
          <path d="M-2 -24h4" stroke="#a96876" strokeWidth="1"/>
          <path d="M-8 -22h16l5 7-3 13H-10l-3-13z" fill="#17131f" stroke="#100b16" strokeWidth="2"/>
          <path d="M-8 -21h5v4h-5zM3 -21h5v4H3z" fill="#3a293d"/>
          <path d="M-12 -16h4v9h-4zM8 -16h4v9H8z" fill="#241a2b"/>
          <path d="M-9 -3h18l3 8H-12z" fill="#211725" stroke="#100b16" strokeWidth="2"/>
          <path d="M-6 -2v8M0 -2v8M6 -2v8" stroke="#4a344d" strokeWidth="1"/>
          <path d="M-7 5h5v8h-5zM2 5h5v8H2z" fill="#e6d7e4"/>
          <path d="M-9 12h8v4h-9zM1 12h8v4H1z" fill="#393044" stroke="#120d19" strokeWidth="1"/>
          <path d="M-9 14h8M1 14h8" stroke="#eee1ed" strokeWidth="1"/>
          <path d="M-11 -35h3v18h-3v7h-3v-18h3zM9 -35h3v19h-3v6H6v-18h3z" fill="#2b1a2c"/>
          <path d="M-10 -34h2v8h-2zM10 -32h2v7h-2z" fill="#5a3a57"/>
        </>
      ) : (
        <>
          <path d="M-8 -40h16v15h-16z" fill="#d9a8a2" stroke="#211722" strokeWidth="2"/>
          <path d="M-7 -39h14v4H-7z" fill="#c38f91"/>
          <path d="M-6 -31h4v2h-4zM2 -31h4v2H2z" fill="#211722"/>
          <path d="M-2 -25h4" stroke="#98616b" strokeWidth="1"/>
          <path d="M-8 -23h16l7 7-3 14H-12l-3-14z" fill="#17141f" stroke="#100b16" strokeWidth="2"/>
          <path d="M-7 -22h14v4H-7z" fill="#2a2431"/>
          <path d="M-13 -16h5v10h-5zM8 -16h5v10H8z" fill="#211b29"/>
          <path d="M-10 -2h20l-2 12h-6l-2-7-2 7h-7z" fill="#211d29" stroke="#100b16" strokeWidth="2"/>
          <path d="M-9 2h5v4h-5zM4 2h5v4H4z" fill="#3b3443"/>
          <path d="M-8 10h7v5h-8zM2 10h7v5H2z" fill="#37313e" stroke="#100b16" strokeWidth="1"/>
          <path d="M-9 14h8M1 14h8" stroke="#d7cbdc" strokeWidth="2"/>
        </>
      )}
    </g>
  );
}

export function ApartmentExplore({ onClose, spriteName }: { onClose: () => void; spriteName: string }) {
  const [pos, setPos] = useState<Point>({ x: 390, y: 315 });
  const [facing, setFacing] = useState(1);
  const [message, setMessage] = useState("Новая задача: найди розовый ключ от комнаты с коробками. Осматривай мебель и заглядывай в ящики.");
  const [inventory, setInventory] = useState<string[]>([]);
  const [searched, setSearched] = useState<string[]>([]);
  const [openDoors, setOpenDoors] = useState<DoorId[]>(["bedroom", "kitchen", "living"]);
  const [companion, setCompanion] = useState<Point>({ x: 425, y: 315 });
  const [destination, setDestination] = useState<Point | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const positionRef = useRef(pos);
  const movementTimer = useRef<ReturnType<typeof window.setInterval> | null>(null);

  useEffect(() => {
    positionRef.current = pos;
    setCompanion(previous => {
      const dx = pos.x - previous.x;
      const dy = pos.y - previous.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 28) return previous;
      const step = Math.min(13, distance - 22);
      return { x: previous.x + (dx / distance) * step, y: previous.y + (dy / distance) * step };
    });
  }, [pos]);

  const room = useMemo(() => {
    if (pos.x < 330 && pos.y < 250) return "СПАЛЬНЯ";
    if (pos.x > 455 && pos.y < 250) return "КУХНЯ";
    if (pos.x < 280 && pos.y > 360) return "КОМНАТА С КОРОБКАМИ";
    if (pos.x > 470 && pos.y > 360) return "ГОСТИНАЯ";
    return "КОРИДОР";
  }, [pos]);

  const move = useCallback((dx: number, dy: number) => {
    setPos(p => {
      const nx = Math.max(24, Math.min(W - 24, p.x + dx));
      const ny = Math.max(30, Math.min(H - 35, p.y + dy));
      // Furniture and walls: keep the walkable central paths clear.
      const blockedFurniture = [
        { x: 28, y: 40, w: 210, h: 150 }, { x: 250, y: 25, w: 210, h: 110 },
        { x: 600, y: 35, w: 170, h: 220 }, { x: 70, y: 390, w: 155, h: 130 },
        { x: 600, y: 395, w: 170, h: 140 }, { x: 225, y: 445, w: 155, h: 90 },
      ].some(b => nx > b.x - 12 && nx < b.x + b.w + 12 && ny > b.y - 8 && ny < b.y + b.h + 8);
      const blockedDoor = DOORS.some(d => !openDoors.includes(d.id) && nx > d.x - 20 && nx < d.x + 20 && ny > d.y - 25 && ny < d.y + 25);
      if (blockedFurniture || blockedDoor) return p;
      return { x: nx, y: ny };
    });
    if (dx) setFacing(dx > 0 ? 1 : -1);
  }, [openDoors]);

  const setWalkTarget = useCallback((point: Point) => {
    setDestination({
      x: Math.max(24, Math.min(W - 24, point.x)),
      y: Math.max(30, Math.min(H - 35, point.y)),
    });
  }, []);

  useEffect(() => {
    if (!destination) return;
    const timer = window.setInterval(() => {
      const current = positionRef.current;
      const dx = destination.x - current.x;
      const dy = destination.y - current.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 5) {
        setDestination(null);
        return;
      }
      const step = Math.min(5, distance);
      const nx = current.x + (dx / distance) * step;
      const ny = current.y + (dy / distance) * step;
      const blockedFurniture = [
        { x: 28, y: 40, w: 210, h: 150 }, { x: 250, y: 25, w: 210, h: 110 },
        { x: 600, y: 35, w: 170, h: 220 }, { x: 70, y: 390, w: 155, h: 130 },
        { x: 600, y: 395, w: 170, h: 140 }, { x: 225, y: 445, w: 155, h: 90 },
      ].some(b => nx > b.x - 12 && nx < b.x + b.w + 12 && ny > b.y - 8 && ny < b.y + b.h + 8);
      const blockedDoor = DOORS.some(d => !openDoors.includes(d.id) && nx > d.x - 20 && nx < d.x + 20 && ny > d.y - 25 && ny < d.y + 25);
      if (blockedFurniture || blockedDoor) {
        setDestination(null);
        return;
      }
      if (dx) setFacing(dx > 0 ? 1 : -1);
      positionRef.current = { x: nx, y: ny };
      setPos({ x: nx, y: ny });
    }, 30);
    return () => window.clearInterval(timer);
  }, [destination, openDoors]);

  const handleMapTap = useCallback((event: MouseEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * W;
    const y = ((event.clientY - rect.top) / rect.height) * H;
    setWalkTarget({ x, y });
  }, [setWalkTarget]);

  const startMove = useCallback((dx: number, dy: number) => {
    if (movementTimer.current) window.clearInterval(movementTimer.current);
    move(dx, dy);
    movementTimer.current = window.setInterval(() => move(dx, dy), 115);
  }, [move]);

  const stopMove = useCallback(() => {
    if (movementTimer.current) window.clearInterval(movementTimer.current);
    movementTimer.current = null;
  }, []);

  useEffect(() => () => stopMove(), [stopMove]);

  const nearest = useMemo(() => {
    const candidates = [
      ...DOORS.map(d => ({ id: d.id, x: d.x, y: d.y, label: d.label, type: "door" as const })),
      ...SEARCH_SPOTS.map(s => ({ id: s.id, x: s.x, y: s.y, label: s.label, type: "search" as const })),
    ];
    return candidates.map(c => ({ ...c, distance: Math.hypot(pos.x - c.x, pos.y - c.y) }))
      .filter(c => c.distance < 78).sort((a, b) => a.distance - b.distance)[0] ?? null;
  }, [pos]);

  const interact = useCallback(() => {
    if (!nearest) { setMessage("Подойди поближе к двери или предмету, чтобы взаимодействовать."); return; }
    if (nearest.type === "door") {
      const door = DOORS.find(d => d.id === nearest.id)!;
      const isOpen = openDoors.includes(door.id);
      if (door.locked && !inventory.includes("key")) {
        setMessage("Дверь заперта. Нужен маленький ключ — попробуй поискать его в квартире.");
        return;
      }
      setOpenDoors(prev => isOpen ? prev.filter(id => id !== door.id) : [...prev, door.id]);
      setMessage(isOpen ? `${door.label} закрыта.` : `${door.label} открыта. Теперь можно пройти в комнату «${door.room}».`);
      return;
    }
    const spot = SEARCH_SPOTS.find(s => s.id === nearest.id)!;
    if (searched.includes(spot.id)) { setMessage("Ты уже осматривала это место. Здесь больше ничего нет."); return; }
    setSearched(prev => [...prev, spot.id]);
    setMessage(spot.result);
    if (spot.item) {
      setInventory(prev => prev.includes(spot.item!) ? prev : [...prev, spot.item!]);
      if (spot.item === "key") setMessage("Нашла розовый ключ! Теперь можно открыть комнату с коробками. ♥");
    }
  }, [nearest, openDoors, inventory, searched]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["arrowleft", "a", "ф"].includes(k)) { e.preventDefault(); move(-12, 0); }
      if (["arrowright", "d", "в"].includes(k)) { e.preventDefault(); move(12, 0); }
      if (["arrowup", "w", "ц"].includes(k)) { e.preventDefault(); move(0, -12); }
      if (["arrowdown", "s", "ы"].includes(k)) { e.preventDefault(); move(0, 12); }
      if (k === "e" || k === "enter" || k === " ") { e.preventDefault(); interact(); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [move, interact]);

  const itemLabel = (item: string) => item === "key" ? "Розовый ключ" : "Кошачья игрушка";
  const prompt = nearest ? nearest.type === "door" ? (openDoors.includes(nearest.id as DoorId) ? "E · Закрыть" : "E · Открыть") : "E · Осмотреть" : "Подойди к предмету";
  const completed = inventory.includes("key") && openDoors.includes("storage");

  return (
    <section className="flex flex-col gap-3 px-2 py-2" aria-label="Пиксельное приключение по квартире">
      <div className="flex items-center justify-between gap-2">
        <div><p className="font-pixel text-[10px] text-neon-cyan">ИССЛЕДОВАНИЕ КВАРТИРЫ</p><h2 className="font-pixel text-lg text-primary">{room}</h2></div>
        <button type="button" onClick={onClose} className="pixel-btn min-h-10 bg-secondary px-3 font-body text-base text-secondary-foreground">К сюжету ×</button>
      </div>
      <div className="relative mx-auto w-full overflow-hidden border-[3px] border-[#9b78a8] bg-[#21172c] shadow-[0_8px_0_#100818]">
        <svg ref={svgRef} onClick={handleMapTap} viewBox="0 0 800 600" role="img" aria-label="Квартира с гостиной, кухней, спальней и комнатой с коробками" className="block h-auto w-full select-none">
          <image href={apartmentMap} x="0" y="0" width="800" height="600" preserveAspectRatio="xMidYMid slice" />
          <rect x="8" y="8" width="784" height="584" fill="none" stroke="#bd8eb7" strokeWidth="5" opacity=".8" />
          {DOORS.map(door => (
            <g key={door.id} onClick={e => { e.stopPropagation(); setWalkTarget({ x: door.x - 34, y: door.y + 28 }); }} style={{ cursor: "pointer" }}>
              <rect x={door.x - 19} y={door.y - 18} width="38" height="36" rx="3" fill={openDoors.includes(door.id) ? "#f2a5d0" : "#302038"} stroke="#f3b7dc" strokeWidth="2" opacity=".92" />
              <path d={openDoors.includes(door.id) ? `M${door.x-11} ${door.y+12}v-24h17v24` : `M${door.x-12} ${door.y-13}h24v26h-24z`} fill="none" stroke="#ffe0f2" strokeWidth="2" />
              <circle cx={door.x + 7} cy={door.y} r="2" fill="#ffe3a8" />
              {door.locked && !inventory.includes("key") ? <text x={door.x} y={door.y-25} textAnchor="middle" fontSize="16" fill="#ffd0ed">🔒</text> : null}
            </g>
          ))}
          {SEARCH_SPOTS.map(spot => (
            <g key={spot.id} onClick={e => { e.stopPropagation(); setWalkTarget({ x: spot.x - 34, y: spot.y + 28 }); }} style={{ cursor: "pointer" }}>
              <circle cx={spot.x} cy={spot.y} r="13" fill={searched.includes(spot.id) ? "#6d5a78" : "#f2a4d1"} opacity=".85" stroke="#ffe4f5" strokeWidth="2" strokeDasharray="3 3" />
              <text x={spot.x} y={spot.y+5} textAnchor="middle" fontSize="13" fill="#2a1733">{searched.includes(spot.id) ? "✓" : "?"}</text>
            </g>
          ))}
          <g transform={`translate(${companion.x} ${companion.y - 5}) scale(1.35)`}><PixelAvatar who="sasha" x={0} y={0} facing={1} /></g>
          <g transform={`translate(${pos.x} ${pos.y}) scale(1.35)`}><PixelAvatar who="alina" x={0} y={0} facing={facing} /></g>
          {nearest ? (
            <g pointerEvents="none">
              <rect x={Math.max(8, Math.min(640, nearest.x - 85))} y={Math.max(8, nearest.y - 55)} width="170" height="28" rx="5" fill="#1a1025" stroke="#f0a7d1" strokeWidth="2" />
              <text x={Math.max(93, Math.min(725, nearest.x))} y={Math.max(27, nearest.y - 36)} textAnchor="middle" fontSize="13" fill="#ffe3f2">{prompt}</text>
            </g>
          ) : null}
          <g pointerEvents="none">
            <rect x="14" y="14" width="270" height="56" rx="7" fill="#1b1028" stroke="#d58bb9" strokeWidth="2" opacity=".94" />
            <text x="28" y="36" fill="#ffb9df" fontSize="12" fontWeight="bold">ЗАДАНИЕ</text>
            <text x="28" y="55" fill="#fff0f8" fontSize="13">{completed ? "Спальня открыта! Задание выполнено ♥" : inventory.includes("key") ? "Открой комнату с коробками" : "Найди розовый ключ от комнаты с коробками"}</text>
            <rect x="650" y="14" width="136" height="56" rx="7" fill="#1b1028" stroke="#d58bb9" strokeWidth="2" opacity=".94" />
            <text x="662" y="34" fill="#ffb9df" fontSize="11">РЮКЗАК</text>
            <text x="662" y="55" fill="#fff0f8" fontSize="12">{inventory.length ? inventory.map(itemLabel).join(", ") : "Пока пусто"}</text>
          </g>
        </svg>
        <div className="absolute bottom-2 left-2 rounded-sm border border-white/20 bg-[#160d24]/90 px-2 py-1 font-pixel text-[9px] text-white">ПАЛЕЦ / КЛИК — ИДТИ · E — действие</div>
      </div>
      <div className="min-h-16 border-2 border-secondary bg-card px-3 py-2 font-body text-base text-card-foreground" aria-live="polite">{message}</div>
      <p className="text-center font-body text-sm text-muted-foreground">Коснись любого свободного места на карте — Алина сама дойдёт туда. Нажми на дверь или предмет, чтобы подойти к нему. WASD / стрелки тоже работают.</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-body text-sm text-muted-foreground">Взаимодействие: {prompt}</span>
        <button type="button" onClick={interact} disabled={!nearest} className="pixel-btn min-h-11 bg-primary px-4 font-body text-base font-bold text-primary-foreground disabled:opacity-40">E · Действие</button>
      </div>
      <div className="flex flex-wrap gap-2">{inventory.map(item => <span key={item} className="pixel-btn bg-night/90 px-3 py-1 font-body text-sm text-white">✦ {itemLabel(item)}</span>)}</div>
      <p className="text-center font-body text-sm text-muted-foreground">Коснись места на карте, чтобы пройти туда. Подойди к объекту и нажми «Действие». На компьютере также работают WASD и стрелки.</p>
      <span className="sr-only">{spriteName}</span>
    </section>
  );
}

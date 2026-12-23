import { useCallback, useEffect, useMemo, useState } from "react";
import apartmentMap from "@/assets/apartment/apartment-map.jpg";

type Point = { x: number; y: number };
type DoorId = "bedroom" | "bathroom" | "conservatory";
type Door = { id: DoorId; x: number; y: number; label: string; room: string; locked?: boolean };
type SearchSpot = { id: string; x: number; y: number; label: string; result: string; item?: string };

const W = 800;
const H = 600;
const DOORS: Door[] = [
  { id: "bedroom", x: 580, y: 345, label: "Дверь в спальню", room: "СПАЛЬНЯ", locked: true },
  { id: "bathroom", x: 565, y: 180, label: "Дверь в ванную", room: "ВАННАЯ" },
  { id: "conservatory", x: 290, y: 260, label: "Дверь в оранжерею", room: "ОРАНЖЕРЕЯ" },
];
const SEARCH_SPOTS: SearchSpot[] = [
  { id: "plant", x: 470, y: 112, label: "Большой цветочный горшок", result: "Под листьями что-то блеснуло. Ты нашла маленький розовый ключ!", item: "key" },
  { id: "shelf", x: 125, y: 420, label: "Книжная полка", result: "Между книг спрятана записка: «Ищи там, где всегда тепло и пахнет цветами»." },
  { id: "boxes", x: 300, y: 92, label: "Коробки после переезда", result: "В коробке только гирлянда, пара носков и фантик. Зато гирлянда целая." },
  { id: "sofa", x: 250, y: 455, label: "Диван", result: "Под подушкой нашлась кошачья игрушка. Рыжий явно будет доволен.", item: "toy" },
  { id: "table", x: 330, y: 330, label: "Журнальный столик", result: "На столике две кружки и маленькая фотография вас двоих." },
  { id: "bedside", x: 700, y: 275, label: "Тумбочка", result: "В ящике лежит запасная резинка для волос и чек из магазина." },
];

function PixelAvatar({ who, x, y, facing }: { who: "alina" | "sasha"; x: number; y: number; facing: number }) {
  const alina = who === "alina";
  return (
    <g transform={`translate(${x} ${y}) scale(${facing} 1)`} shapeRendering="crispEdges">
      <ellipse cx="0" cy="37" rx="12" ry="4" fill="#100b19" opacity=".65" />
      {alina ? (
        <>
          <path d="M-10 8h20v17h-20z" fill="#211321"/><path d="M-13 11h5v17h-5zM8 11h5v17h-5z" fill="#211321"/>
          <path d="M-8 5h16v12h-16z" fill="#f0c0b7"/><path d="M-10 3h20v7h-20zM-10 8h4v9h-4zM6 8h4v10h-4z" fill="#291827"/>
          <path d="M-8 9h16v3h-16z" fill="#382034"/><path d="M-6 12h4v2h-4zM3 12h4v2h-4z" fill="#18111b"/>
          <path d="M-8 13h5v2h-5zM3 13h5v2h-5z" fill="none" stroke="#15101b" strokeWidth="1.7"/>
          <path d="M-3 14h6" stroke="#15101b" strokeWidth="1.5"/>
          <path d="M-9 19h18v12h-18z" fill="#17131f"/><path d="M-12 20h5v10h-5zM7 20h5v10h-5z" fill="#241827"/>
          <path d="M-7 31h5v5h-5zM2 31h5v5h-5z" fill="#e9c0bd"/><path d="M-8 35h7v3h-7zM1 35h7v3h-7z" fill="#d8c7d8"/>
          <path d="M-10 5h4v-3h12v3h4v5h-4V7H-6v3h-4z" fill="#2b1b2a"/>
        </>
      ) : (
        <>
          <path d="M-8 5h16v12h-16z" fill="#d7a99f"/><path d="M-8 5h16v4h-16z" fill="#bd8d89"/>
          <path d="M-9 18h18v13h-18z" fill="#17141f"/><path d="M-13 19h5v12h-5zM8 19h5v12h-5z" fill="#1d1924"/>
          <path d="M-7 31h5v6h-5zM2 31h5v6h-5z" fill="#17141f"/><path d="M-8 36h7v2h-7zM1 36h7v2h-7z" fill="#bcaec1"/>
          <path d="M-5 11h3v2h-3zM3 11h3v2h-3z" fill="#211722"/><path d="M-2 15h4" stroke="#855c62" strokeWidth="1"/>
          <path d="M-9 18h18v4h-18z" fill="#24202b"/>
        </>
      )}
    </g>
  );
}

export function ApartmentExplore({ onClose, spriteName }: { onClose: () => void; spriteName: string }) {
  const [pos, setPos] = useState<Point>({ x: 390, y: 315 });
  const [facing, setFacing] = useState(1);
  const [message, setMessage] = useState("Новая задача: найди ключ от спальни. Осматривай предметы — иногда полезное прячется в самых неожиданных местах.");
  const [inventory, setInventory] = useState<string[]>([]);
  const [searched, setSearched] = useState<string[]>([]);
  const [openDoors, setOpenDoors] = useState<DoorId[]>(["bathroom", "conservatory"]);
  const [companion, setCompanion] = useState<Point>({ x: 425, y: 315 });

  useEffect(() => { setCompanion({ x: Math.max(24, pos.x - 34), y: pos.y }); }, [pos]);

  const room = useMemo(() => {
    if (pos.x < 190 && pos.y < 280) return "ОРАНЖЕРЕЯ";
    if (pos.x < 350 && pos.y < 220) return "КУХНЯ";
    if (pos.x > 585 && pos.y < 330) return "ВАННАЯ";
    if (pos.x > 570 && pos.y > 330) return "СПАЛЬНЯ";
    if (pos.y > 410 && pos.x < 390) return "ГОСТИНАЯ";
    return "ПРИХОЖАЯ";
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
      if (spot.item === "key") setMessage("Нашла розовый ключ! Теперь можно открыть дверь в спальню. ♥");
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
  const completed = inventory.includes("key") && openDoors.includes("bedroom");

  return (
    <section className="flex flex-col gap-3 px-2 py-2" aria-label="Пиксельное приключение по квартире">
      <div className="flex items-center justify-between gap-2">
        <div><p className="font-pixel text-[10px] text-neon-cyan">ИССЛЕДОВАНИЕ КВАРТИРЫ</p><h2 className="font-pixel text-lg text-primary">{room}</h2></div>
        <button type="button" onClick={onClose} className="pixel-btn min-h-10 bg-secondary px-3 font-body text-base text-secondary-foreground">К сюжету ×</button>
      </div>
      <div className="relative mx-auto w-full overflow-hidden border-[3px] border-[#9b78a8] bg-[#21172c] shadow-[0_8px_0_#100818]">
        <svg viewBox="0 0 800 600" role="img" aria-label="Квартира с гостиной, кухней, спальней, ванной и оранжереей" className="block h-auto w-full select-none">
          <image href={apartmentMap} x="0" y="0" width="800" height="600" preserveAspectRatio="none" style={{ imageRendering: "pixelated" }} />
          <rect x="8" y="8" width="784" height="584" fill="none" stroke="#bd8eb7" strokeWidth="5" opacity=".8" />
          {DOORS.map(door => (
            <g key={door.id} onClick={() => { setPos({ x: door.x - 35, y: door.y }); }} style={{ cursor: "pointer" }}>
              <rect x={door.x - 19} y={door.y - 18} width="38" height="36" rx="3" fill={openDoors.includes(door.id) ? "#f2a5d0" : "#302038"} stroke="#f3b7dc" strokeWidth="2" opacity=".92" />
              <path d={openDoors.includes(door.id) ? `M${door.x-11} ${door.y+12}v-24h17v24` : `M${door.x-12} ${door.y-13}h24v26h-24z`} fill="none" stroke="#ffe0f2" strokeWidth="2" />
              <circle cx={door.x + 7} cy={door.y} r="2" fill="#ffe3a8" />
              {door.locked && !inventory.includes("key") ? <text x={door.x} y={door.y-25} textAnchor="middle" fontSize="16" fill="#ffd0ed">🔒</text> : null}
            </g>
          ))}
          {SEARCH_SPOTS.map(spot => (
            <g key={spot.id} onClick={() => { setPos({ x: spot.x - 35, y: spot.y }); }} style={{ cursor: "pointer" }}>
              <circle cx={spot.x} cy={spot.y} r="13" fill={searched.includes(spot.id) ? "#6d5a78" : "#f2a4d1"} opacity=".85" stroke="#ffe4f5" strokeWidth="2" strokeDasharray="3 3" />
              <text x={spot.x} y={spot.y+5} textAnchor="middle" fontSize="13" fill="#2a1733">{searched.includes(spot.id) ? "✓" : "?"}</text>
            </g>
          ))}
          <PixelAvatar who="sasha" x={companion.x} y={companion.y - 5} facing={1} />
          <PixelAvatar who="alina" x={pos.x} y={pos.y} facing={facing} />
          {nearest ? (
            <g pointerEvents="none">
              <rect x={Math.max(8, Math.min(640, nearest.x - 85))} y={Math.max(8, nearest.y - 55)} width="170" height="28" rx="5" fill="#1a1025" stroke="#f0a7d1" strokeWidth="2" />
              <text x={Math.max(93, Math.min(725, nearest.x))} y={Math.max(27, nearest.y - 36)} textAnchor="middle" fontSize="13" fill="#ffe3f2">{prompt}</text>
            </g>
          ) : null}
          <g pointerEvents="none">
            <rect x="14" y="14" width="270" height="56" rx="7" fill="#1b1028" stroke="#d58bb9" strokeWidth="2" opacity=".94" />
            <text x="28" y="36" fill="#ffb9df" fontSize="12" fontWeight="bold">ЗАДАНИЕ</text>
            <text x="28" y="55" fill="#fff0f8" fontSize="13">{completed ? "Спальня открыта! Задание выполнено ♥" : inventory.includes("key") ? "Открой дверь в спальню" : "Найди розовый ключ от спальни"}</text>
            <rect x="650" y="14" width="136" height="56" rx="7" fill="#1b1028" stroke="#d58bb9" strokeWidth="2" opacity=".94" />
            <text x="662" y="34" fill="#ffb9df" fontSize="11">РЮКЗАК</text>
            <text x="662" y="55" fill="#fff0f8" fontSize="12">{inventory.length ? inventory.map(itemLabel).join(", ") : "Пока пусто"}</text>
          </g>
        </svg>
        <div className="absolute bottom-2 left-2 rounded-sm border border-white/20 bg-[#160d24]/90 px-2 py-1 font-pixel text-[9px] text-white">WASD / стрелки · E — действие</div>
      </div>
      <div className="min-h-16 border-2 border-secondary bg-card px-3 py-2 font-body text-base text-card-foreground" aria-live="polite">{message}</div>
      <div className="grid grid-cols-3 gap-2">
        <button type="button" onClick={() => move(-18,0)} className="pixel-btn min-h-12 bg-secondary text-2xl text-secondary-foreground">←</button>
        <div className="grid grid-rows-2 gap-1"><button type="button" onClick={() => move(0,-18)} className="pixel-btn bg-secondary text-lg text-secondary-foreground">↑</button><button type="button" onClick={() => move(0,18)} className="pixel-btn bg-secondary text-lg text-secondary-foreground">↓</button></div>
        <button type="button" onClick={() => move(18,0)} className="pixel-btn min-h-12 bg-secondary text-2xl text-secondary-foreground">→</button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-body text-sm text-muted-foreground">Взаимодействие: {prompt}</span>
        <button type="button" onClick={interact} disabled={!nearest} className="pixel-btn min-h-11 bg-primary px-4 font-body text-base font-bold text-primary-foreground disabled:opacity-40">E · Действие</button>
      </div>
      <div className="flex flex-wrap gap-2">{inventory.map(item => <span key={item} className="pixel-btn bg-night/90 px-3 py-1 font-body text-sm text-white">✦ {itemLabel(item)}</span>)}</div>
      <p className="text-center font-body text-sm text-muted-foreground">WASD / стрелки — ходить · E — открыть дверь или осмотреть предмет. На телефоне используй экранные стрелки и кнопку действия.</p>
      <span className="sr-only">{spriteName}</span>
    </section>
  );
}

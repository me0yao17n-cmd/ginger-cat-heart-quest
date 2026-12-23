import { useEffect, useState } from "react";
import { Sprite } from "./Sprite";

type Room = "living" | "kitchen" | "bedroom" | "stairs";
const MAP_W = 800;
const MAP_H = 600;
const START = { x: 190, y: 210 };
const BLOCKS = [
  { x: 42, y: 50, w: 150, h: 76 }, { x: 255, y: 40, w: 100, h: 70 },
  { x: 450, y: 45, w: 120, h: 70 }, { x: 650, y: 55, w: 105, h: 80 },
  { x: 48, y: 345, w: 130, h: 100 }, { x: 250, y: 365, w: 105, h: 80 },
  { x: 455, y: 350, w: 120, h: 85 }, { x: 650, y: 355, w: 100, h: 100 },
];
const OBJECTS = [
  { id: "sofa", x: 75, y: 88, label: "Диван", text: "На диване всё ещё лежит тот самый плед. Кажется, кот уже объявил его своей территорией." },
  { id: "boxes", x: 300, y: 95, label: "Коробки", text: "На коробке надпись «Хрупкое». Внутри звенят кружки — лучше пока не трогать." },
  { id: "fridge", x: 515, y: 95, label: "Холодильник", text: "Пока почти пустой. На дверце магнит с нарисованным рыжим котом." },
  { id: "kettle", x: 700, y: 100, label: "Чайник", text: "Чайник на месте. Осталось найти две чистые кружки." },
  { id: "bed", x: 100, y: 395, label: "Кровать", text: "Постель ещё не заправлена, а на подушке уже устроился рыжий комок шерсти." },
  { id: "window", x: 300, y: 405, label: "Окно", text: "За окном мерцают огни города. В квартире наконец становится тихо." },
  { id: "cat", x: 515, y: 405, label: "Искра", text: "Кот смотрит на тебя, медленно моргает и убегает за коробки. Что-то он задумал." },
  { id: "shelf", x: 700, y: 405, label: "Полка", text: "На полке лежат ключи, старые фотографии и какая-то странная записка." },
];
const ROOMS: { id: Room; name: string; x: number; y: number; color: string }[] = [
  { id: "living", name: "ГОСТИНАЯ", x: 0, y: 0, color: "#493452" },
  { id: "kitchen", name: "КУХНЯ", x: 400, y: 0, color: "#35434c" },
  { id: "bedroom", name: "СПАЛЬНЯ", x: 0, y: 300, color: "#493c54" },
  { id: "stairs", name: "ПРИХОЖАЯ", x: 400, y: 300, color: "#3e354c" },
];

export function ApartmentExplore({ onClose, spriteName }: { onClose: () => void; spriteName: string }) {
  const [pos, setPos] = useState(START);
  const [message, setMessage] = useState("Теперь ты внутри квартиры. Ходи по комнатам, подходи к предметам и нажимай на них.");
  const [active, setActive] = useState<string | null>(null);
  const [facing, setFacing] = useState(1);
  const move = (dx: number, dy: number) => {
    setPos((p) => {
      const nx = Math.max(18, Math.min(MAP_W - 38, p.x + dx));
      const ny = Math.max(25, Math.min(MAP_H - 58, p.y + dy));
      const blocked = BLOCKS.some((b) => nx + 18 > b.x && nx - 18 < b.x + b.w && ny + 34 > b.y && ny + 5 < b.y + b.h);
      if (blocked) return p;
      return { x: nx, y: ny };
    });
    if (dx) setFacing(dx > 0 ? 1 : -1);
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (["arrowleft", "a", "ф"].includes(k)) { e.preventDefault(); move(-12, 0); }
      if (["arrowright", "d", "в"].includes(k)) { e.preventDefault(); move(12, 0); }
      if (["arrowup", "w", "ц"].includes(k)) { e.preventDefault(); move(0, -12); }
      if (["arrowdown", "s", "ы"].includes(k)) { e.preventDefault(); move(0, 12); }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  const room = ROOMS.find((r) => pos.x >= r.x && pos.x < r.x + 400 && pos.y >= r.y && pos.y < r.y + 300) ?? ROOMS[0];
  const inspect = (obj: typeof OBJECTS[number]) => {
    const near = Math.hypot(pos.x - obj.x, pos.y - obj.y) < 105;
    if (!near) { setMessage("Подойди поближе, чтобы рассмотреть это."); return; }
    setActive(obj.id);
    setMessage(obj.text);
  };

  return (
    <section className="flex flex-col gap-3 px-2 py-2" aria-label="Пиксельная квартира">
      <div className="flex items-center justify-between gap-2">
        <div><p className="font-pixel text-[10px] text-neon-cyan">СВОБОДНОЕ ПЕРЕМЕЩЕНИЕ</p><h2 className="font-pixel text-lg text-primary">{room.name}</h2></div>
        <button type="button" onClick={onClose} className="pixel-btn min-h-10 bg-secondary px-3 font-body text-base text-secondary-foreground">К сюжету ×</button>
      </div>
      <div className="relative mx-auto w-full overflow-hidden border-[3px] border-[#9b78a8] bg-[#21172c] shadow-[0_8px_0_#100818]">
        <svg viewBox="0 0 800 600" role="img" aria-label="Вид сверху на всю квартиру с четырьмя комнатами" className="block h-auto w-full">
          <defs>
            <pattern id="wood" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#75546a"/><path d="M0 1H32M0 16H32M0 31H32M16 1V16M6 16V31" stroke="#4c354e" strokeWidth="2" opacity=".65"/><path d="M3 6h7m12 18h9" stroke="#b17b89" strokeWidth="1" opacity=".4"/></pattern>
            <pattern id="tile" width="32" height="32" patternUnits="userSpaceOnUse"><rect width="32" height="32" fill="#52606a"/><path d="M0 0H32V32H0Z" fill="none" stroke="#35434c" strokeWidth="2"/><path d="M4 5h8m12 17h5" stroke="#82909a" opacity=".3"/></pattern>
            <pattern id="rug" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#382544"/><path d="M0 0L12 12M12 0L0 12" stroke="#9b638b" strokeWidth="2"/></pattern>
          </defs>
          <rect width="800" height="600" fill="#201629"/>
          {ROOMS.map((r) => <g key={r.id}>
            <rect x={r.x+8} y={r.y+8} width="384" height="284" fill={r.color} stroke="#b18cae" strokeWidth="8"/>
            <rect x={r.x+16} y={r.y+16} width="368" height="268" fill={r.id === "kitchen" ? "url(#tile)" : "url(#wood)"} />
            <rect x={r.x+24} y={r.y+24} width="352" height="30" fill="#21172c" opacity=".85"/>
            <text x={r.x+38} y={r.y+45} fill="#f3b1d5" fontSize="15" fontFamily="monospace" fontWeight="bold" letterSpacing="2">{r.name}</text>
          </g>)}
          <path d="M392 115h16v70h-16M392 415h16v70h-16M190 292v16h70v-16M590 292v16h70v-16" fill="#d5a6b6" stroke="#281b30" strokeWidth="3"/>
          <g>
            <rect x="45" y="75" width="150" height="75" rx="5" fill="#4a2c50" stroke="#d18aaf" strokeWidth="5"/>
            <rect x="55" y="85" width="130" height="30" fill="#a66c91"/><rect x="55" y="121" width="130" height="18" fill="#68415f"/>
            <rect x="250" y="65" width="100" height="75" fill="#a96e57" stroke="#513447" strokeWidth="5"/><path d="M250 95h100M300 65v75" stroke="#e3ad89" strokeWidth="3"/>
            <rect x="448" y="70" width="125" height="82" fill="#bac2c4" stroke="#38404b" strokeWidth="6"/><rect x="460" y="82" width="100" height="58" fill="#778c9a"/>
            <rect x="642" y="70" width="110" height="80" fill="#8e5b4f" stroke="#432f42" strokeWidth="6"/><circle cx="730" cy="110" r="4" fill="#f6d58e"/>
            <rect x="50" y="355" width="140" height="92" rx="4" fill="#58405f" stroke="#c58ba9" strokeWidth="5"/><rect x="62" y="367" width="116" height="25" fill="#d2a0b4"/>
            <rect x="245" y="370" width="110" height="70" fill="#826b88" stroke="#42314b" strokeWidth="5"/><path d="M255 380h90v50h-90z" fill="#b58ba8"/>
            <rect x="450" y="355" width="130" height="90" rx="4" fill="#c08a62" stroke="#59404b" strokeWidth="5"/><path d="M465 370h100v60H465z" fill="#d5a16e"/>
            <rect x="642" y="355" width="110" height="95" fill="#72536a" stroke="#392a42" strokeWidth="5"/><path d="M655 370h84v65h-84z" fill="#a47a91"/>
            <rect x="205" y="175" width="165" height="82" fill="url(#rug)" stroke="#bd87a6" strokeWidth="4"/>
            <rect x="420" y="175" width="165" height="82" fill="url(#rug)" stroke="#bd87a6" strokeWidth="4"/>
          </g>
          {OBJECTS.map((o) => <g key={o.id} onClick={() => inspect(o)} style={{ cursor: "pointer" }}>
            <circle cx={o.x} cy={o.y} r="22" fill={active === o.id ? "#ff9bd2" : "#21142d"} stroke="#5ee8ed" strokeWidth="3" strokeDasharray="4 3"/>
            <text x={o.x} y={o.y+5} fill="#fff" fontSize="12" textAnchor="middle" fontFamily="monospace">+</text>
          </g>)}
          <g transform={`translate(${pos.x} ${pos.y})`}>
            <ellipse cx="0" cy="36" rx="18" ry="7" fill="#160e20" opacity=".7"/>
            <g transform={`scale(${facing} 1)`}>
              <rect x="-12" y="7" width="24" height="24" fill="#e8c0a9" stroke="#35263e" strokeWidth="3"/>
              <rect x="-14" y="4" width="28" height="12" fill="#382238"/>
              <rect x="-16" y="12" width="7" height="17" fill="#382238"/><rect x="9" y="12" width="7" height="17" fill="#382238"/>
              <rect x="-13" y="30" width="10" height="8" fill="#e6b0c8"/><rect x="3" y="30" width="10" height="8" fill="#e6b0c8"/>
              <rect x="-15" y="38" width="11" height="5" fill="#292238"/><rect x="4" y="38" width="11" height="5" fill="#292238"/>
            </g>
          </g>
        </svg>
        <div className="pointer-events-none absolute bottom-2 left-2 rounded-sm border border-white/20 bg-[#160d24]/90 px-2 py-1 font-pixel text-[9px] text-white">X: {Math.round(pos.x)} · Y: {Math.round(pos.y)}</div>
      </div>
      <div className="min-h-14 border-2 border-secondary bg-card px-3 py-2 font-body text-base text-card-foreground" aria-live="polite">{message}</div>
      <div className="grid grid-cols-3 gap-2">
        <button type="button" onClick={() => move(-18,0)} className="pixel-btn min-h-12 bg-secondary text-2xl text-secondary-foreground">←</button>
        <div className="grid grid-rows-2 gap-1"><button type="button" onClick={() => move(0,-18)} className="pixel-btn bg-secondary text-lg text-secondary-foreground">↑</button><button type="button" onClick={() => move(0,18)} className="pixel-btn bg-secondary text-lg text-secondary-foreground">↓</button></div>
        <button type="button" onClick={() => move(18,0)} className="pixel-btn min-h-12 bg-secondary text-2xl text-secondary-foreground">→</button>
      </div>
      <div className="flex flex-wrap justify-center gap-2">{OBJECTS.map((o) => <button key={o.id} type="button" onClick={() => inspect(o)} className="pixel-btn bg-night/90 px-2 py-1 font-body text-sm text-white">{o.label}</button>)}</div>
      <p className="text-center font-body text-sm text-muted-foreground">WASD / стрелки — ходить. На телефоне — экранные стрелки. Подходи к предметам и нажимай на них.</p>
    </section>
  );
}

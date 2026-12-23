import { useEffect, useState } from "react";
import type { BgId } from "@/game/story";
import { Backdrop, Sprite } from "./Sprite";

type Room = "living" | "kitchen" | "bedroom" | "stairs";
const ROOMS: Record<Room, { title: string; bg: BgId; description: string; left: Room; right: Room; leftLabel: string; rightLabel: string }> = {
  living: { title: "Гостиная", bg: "living", description: "Коробки ещё не разобраны, но здесь уже начинает чувствоваться дом.", left: "bedroom", right: "kitchen", leftLabel: "В спальню", rightLabel: "На кухню" },
  kitchen: { title: "Кухня", bg: "kitchen", description: "Чайник, кружки и вечный поиск чего-нибудь вкусного.", left: "living", right: "bedroom", leftLabel: "В гостиную", rightLabel: "В спальню" },
  bedroom: { title: "Спальня", bg: "bedroom", description: "Можно немного передохнуть среди ещё не разобранных вещей.", left: "kitchen", right: "stairs", leftLabel: "На кухню", rightLabel: "К лестнице" },
  stairs: { title: "Лестница", bg: "stairs", description: "Сверху тянет прохладой. Кажется, кот опять что-то задумал.", left: "bedroom", right: "living", leftLabel: "В спальню", rightLabel: "В гостиную" },
};

const HOTSPOTS: Record<Room, { label: string; x: number; line: string }[]> = {
  living: [{ label: "Коробки", x: 23, line: "На коробке написано «Хрупкое». Внутри, кажется, лежат кружки. Или что-то гораздо менее полезное." }, { label: "Диван", x: 76, line: "Диван пока завален пледами. Но это уже самое уютное место в квартире." }],
  kitchen: [{ label: "Холодильник", x: 77, line: "В холодильнике пока почти пусто. Надо будет купить что-нибудь на завтрак." }, { label: "Чайник", x: 27, line: "Чайник на месте. Осталось найти чай и две чистые кружки." }],
  bedroom: [{ label: "Кровать", x: 70, line: "На кровати лежит куча одежды. Разобрать её — задача завтрашнего дня." }, { label: "Окно", x: 20, line: "За окном мерцают огни города. Здесь неожиданно тихо." }],
  stairs: [{ label: "Кот", x: 72, line: "Рыжий хвост мелькнул наверху. Он явно зовёт за собой." }, { label: "Коробка", x: 25, line: "Внутри старые вещи и клубок гирлянды. Надо будет рассмотреть позже." }],
};

export function ApartmentExplore({ onClose }: { onClose: () => void }) {
  const [room, setRoom] = useState<Room>("living");
  const [x, setX] = useState(50);
  const [message, setMessage] = useState("Можно ходить по комнатам и осматривать вещи.");
  const current = ROOMS[room];
  const move = (delta: number) => setX((value) => Math.max(12, Math.min(88, value + delta)));

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (["ArrowLeft", "a", "A", "ф", "Ф"].includes(event.key)) { event.preventDefault(); setX((value) => Math.max(12, value - 7)); }
      if (["ArrowRight", "d", "D", "в", "В"].includes(event.key)) { event.preventDefault(); setX((value) => Math.min(88, value + 7)); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const changeRoom = (next: Room) => {
    setRoom(next);
    setX(next === "kitchen" ? 18 : 82);
    setMessage(ROOMS[next].description);
  };

  return (
    <section className="flex flex-col gap-3 px-3 py-2" aria-label="Свободное перемещение по квартире">
      <div className="flex items-center justify-between gap-2">
        <div><p className="font-pixel text-xs text-neon-cyan">СВОБОДНОЕ ПЕРЕМЕЩЕНИЕ</p><h2 className="font-pixel text-lg text-primary">{current.title}</h2></div>
        <button type="button" onClick={onClose} className="pixel-btn min-h-11 bg-secondary px-3 font-body text-lg text-secondary-foreground">К сюжету ×</button>
      </div>
      <div className="game-scene relative aspect-[3/2] w-full overflow-hidden border-3 border-secondary" tabIndex={0}>
        <Backdrop id={current.bg} />
        <div className="absolute inset-x-0 bottom-0 h-[18%] bg-gradient-to-t from-[#170b26]/80 to-transparent" />
        {HOTSPOTS[room].map((spot) => (
          <button key={spot.label} type="button" onClick={() => setMessage(spot.line)} style={{ left: spot.x + "%", bottom: "25%" }} className="absolute -translate-x-1/2 rounded-sm border-2 border-neon-cyan/80 bg-night/85 px-2 py-1 font-body text-base text-white shadow-lg">{spot.label}</button>
        ))}
        <div className="absolute bottom-0 z-[2] w-[25%] max-w-32 -translate-x-1/2 transition-[left] duration-150" style={{ left: x }}>
          <Sprite name="alina-home-hoodie" alt="Алина" fallback={<div className="mx-auto h-24 w-12 bg-primary" />} className="h-full object-contain" />
        </div>
        <div className="absolute inset-x-2 top-2 flex justify-between gap-2">
          <button type="button" onClick={() => changeRoom(current.left)} className="pixel-btn bg-night/90 px-2 py-1 font-body text-base text-white">← {current.leftLabel}</button>
          <button type="button" onClick={() => changeRoom(current.right)} className="pixel-btn bg-night/90 px-2 py-1 font-body text-base text-white">{current.rightLabel} →</button>
        </div>
      </div>
      <div className="min-h-16 border-2 border-secondary bg-card px-3 py-2 font-body text-lg text-card-foreground" aria-live="polite">{message}</div>
      <div className="grid grid-cols-3 items-center gap-2">
        <button type="button" onClick={() => move(-9)} aria-label="Идти влево" className="pixel-btn min-h-14 bg-secondary text-2xl text-secondary-foreground">←</button>
        <span className="text-center font-pixel text-[10px] text-muted-foreground">ХОДЬБА</span>
        <button type="button" onClick={() => move(9)} aria-label="Идти вправо" className="pixel-btn min-h-14 bg-secondary text-2xl text-secondary-foreground">→</button>
      </div>
      <p className="text-center font-body text-sm text-muted-foreground">На телефоне нажимай стрелки. На компьютере используй ← → или A / D. Нажимай на предметы, чтобы осмотреть их.</p>
    </section>
  );
}

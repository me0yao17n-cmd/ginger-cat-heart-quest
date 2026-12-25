import { useState } from "react";
import { sfx } from "@/game/audio";
import { BG_URLS } from "@/game/assets";
import { nameOf, type NameMode } from "@/game/names";
import { SEARCH_SPOTS } from "@/game/story";

export function AtticSearchGame({ onDone, mode }: { onDone: (found: string[]) => void; mode: NameMode }) {
  const [found, setFound] = useState<string[]>([]);
  const [active, setActive] = useState<string | null>(null);
  const required = SEARCH_SPOTS.filter((spot) => spot.required);
  const requiredFound = required.filter((spot) => found.includes(spot.id)).length;
  const complete = requiredFound === required.length;
  const selected = SEARCH_SPOTS.find((spot) => spot.id === active);
  const background = BG_URLS['attic'];

  const inspect = (id: string) => {
    if (found.includes(id)) return;
    setFound((previous) => [...previous, id]);
    setActive(id);
    const spot = SEARCH_SPOTS.find((item) => item.id === id);
    sfx(spot?.required ? "pick" : "blip");
  };

  return (
    <section className="space-y-3" aria-label="Обыщи чердак">
      <div className="flex items-center justify-between gap-2 font-pixel text-[10px] text-neon-cyan">
        <span>УЛИКИ: {requiredFound}/{required.length}</span>
        <span className="text-muted-foreground">Осмотрено: {found.length}/{SEARCH_SPOTS.length}</span>
      </div>
      <div className="relative aspect-[16/10] w-full overflow-hidden border-3 border-secondary bg-[#21172c]">
        {background ? (
          <img src={background} alt="Пыльный чердак с сундуками и слуховым окном" draggable={false}
            className="pixelated h-full w-full object-cover" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#49354f] via-[#2a2035] to-[#171020]" />
        )}
        <div className="absolute inset-0 bg-night/35" />
        {SEARCH_SPOTS.map((spot) => {
          const seen = found.includes(spot.id);
          return (
            <button key={spot.id} type="button" onClick={() => inspect(spot.id)}
              aria-label={`Осмотреть: ${spot.name}`} aria-pressed={seen} disabled={seen}
              title={spot.name}
              className={`absolute flex h-10 min-w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 px-2 font-pixel text-xs shadow-lg transition-transform focus-visible:z-10 focus-visible:outline-4 focus-visible:outline-neon-cyan ${seen ? "border-neon-cyan bg-night/95 text-neon-cyan" : "border-[#ffe4f5] bg-[#f18ac5]/95 text-[#24132d]"}`}
              style={{ left: `${spot.x}%`, top: `${spot.y}%` }}>
              {seen ? "✓" : "?"}
            </button>
          );
        })}
      </div>
      <div className="min-h-24 border-2 border-secondary bg-card px-3 py-3" aria-live="polite">
        {selected ? (
          <>
            <p className="mb-1 font-pixel text-[10px] text-neon-cyan">
              {selected.speaker === "sasha" ? nameOf("S", mode) : nameOf("A", mode)} · {selected.name}
            </p>
            <p className="font-body text-lg leading-6 text-card-foreground">{selected.text}</p>
            {selected.required ? <p className="mt-2 font-pixel text-[9px] text-spark">Важная улика найдена</p> : null}
          </>
        ) : (
          <p className="font-body text-lg text-muted-foreground">Нажимай на отметки на чердаке. Три места хранят следы рыжего вора.</p>
        )}
      </div>
      {complete ? (
        <button type="button" onClick={() => onDone(found)}
          className="pixel-btn min-h-12 w-full bg-primary px-4 py-2 font-body text-xl font-bold text-primary-foreground">
          Все три улики найдены · к тайнику →
        </button>
      ) : (
        <p className="text-center font-body text-base text-neon-cyan">Найди ещё {required.length - requiredFound} обязательные улики.</p>
      )}
    </section>
  );
}

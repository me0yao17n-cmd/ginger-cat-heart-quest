import { useEffect, useState } from "react";
import picture from "@/assets/cutscene/greenhouse.jpg";
import { sfx } from "@/game/audio";
import { cutsceneShots } from "@/game/cutscene";
import { fillNames, type NameMode } from "@/game/names";
import type { Flags } from "@/game/story";
import "./FinalCutscene.css";

const SHOT_MS = 4200;
/** Garland stars in percent of the picture. */
const STARS = [
  [2.7, 3.4], [8.3, 5.0], [14.6, 7.7], [20.8, 8.4], [26.8, 6.9], [32.3, 3.7], [47.6, 15.7], [51.6, 22.8],
  [57.5, 23.7], [63.5, 24.3], [70.2, 24.7], [76.5, 23.0], [83.3, 23.0], [90.1, 23.6], [96.4, 22.8], [90.9, 1.9], [95.3, 5.4],
] as const;

export function FinalCutscene({ flags, mode, motion, ending, onClose }: {
  flags: Flags;
  mode: NameMode;
  motion: boolean;
  /** Name of the ending shown on the last shot. */
  ending?: string;
  onClose: () => void;
}) {
  const shots = cutsceneShots(flags);
  const [index, setIndex] = useState(0);
  const shot = shots[index] ?? shots[0]!;
  const last = index === shots.length - 1;
  const next = () => setIndex((i) => Math.min(shots.length - 1, i + 1));

  useEffect(() => {
    if (shot.sound) sfx(shot.sound);
    if (last) return;
    const timer = window.setTimeout(next, SHOT_MS);
    return () => window.clearTimeout(timer);
  }, [index]);

  // The frame is 4:5 and the picture 1.6:1, so at zoom 1 the picture is two frames wide.
  const width = 200 * shot.zoom;
  const height = 100 * shot.zoom;
  const place = (focus: number, size: number) => (size <= 100 ? (100 - size) / 2 : Math.max(100 - size, Math.min(0, 50 - focus * size)));
  const text = fillNames(shot.text, mode).replaceAll("{catName}", flags["catName"] ?? "Искра");

  return (
    <div role="dialog" aria-label="Финальная кат-сцена" data-motion={motion} className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 overflow-hidden bg-[#0c0716] px-2 py-3" onClick={next}>
      <div className="relative w-full max-w-[min(100%,56vh)] overflow-hidden" style={{ aspectRatio: "4 / 5" }}>
        <div className="film-picture" style={{ width: `${width}%`, height: `${height}%`, left: `${place(shot.x, width)}%`, top: `${place(shot.y, height)}%` }}>
          <img src={picture} alt="Алина, Саша и кот в оранжерее" draggable={false} className="block h-full w-full select-none" style={{ imageRendering: "pixelated" }} />
          {STARS.map(([x, y], i) => <span key={i} className="film-star" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${(i % 7) * 0.3}s` }} />)}
          {shot.sleeping ? [0, 1, 2].map((i) => <span key={i} className="film-z" style={{ left: "47%", top: "73%", animationDelay: `${i * 0.8}s` }}>z</span>) : null}
        </div>
        <div className="film-shade" />
      </div>
      {Array.from({ length: 14 }, (_, i) => <span key={i} className="film-spark" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 0.7) % 6}s` }} />)}
      <div key={index} className="film-caption flex min-h-24 flex-col items-center justify-center gap-2 px-3 text-center" aria-live="polite">
        <p className={last ? "font-pixel text-2xl text-primary text-glow" : "font-body text-2xl text-white"}>{text}</p>
        {last && ending ? <p className="font-pixel text-xs leading-5 text-neon-cyan">{ending}</p> : null}
      </div>
      <button type="button" onClick={(event) => { event.stopPropagation(); onClose(); }} className="pixel-btn min-h-11 bg-secondary px-5 font-body text-base text-secondary-foreground">
        {last ? "Закрыть" : "Пропустить"}
      </button>
    </div>
  );
}

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { CATCH_GOAL, CATCH_LIVES, catchStatus, drop, fall, moveTo, newCatch, type CatchRound } from "@/game/catch";
import { sfx } from "@/game/audio";
import { FallbackDuo } from "./PixelArt";
import { Backdrop } from "./Sprite";

/** «Квадратный чердак». Inside the story `onDone` moves on; from the title screen it is a free game. */
export function CatchGame({ onDone, onSkip }: { onDone?: () => void; onSkip?: () => void }) {
  const [round, setRound] = useState<CatchRound>(newCatch);
  const [playing, setPlaying] = useState(false);
  const [started, setStarted] = useState(false);
  const [level, setLevel] = useState(1);
  const ref = useRef(round);
  const status = catchStatus(round);
  const finalLevel = level === 5;
  const floorNames = ["Лестничный пролёт", "Пыльная кладовка", "Старый чердак", "Антресоль с сундуками", "Дверь под крышей"];
  const floorHints = ["Ключи падают медленно — привыкайте к управлению.", "Пыли становится больше. Не ловите серые облака.", "Среди пыли попадаются ключи почти вперемешку.", "Ключи летят быстрее, следите за краями поля.", "Последний рывок: ловите ключи и берегите последние сердца."];

  const commit = (next: CatchRound) => {
    const before = ref.current;
    ref.current = next;
    setRound(next);
    if (next.caught > before.caught) sfx(catchStatus(next) === "won" ? "win" : "pick");
    if (next.lives < before.lives) sfx(catchStatus(next) === "lost" ? "lose" : "miss");
    if (catchStatus(next) !== "playing") setPlaying(false);
  };
  const commitRef = useRef(commit);
  commitRef.current = commit;

  useEffect(() => {
    if (!playing) return;
    let ticks = 0;
    const timer = window.setInterval(() => {
      let next = fall(ref.current, level === 1 ? 1.6 : level === 2 ? 2 : 2.4);
      const interval = level === 1 ? 18 : level === 2 ? 15 : 12;
      const dustChance = level === 1 ? 0.3 : level === 2 ? 0.42 : 0.55;
      if (ticks++ % interval === 0) next = drop(next, 12 + Math.random() * 76, Math.random() < dustChance ? "dust" : "key");
      commitRef.current(next);
    }, 40);
    return () => window.clearInterval(timer);
  }, [playing, level]);

  const start = (nextLevel = 1) => {
    setLevel(nextLevel);
    ref.current = newCatch();
    setRound(ref.current);
    setStarted(true);
    setPlaying(true);
  };

  const continueLevel = () => start(level + 1);

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    if (!playing) return;
    const box = event.currentTarget.getBoundingClientRect();
    commit(moveTo(ref.current, ((event.clientX - box.left) / box.width) * 100));
  };
  const step = (dx: number) => commit(moveTo(ref.current, ref.current.x + dx));

  return (
    <section className="space-y-3" aria-label="Квадратный чердак">
      <p className="text-xl leading-6 text-muted-foreground">
        <span className="text-neon-cyan">Этаж {level} из 5.</span> Води пальцем по полю: лови <span className="text-spark">ключи</span> и уворачивайся от пыли. Каждый этаж сложнее.
      </p>
      <div className="flex items-center justify-between font-pixel text-[10px] text-neon-cyan">
        <span role="status">Ключи: {round.caught} из {CATCH_GOAL}</span>
        <span className="text-muted-foreground">{floorNames[level - 1]} · {level}/5</span>
        <span aria-label={`Осталось попыток: ${round.lives}`} className="text-base text-primary">
          {"♥".repeat(Math.max(0, round.lives))}{"♡".repeat(CATCH_LIVES - Math.max(0, round.lives))}
        </span>
      </div>
      <div
        className="relative aspect-square w-full touch-none overflow-hidden border-3 border-secondary select-none"
        onPointerDown={follow}
        onPointerMove={follow}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") step(-10);
          if (event.key === "ArrowRight") step(10);
        }}
        tabIndex={0}
      >
        <Backdrop id="attic" />
        {round.items.map((item) => (
          <span
            key={item.id}
            aria-hidden="true"
            className="absolute -translate-x-1/2 -translate-y-1/2 text-4xl"
            style={{ left: `${item.x}%`, top: `${item.y}%` }}
          >
            {item.kind === "key" ? "🔑" : "🌫️"}
          </span>
        ))}
        <div className="absolute bottom-0 w-[30%] -translate-x-1/2" style={{ left: `${round.x}%` }}>
          <FallbackDuo pose="together" label="Квадратные герои" />
        </div>
        {playing ? null : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-night/60 px-4 text-center">
            {started ? (
              <p className="font-pixel text-xs leading-5 text-primary text-glow">
                {status === "won" ? (finalLevel ? "Чердак исследован!" : `Этаж ${level} пройден!`) : "Всё в пыли… Апчхи!"}
              </p>
            ) : null}
            {status === "won" && !finalLevel ? (
              <button type="button" className="pixel-btn bg-primary px-4 py-2 text-2xl font-bold text-primary-foreground" onClick={continueLevel}>На этаж {level + 1} →</button>
            ) : onDone && status === "won" && finalLevel ? (
              <button type="button" className="pixel-btn bg-primary px-4 py-2 text-2xl font-bold text-primary-foreground" onClick={onDone}>Дальше</button>
            ) : status === "won" && finalLevel ? (
              <button type="button" className="pixel-btn bg-primary px-4 py-2 text-2xl font-bold text-primary-foreground" onClick={() => start(1)}>Сыграть снова</button>
            ) : (
              <button type="button" className="pixel-btn bg-primary px-4 py-2 text-2xl font-bold text-primary-foreground" onClick={() => start(level)}>{started ? "Ещё раз" : "Играть"}</button>
            )}
            {onSkip && status !== "won" ? (
              <button type="button" className="pixel-btn bg-secondary px-4 py-2 text-xl font-bold text-secondary-foreground" onClick={onSkip}>Пусть кот поможет</button>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}

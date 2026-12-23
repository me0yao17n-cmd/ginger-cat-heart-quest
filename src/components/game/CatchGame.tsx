import { useEffect, useRef, useState, type PointerEvent } from "react";
import { CATCH_GOAL, CATCH_LIVES, catchStatus, drop, fall, moveTo, newCatch, type CatchRound } from "@/game/catch";
import { sfx } from "@/game/audio";
import { BG_URLS } from "@/game/assets";
import { FallbackDuo } from "./PixelArt";

function PixelKey() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className="h-8 w-8 drop-shadow-[0_2px_0_#160d24]">
      <path fill="#f3a4d0" d="M10 2h8v3h4v4h4v8h-4v4h-4v4h-4v-4h-4v-4H6v-4H2V9h4V5h4Z"/>
      <path fill="#ffe0f1" d="M10 5h6v3h-6zM6 10h4v4H6z"/>
      <path fill="#a84e91" d="M18 9h4v4h-4zM14 17h4v4h-4zM10 21h4v4h-4z"/>
      <path fill="#f3a4d0" d="M22 18h6v4h-6zM18 22h4v4h-4zM14 26h4v4h-4z"/>
    </svg>
  );
}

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
  const floorHints = ["Разминаемся: ключи уже падают быстрее.", "В кладовке тесно — предметы появляются чаще.", "На чердаке пыль мешает видеть ключи.", "Антресоль: быстрый поток и мало передышек.", "Под самой крышей — максимальная скорость."];
  const floorBackgrounds = ["stairs", "living", "attic", "morning", "roof"] as const;
  const floorBackground = BG_URLS[floorBackgrounds[level - 1]];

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
      const fallSpeed = [2.0, 2.5, 3.1, 3.8, 4.6][level - 1];
      const interval = [17, 14, 11, 8, 6][level - 1];
      const dustChance = [0.12, 0.22, 0.32, 0.43, 0.54][level - 1];
      let next = fall(ref.current, fallSpeed);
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
        <div className="absolute inset-0 bg-[#21102f]">
          {floorBackground ? (
            <img
              key={floorBackgrounds[level - 1]}
              src={floorBackground}
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pixelated h-full w-full object-cover"
            />
          ) : null}
          <div className="absolute inset-0 bg-[#170b26]/35" />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-[#170b26]/55" />
        </div>
        {round.items.map((item) => (
          <span
            key={item.id}
            aria-hidden="true"
            className="absolute -translate-x-1/2 -translate-y-1/2"
            style={{ left: `${item.x}%`, top: `${item.y}%` }}
          >
            {item.kind === "key" ? <PixelKey /> : "🌫️"}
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

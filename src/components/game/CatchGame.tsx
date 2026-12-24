import { useEffect, useRef, useState, type PointerEvent } from "react";
import { CATCH_GOAL, CATCH_LIVES, catchStatus, drop, fall, moveTo, newCatch, type CatchRound } from "@/game/catch";
import { sfx } from "@/game/audio";
import { BG_URLS } from "@/game/assets";
import { FallbackDuo } from "./PixelArt";

function PixelKey() {
  return (
    <svg viewBox="0 0 32 36" aria-hidden="true" shapeRendering="crispEdges" className="h-9 w-8 drop-shadow-[0_2px_0_#160d24]">
      {/* heart-shaped bow */}
      <path fill="#7d397e" d="M8 1h6v2h4v-2h6v2h4v6h2v7h-3v4h-4v3h-5v-3h-5v-3H9v-4H5V9H3V3h5z"/>
      <path fill="#f18ac5" d="M8 3h5v2h4v2h2V5h4V3h5v5h2v5h-3v4h-4v3h-5v-3h-5v-3H9v-4H6V8h2z"/>
      <path fill="#ffd8ef" d="M9 4h4v2h3v2h-3V7h-4zM21 4h4v2h-3v2h-3V6h2z"/>
      <path fill="#a94f98" d="M14 10h4v3h-4zM18 13h3v3h-3zM12 13h3v3h-3z"/>
      <path fill="#f7b2dc" d="M16 19h4v3h-4zM16 22h4v10h-4z"/>
      <path fill="#ffe3f3" d="M17 23h2v7h-2z"/>
      <path fill="#d86bb1" d="M12 25h4v3h-4zM9 28h7v3H9zM20 29h7v3h-7z"/>
      <path fill="#8d438e" d="M12 24h4v2h-4zM20 28h4v2h-4z"/>
      <path fill="#fff0f8" d="M3 21h2v2H3zM27 1h2v2h-2zM28 23h2v2h-2z"/>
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
  const floorKey = floorBackgrounds[level - 1] ?? "attic";
  const floorBackground = BG_URLS[floorKey];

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
      const fallSpeed = [2.0, 2.5, 3.1, 3.8, 4.6][level - 1] ?? 2.0;
      const interval = [17, 14, 11, 8, 6][level - 1] ?? 17;
      const dustChance = [0.12, 0.22, 0.32, 0.43, 0.54][level - 1] ?? 0.12;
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
      <p id="catch-game-instructions" className="text-xl leading-6 text-muted-foreground">
        <span className="text-neon-cyan">Этаж {level} из 5.</span> Води пальцем по полю: лови <span className="text-spark">ключи</span> и уворачивайся от пыли. Каждый этаж сложнее. С клавиатуры двигай героев стрелками ← →, а Home и End перемещают к краям.
      </p>
      <div className="flex items-center justify-between font-pixel text-[10px] text-neon-cyan">
        <span role="status">Ключи: {round.caught} из {CATCH_GOAL}</span>
        <span className="text-muted-foreground">{floorNames[level - 1]} · {level}/5</span>
        <span aria-label={`Осталось попыток: ${round.lives}`} className="text-base text-primary">
          {"♥".repeat(Math.max(0, round.lives))}{"♡".repeat(CATCH_LIVES - Math.max(0, round.lives))}
        </span>
      </div>
      <div
        onPointerDown={follow}
        onPointerMove={follow}
        role="slider"
        aria-label="Положение героев на поле ловли ключей"
        aria-valuemin={15}
        aria-valuemax={85}
        aria-valuenow={Math.round(round.x)}
        aria-valuetext={`Герои находятся на ${Math.round(round.x)} процентах ширины поля`}
        aria-describedby="catch-game-instructions"
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            step(event.key === "ArrowLeft" ? -10 : 10);
          }
          if (event.key === "Home" || event.key === "End") {
            event.preventDefault();
            commit(moveTo(ref.current, event.key === "Home" ? 15 : 85));
          }
        }}
        tabIndex={0}
        className="relative aspect-square w-full touch-none overflow-hidden border-3 border-secondary select-none focus-visible:outline-4 focus-visible:outline-neon-cyan focus-visible:outline-offset-4"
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

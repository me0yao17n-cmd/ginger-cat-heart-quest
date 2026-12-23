import { useEffect, useRef, useState } from "react";
import {
  MEDIUM_RULES,
  expireSparks,
  freeCells,
  newRound,
  roundStars,
  roundStatus,
  spawnDelay,
  spawnSpark,
  tapSpark,
  type SparkRound,
  type SparkRules,
} from "@/game/sparks";
import { sfx } from "@/game/audio";
import { cn } from "@/lib/utils";
import { FallbackCat, Icon } from "./PixelArt";
import { Backdrop, Sprite } from "./Sprite";

const COLS = 4;
const ROWS = 3;

/** Centre of a board cell in percent; the bottom strip is left for the cat. */
function cellSpot(cell: number): { left: string; top: string } {
  const col = cell % COLS;
  const row = Math.floor(cell / COLS);
  const nudge = ((cell * 7) % 5) - 2;
  return {
    left: `${((col + 0.5) / COLS) * 100 + nudge}%`,
    top: `${14 + ((row + 0.5) / ROWS) * 62 + nudge}%`,
  };
}

const GOAL_WORDS: Record<number, string> = { 12: "Двенадцать", 16: "Шестнадцать" };

/**
 * The spark round. In the menu it is a free game; inside the story `onDone` reports the stars
 * (0 when the player gives up and lets the cat help) and the story moves on.
 */
export function SparkGame({ motion, rules = MEDIUM_RULES, onDone }: { motion: boolean; rules?: SparkRules; onDone?: (stars: number) => void }) {
  const [round, setRound] = useState<SparkRound>(() => newRound(rules));
  const [started, setStarted] = useState(false);
  const roundRef = useRef(round);
  const status = roundStatus(round);
  const playing = started && status === "playing";

  const commit = (next: SparkRound) => {
    const before = roundRef.current;
    if (next === before) return;
    roundRef.current = next;
    setRound(next);
    if (next.lives < before.lives) sfx(roundStatus(next) === "lost" ? "lose" : "miss");
    if (next.lit > before.lit) sfx(roundStatus(next) === "won" ? "win" : "pick");
  };
  const commitRef = useRef(commit);
  commitRef.current = commit;

  useEffect(() => {
    if (!playing) return;
    let nextSpawn = performance.now() + 500;
    const timer = window.setInterval(() => {
      const now = performance.now();
      let next = expireSparks(roundRef.current, now);
      if (now >= nextSpawn && roundStatus(next) === "playing") {
        const free = freeCells(next);
        const cell = free[Math.floor(Math.random() * free.length)];
        // Some sparks are cold ones that must be left alone.
        if (cell !== undefined) next = spawnSpark(next, cell, Math.random() < rules.coldChance ? "cold" : "warm", now);
        nextSpawn = now + spawnDelay(next.lit, rules);
      }
      commitRef.current(next);
    }, 80);
    return () => window.clearInterval(timer);
  }, [playing, rules]);

  const start = () => {
    const fresh = newRound(rules);
    roundRef.current = fresh;
    setRound(fresh);
    setStarted(true);
    sfx("spark");
  };

  const stars = roundStars(round);
  return (
    <section className="space-y-3" aria-label="Зажги ночные искры">
      <p className="text-xl leading-6 text-muted-foreground">
        Лови <span className="text-spark">розовые</span> искры, пока не погасли, и не трогай{" "}
        <span className="text-neon-cyan">холодные</span>. {GOAL_WORDS[rules.goal] ?? rules.goal} искр зажгут гирлянду.
      </p>
      <div className="flex items-center justify-between font-pixel text-[10px] text-neon-cyan">
        <span role="status">Искры: {round.lit} из {rules.goal}</span>
        <span aria-label={`Осталось попыток: ${round.lives}`} className="flex gap-1 text-base leading-none">
          {Array.from({ length: rules.lives }, (_, i) => (
            <span key={i} aria-hidden="true" className={i < round.lives ? "text-primary" : "text-muted"}>♥</span>
          ))}
        </span>
      </div>
      <div className="spark-board relative aspect-[3/2] overflow-hidden border-3 border-secondary" data-lit={status === "won"}>
        <Backdrop id="yard" />
        <div className="fairy-wire z-10" aria-hidden="true">
          {Array.from({ length: rules.goal }, (_, id) => <i key={id} data-lit={round.lit > id} />)}
        </div>
        <div className="absolute bottom-1 left-1/2 z-10 w-[15%] -translate-x-1/2" data-testid="spark-cat">
          <Sprite name={status === "won" ? "cat-happy" : "cat"} alt="" fallback={<FallbackCat label="Рыжий кот" />} />
        </div>
        {playing
          ? round.sparks.map((spark) => (
              <button
                key={spark.id}
                type="button"
                aria-label={spark.kind === "warm" ? "Поймать искру" : "Холодная искра — не трогать"}
                data-kind={spark.kind}
                data-moving={motion}
                onPointerDown={(event) => { event.preventDefault(); commit(tapSpark(roundRef.current, spark.id)); }}
                onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") commit(tapSpark(roundRef.current, spark.id)); }}
                className={cn(
                  "spark-target absolute flex h-14 w-14 -translate-x-1/2 -translate-y-1/2 items-center justify-center focus-visible:outline-2 focus-visible:outline-neon-cyan",
                  spark.kind === "warm" ? "text-spark" : "text-neon-cyan",
                )}
                style={{ ...cellSpot(spark.cell), animationDuration: `${spark.life}ms` }}
              >
                <Icon name="spark" className="h-8 w-8" />
              </button>
            ))
          : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-night/45 px-5 pb-[14%] text-center">
              {started ? (
                <>
                  <p className="font-pixel text-xs leading-5 text-primary text-glow">
                    {status === "won" ? "Гирлянда горит!" : "Искры разлетелись…"}
                  </p>
                  {status === "won" ? (
                    <p aria-label={`Звёзд: ${stars} из 3`} className="text-4xl leading-none tracking-widest">
                      <span className="text-spark">{"★".repeat(stars)}</span>
                      <span className="text-muted">{"★".repeat(rules.lives - stars)}</span>
                    </p>
                  ) : (
                    <p className="text-xl text-foreground">Зажжено {round.lit} из {rules.goal}. Кот верит в тебя.</p>
                  )}
                </>
              ) : null}
              {onDone && status === "won" ? (
                <button type="button" className="pixel-btn bg-primary px-4 py-2 text-2xl font-bold text-primary-foreground" onClick={() => onDone(stars)}>
                  Дальше
                </button>
              ) : null}
              <button type="button" className={cn("pixel-btn px-4 py-2 text-2xl font-bold", onDone && status === "won" ? "bg-secondary text-secondary-foreground" : "bg-primary text-primary-foreground")} onClick={start}>
                {started ? "Ещё раз" : "Разбудить искры"}
              </button>
              {onDone && started && status === "lost" ? (
                <button type="button" className="pixel-btn bg-secondary px-4 py-2 text-xl font-bold text-secondary-foreground" onClick={() => onDone(0)}>
                  Пусть кот поможет
                </button>
              ) : null}
            </div>
          )}
      </div>
    </section>
  );
}

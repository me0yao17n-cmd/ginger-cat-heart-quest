import { useCallback, useEffect, useState, type ReactNode } from "react";
import {
  advance,
  basketDone,
  checkout,
  choose,
  endingTitle,
  finishLock, finishWalk, finishSparks,
  getNode,
  pickItem,
  stageFor,
  startState,
  startStateAtAct,
  type GameState,
} from "@/game/engine";
import { setSoundEnabled, setEffectsEnabled, setVoicesEnabled, sfx, unlockAudio, voiceBlip, type Voice } from "@/game/audio";
import { fillNames, nameOf, pairTitle, type NameMode } from "@/game/names";
import {
  DEFAULT_SETTINGS,
  clearSave,
  loadSave,
  loadSettings,
  writeSave,
  writeSettings,
  type Settings,
} from "@/game/save";
import { ACTS, GAME_TITLE, LAMP_FLICKER, LOCATIONS, SCENE_ACTIONS, SHOP_ITEMS, type Prop, type Speaker, type Stage, type StoryNode } from "@/game/story";
import { cn } from "@/lib/utils";
import { SPRITE_URLS, withPicture } from "@/game/assets";
import { FallbackCat, FallbackDuo, FallbackPerson, FallbackProp, Icon, ItemIcon } from "./PixelArt";
import { Backdrop, Sprite } from "./Sprite";
import { Atmosphere } from "./Atmosphere";
import { SceneFx } from "./SceneFx";
import { CatchGame } from "./CatchGame";
import { SparkGame } from "./SparkGame";
import { HARD_RULES } from "@/game/sparks";
import { GameMenu, type DialogueEntry } from "./GameMenu";
import { ApartmentExplore } from "./ApartmentExplore";
import { FinalCutscene } from "./FinalCutscene";
import { newWalk } from "@/game/apartment";
import { AnimatedEnding } from "./AnimatedEnding";

type Screen = "title" | "game";

function speakerName(speaker: Speaker, mode: NameMode): string | null {
  if (speaker === "alina") return nameOf("A", mode);
  if (speaker === "sasha") return nameOf("S", mode);
  if (speaker === "cat") return "Рыжий кот";
  return null;
}

function PixelButton({
  children,
  onClick,
  variant = "primary",
  disabled,
  className,
}: {
  children: ReactNode;
  onClick: () => void;
  variant?: "primary" | "secondary";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "pixel-btn min-h-14 w-full px-4 py-2 text-left font-body text-[1.4rem] leading-6 font-bold",
        variant === "primary"
          ? "bg-primary text-primary-foreground"
          : "bg-secondary text-secondary-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}

function CornerControls({
  settings,
  onToggleNames,
  onToggleSound,
}: {
  settings: Settings;
  onToggleNames: () => void;
  onToggleSound: () => void;
}) {
  const other: NameMode = settings.names === "full" ? "short" : "full";
  return (
    <div className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        onClick={onToggleNames}
        aria-label={`Переключить имена на «${pairTitle(other)}»`}
        className="pixel-btn min-h-11 bg-secondary px-2 py-1 font-body text-xl leading-none font-bold text-secondary-foreground"
      >
        ⇄ {pairTitle(other)}
      </button>
      <button
        type="button"
        onClick={onToggleSound}
        aria-label={settings.sound ? "Выключить звук" : "Включить звук"}
        aria-pressed={settings.sound}
        className={cn(
          "pixel-btn flex min-h-11 min-w-11 items-center justify-center",
          settings.sound ? "bg-neon-cyan text-primary-foreground" : "bg-muted text-muted-foreground",
        )}
      >
        <Icon name={settings.sound ? "note" : "noteOff"} className="h-6 w-6" />
      </button>
    </div>
  );
}

function Sparks() {
  const spots = [
    "left-[18%] bottom-[30%]",
    "left-[36%] bottom-[44%] [animation-delay:200ms]",
    "left-[50%] bottom-[26%] [animation-delay:450ms]",
    "left-[64%] bottom-[46%] [animation-delay:650ms]",
    "left-[80%] bottom-[32%] [animation-delay:850ms]",
    "left-[46%] bottom-[58%] [animation-delay:300ms]",
  ];
  return (
    <div aria-hidden="true" data-testid="sparks" className="pointer-events-none absolute inset-0">
      {spots.map((spot) => (
        <span key={spot} className={cn("anim-spark absolute text-spark", spot)}>
          <Icon name="spark" className="h-8 w-8 drop-shadow-[0_0_6px_var(--neon-pink)]" />
        </span>
      ))}
    </div>
  );
}

// Where each choice-dependent object sits in the frame, and which drawing it uses.
type GarlandProp = "garland-lit" | "garland-dim";
const PROP_ART: Record<Exclude<Prop, GarlandProp>, { sprite: "bed" | "bed-box" | "bag" | "bags" | "toys"; label: string; spots: string[] }> = {
  "bed-window": { sprite: "bed", label: "Лежанка у окна", spots: ["left-[45%] top-[51%] w-[13%]"] },
  "bed-sofa": { sprite: "bed", label: "Лежанка у дивана", spots: ["left-[60%] top-[65%] w-[16%]"] },
  "bed-box": { sprite: "bed-box", label: "Лежанка в коробке", spots: ["left-[46%] top-[62%] w-[19%]"] },
  "bags-sasha": { sprite: "bags", label: "Пакеты с покупками", spots: ["right-[2%] bottom-[3%] w-[17%]"] },
  toys: { sprite: "toys", label: "Плюшевые игрушки на подоконнике", spots: ["left-[41%] top-[33%] w-[14%]"] },
  "bags-both": {
    sprite: "bag",
    label: "Пакет с покупками",
    spots: ["left-[3%] bottom-[3%] w-[11%]", "right-[3%] bottom-[3%] w-[11%] -scale-x-100"],
  },
};

function StageProps({ props }: { props: Prop[] }) {
  return (
    <>
      {props.flatMap((prop) => {
        if (prop === "garland-lit" || prop === "garland-dim") {
          // The garland over the door: all lit after a won spark game, a single bulb otherwise.
          return [
            <div key={prop} data-testid={`prop-${prop}`} className="fairy-wire pointer-events-none" role="img" aria-label={prop === "garland-lit" ? "Гирлянда горит" : "На гирлянде горит один огонёк"}>
              {Array.from({ length: 12 }, (_, id) => <i key={id} data-lit={prop === "garland-lit" || id === 6} />)}
            </div>,
          ];
        }
        const art = PROP_ART[prop];
        return art.spots.map((spot, index) => (
          <div key={`${prop}-${index}`} data-testid={`prop-${prop}`} className={cn("scene-prop pointer-events-none absolute", spot)}>
            <Sprite
              name={art.sprite}
              alt={art.label}
              fallback={<FallbackProp kind={art.sprite === "bags" || art.sprite === "toys" ? "bag" : art.sprite} label={art.label} />}
            />
          </div>
        ));
      })}
    </>
  );
}

const CAT_ART = {
  sit: { sprite: "cat", width: "w-[15%]" },
  walk: { sprite: "cat-walk", width: "w-[21%]" },
  happy: { sprite: "cat-happy", width: "w-[16%]" },
  key: { sprite: "cat-key", width: "w-[21%]" },
} as const;

function Cast({ stage, speaker, mode, talking, onPet, nodeId, motion }: { stage: Stage; speaker: Speaker; mode: NameMode; talking: boolean; onPet?: () => void; nodeId?: string; motion?: boolean }) {
  const alinaName = nameOf("A", mode);
  const sashaName = nameOf("S", mode);
  const dim = (who: Speaker) =>
    speaker === "alina" || speaker === "sasha" ? (speaker === who ? "" : "brightness-95") : "";
  const solo = !stage.duo && Boolean(stage.alina) !== Boolean(stage.sasha);
  const cat = CAT_ART[stage.catPose ?? "sit"];
  const catSprite = <Sprite name={cat.sprite} alt="Рыжий кот" fallback={<FallbackCat label="Рыжий кот" />} />;

  return (
    <div data-node={nodeId} data-startled={nodeId === "a1_pop"} data-motion={motion} className={cn("scene-cast pointer-events-none absolute inset-x-0 bottom-0 flex h-[78%] items-end gap-0 px-2", solo ? "justify-start pl-[5%]" : "justify-center")}>

      {stage.duo ? (
        <div key={stage.duo} className={cn("mx-auto", "scene-duo h-full w-[76%] max-w-[600px]")}>
          {stage.duo === "hug" && stage.sprite?.alina && stage.sprite?.sasha ? (
            <div className="scene-hug-outfits">
              <Sprite name={stage.sprite.alina} alt={alinaName} fallback={<FallbackPerson who="alina" emo="happy" label={alinaName} />} />
              <Sprite name={stage.sprite.sasha} alt={sashaName} fallback={<FallbackPerson who="sasha" emo="blush" label={sashaName} />} />
              <span aria-hidden="true" className="scene-hug-heart">♥</span>
            </div>
          ) : (
            <Sprite
              name={`duo-${stage.duo}`}
              alt={`${alinaName} и ${sashaName}`}
              fallback={<FallbackDuo pose={stage.duo} label={`${alinaName} и ${sashaName}`} />}
            />
          )}
        </div>
      ) : null}

      {!stage.duo && stage.alina ? (
        <div
          key={`a-${stage.alina}-${stage.sprite?.alina ?? stage.wear?.alina ?? ""}`}
          data-emo={stage.alina}
          data-wear={stage.wear?.alina}
          data-testid="alina"
          data-talking={talking && speaker === "alina"}
          className={cn("scene-person scene-alina h-[87%] w-[43%] max-w-[360px] transition-[filter]", dim("alina"))}
        >
          <Sprite
            name={stage.sprite?.alina ?? (stage.wear ? `alina-home-${stage.wear.alina}` : `alina-${stage.alina}`)}
            alt={alinaName}
            fallback={<FallbackPerson who="alina" emo={stage.alina} label={alinaName} />}
          />
        </div>
      ) : null}

      {!stage.duo && stage.sasha ? (
        <div
          key={`s-${stage.sasha}-${stage.sprite?.sasha ?? stage.wear?.sasha ?? ""}`}
          data-emo={stage.sasha}
          data-wear={stage.wear?.sasha}
          data-testid="sasha"
          data-talking={talking && speaker === "sasha"}
          className={cn("scene-person h-full w-[43%] max-w-[360px] transition-[filter]", dim("sasha"))}
        >
          <Sprite
            name={stage.sprite?.sasha ? withPicture(stage.sprite.sasha) : (stage.wear ? `sasha-home-${stage.wear.sasha}` : `sasha-${stage.sasha}`)}
            alt={sashaName}
            fallback={<FallbackPerson who="sasha" emo={stage.sasha} label={sashaName} />}
          />
        </div>
      ) : null}

      {stage.cat && stage.duo !== "hug" ? (
        <div
          key={cat.sprite}
          data-testid="cat"
          data-pose={stage.catPose ?? "sit"}
          data-talking={talking && speaker === "cat"}
          className={cn(
            "scene-cat absolute bottom-2",
            cat.width,
            // Beside a couple the cat keeps to the left, clear of any grocery bags, and faces them.
            stage.duo ? "left-[11%] -scale-x-100" : "left-1/2 -translate-x-1/2",
          )}
        >
          {onPet ? (
            <button type="button" aria-label="Погладить кота на сцене" onClick={onPet}
              className="pointer-events-auto block w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neon-cyan">
              {catSprite}
            </button>
          ) : catSprite}
        </div>
      ) : null}
    </div>
  );
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Reveals text letter by letter in the speaker's beeping voice; `finish` shows the rest at once. */
function useTyped(text: string, key: string, speed: Settings["textSpeed"], voice: Voice) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion() || speed === "instant") {
      setCount(text.length);
      return;
    }
    setCount(0);
    let shown = 0;
    const timer = window.setInterval(() => {
      if (shown >= text.length) {
        window.clearInterval(timer);
        return;
      }
      const char = text[shown] ?? "";
      shown += 1;
      setCount((value) => Math.max(value, shown));
      // Every second letter gets a beep; spaces and punctuation are the pauses of speech.
      if (shown % 2 === 0 && /\p{L}/u.test(char)) voiceBlip(voice, char);
    }, speed === "slow" ? 45 : 22);
    return () => window.clearInterval(timer);
  }, [text, key, speed, voice]);
  const finish = useCallback(() => setCount(text.length), [text]);
  return { shown: Math.min(count, text.length), done: count >= text.length, finish };
}

function Basket({ basket, onPick }: { basket: string[]; onPick: (id: string) => void }) {
  return (
    <div className="shrink-0 border-b-3 border-night bg-card p-3">
      <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5">
        {SHOP_ITEMS.map((item) => {
          const taken = basket.includes(item.id);
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onPick(item.id)}
                disabled={taken}
                aria-label={taken ? `${item.name} — в корзине` : `Взять: ${item.name}`}
                className="pixel-btn flex w-full flex-col items-center gap-1 bg-secondary px-1 py-2 text-secondary-foreground"
              >
                {item.id === "twix" || item.id === "kinder" ? <span className="chocolate-icon" aria-hidden="true">{item.id === "twix" ? "TWIX" : "Kinder"}</span> : <ItemIcon id={item.id} className="h-9 w-9" />}
                <span className="font-body text-lg leading-none font-bold">
                  {taken ? "✓" : item.name}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <ul aria-label="Список покупок" className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-body text-xl leading-6">
        {SHOP_ITEMS.filter((item) => item.required).map((item) => {
          const taken = basket.includes(item.id);
          return (
            <li key={item.id} className={taken ? "text-neon-cyan line-through" : "text-foreground"}>
              {taken ? "☑" : "☐"} {item.name}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Play({
  state,
  mode,
  onChange,
  onRestart,
  onHome,
  settings,
  onLine,
}: {
  state: GameState;
  mode: NameMode;
  onChange: (next: GameState) => void;
  onRestart: () => void;
  onHome: () => void;
  settings: Settings;
  onLine: (entry: DialogueEntry) => void;
}) {
  const node: StoryNode = getNode(state.nodeId);
  const lastItem =
    node.kind === "basket"
      ? SHOP_ITEMS.find((item) => item.id === state.basket[state.basket.length - 1])
      : undefined;
  const speaker = lastItem?.speaker ?? node.speaker;
  const stage = lastItem?.stage ?? stageFor(node, state.flags);
  const text = fillNames(lastItem?.text ?? node.text, mode).replaceAll("{catName}", state.flags["catName"] ?? "Искра");
  const typed = useTyped(text, `${node.id}:${lastItem?.id ?? ""}`, settings.textSpeed, speaker);
  // A full-frame illustration replaces the cast; if it cannot load, the cast is drawn instead.
  const [failedScene, setFailedScene] = useState<string | null>(null);
  // The closing film starts by itself on the last scene and can be watched again.
  const [filmClosed, setFilmClosed] = useState(false);
  useEffect(() => { if (node.kind !== "end") setFilmClosed(false); }, [node.kind]);
  // "This will be remembered": stays on the line right after the answer.
  const [note, setNote] = useState<{ nodeId: string; text: string } | null>(null);
  const [walk, setWalk] = useState(newWalk);
  // Every errand starts with a fresh apartment.
  useEffect(() => { setWalk(newWalk()); }, [node.id]);
  const scene = stage.scene && failedScene !== stage.scene ? stage.scene : undefined;
  const sceneFailed = useCallback(() => setFailedScene(stage.scene ?? null), [stage.scene]);
  const name = speaker === "cat" ? state.flags["catName"] ?? "Рыжий кот" : speakerName(speaker, mode);
  const actions = SCENE_ACTIONS[node.id];
  const requiredCount = SHOP_ITEMS.filter((item) => item.required).length;
  const gotCount = SHOP_ITEMS.filter((item) => item.required && state.basket.includes(item.id)).length;

  useEffect(() => {
    const speakerToken = speaker === "alina" ? "{A}" : speaker === "sasha" ? "{S}" : speaker === "cat" ? state.flags["catName"] ?? "Рыжий кот" : null;
    onLine({ text: (lastItem?.text ?? node.text).replaceAll("{catName}", state.flags["catName"] ?? "Искра"), speaker: speakerToken });
  }, [node.id, lastItem?.id, onLine]);

  useEffect(() => {
    if (node.stage.fx === "spark") sfx("spark");
    else if (node.speaker === "cat" || node.stage.scene === "catmeet") sfx("meow");
    else if (node.kind === "card") sfx("page");
  }, [node.id, node.kind, node.speaker, node.stage.fx, node.stage.scene]);

  const answer = (index: number) => {
    sfx("choice");
    const after = choose(state, index);
    const text = node.choices?.[index]?.remember;
    setNote(text ? { nodeId: after.nodeId, text } : null);
    onChange(after);
  };

  const next = () => {
    if (!typed.done) {
      typed.finish();
      return;
    }
    sfx("advance");
    onChange(advance(state));
  };

  return (
    <>
      <div className="flex items-center justify-between border-b-2 border-border/30 px-3 py-2 font-body text-lg text-muted-foreground">
        <span>{LOCATIONS[node.bg]}</span>
        <div className="flex items-center gap-2">
          <span>{ACTS[node.act]}</span>
        </div>
      </div>
      {node.kind === "walk" ? (
        <div data-testid="stage" data-node={node.id} data-kind="walk">
          <ApartmentExplore key={node.id} walk={walk} onWalk={setWalk} mission={node.mission ?? "light"} intro={text}
            onFinish={(done) => { sfx(done ? "win" : "blip"); onChange(finishWalk(state, done, walk.items.includes("photo"))); }} />
        </div>
      ) : (
      <>
      {node.kind === "sparks" ? (
        <div data-testid="stage" data-node={node.id} data-kind="sparks" className="shrink-0 px-3 py-2">
          <SparkGame key={node.id} motion={settings.motion} rules={HARD_RULES} onDone={(stars) => { sfx("blip"); onChange(finishSparks(state, stars)); }} />
        </div>
      ) : node.kind === "lock" ? (
        <div data-testid="stage" data-node={node.id} data-kind="lock" className="shrink-0 px-3 py-2">
          <CatchGame key={node.id} onDone={() => { sfx("blip"); onChange(finishLock(state, true)); }} onSkip={() => { sfx("blip"); onChange(finishLock(state, false)); }} />
        </div>
      ) : (
      <div
        data-testid="stage"
        data-node={node.id}
        data-kind={node.choices ? "choice" : node.kind}
        className="game-scene relative aspect-[3/2] w-full shrink-0 overflow-hidden"
        data-motion={settings.motion}
      >
        <Backdrop key={node.bg} id={node.bg} {...(stage.scene ? { scene: stage.scene, onSceneFail: sceneFailed } : {})} />
        {node.kind === "card" ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-night/70 px-4 text-center">
            <p className="font-pixel text-sm text-neon-cyan">Акт {node.act}</p>
            <h2 className="font-pixel text-2xl leading-snug text-primary text-glow">{ACTS[node.act]}</h2>
          </div>
        ) : scene ? (
          <>
            <SceneFx key={scene} scene={scene} motion={settings.motion} light={stage.light} nodeId={node.id} />
            {node.id === "d2_room9" ? <Cast stage={stage} speaker={speaker} mode={mode} talking={!typed.done} nodeId={node.id} motion={settings.motion} /> : null}
          </>
        ) : (
          <>
            {stage.props ? <StageProps props={stage.props} /> : null}
            <Cast stage={stage} speaker={speaker} mode={mode} talking={!typed.done} nodeId={node.id} motion={settings.motion}
              {...(node.id === "a3_touch" ? { onPet: () => { sfx("purr"); answer(0); } } : {})} />
          </>
        )}
        {scene ? null : <Atmosphere bg={node.bg} motion={settings.motion} flicker={LAMP_FLICKER.has(node.id)} light={stage.light} nodeId={node.id} />}
        {node.stage.fx === "spark" && !scene ? <Sparks /> : null}
      </div>
      )}

        {actions ? (
          <div className="shrink-0 px-3 py-2">
            <p className="mb-2 bg-background px-2 py-1 font-body text-xl text-neon-cyan">{actions.hint}</p>
            <div className="grid grid-cols-3 gap-2">
              {actions.labels.map((label, index) => (
                <button key={label} type="button" onClick={() => { sfx("pick"); answer(index); }}
                  className="pixel-btn min-h-11 bg-secondary px-1 py-2 font-body text-xl font-bold text-foreground">
                  {label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      {node.kind === "basket" ? <Basket basket={state.basket} onPick={(id) => { sfx("pick"); onChange(pickItem(state, id)); }} /> : null}
      <div className="dialogue-area flex flex-1 shrink-0 flex-col gap-3 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {note && note.nodeId === node.id ? (
          <p data-testid="remember" role="status" className="border-2 border-primary bg-card px-3 py-1 text-center font-body text-lg text-primary">
            ♥ {fillNames(note.text, mode).replaceAll("{catName}", state.flags["catName"] ?? "Кот")}
          </p>
        ) : null}
        <div className="dialogue-box relative min-h-32 px-3 pt-4 pb-3" aria-live="polite">
          {name ? (
            <p
              className={cn(
                "absolute -top-4 left-2 border-3 border-night px-2 py-1 font-pixel text-xs",
                speaker === "alina" && "bg-primary text-primary-foreground",
                speaker === "sasha" && "bg-neon-cyan text-primary-foreground",
                speaker === "cat" && "bg-neon-pink text-primary-foreground",
              )}
            >
              {name}
            </p>
          ) : null}
          <p
            data-testid="line"
            className={cn(
              "font-body text-[1.5rem] leading-7 text-card-foreground",
              !name && "text-muted-foreground",
            )}
          >
            <span>{text.slice(0, typed.shown)}</span>
            <span className="opacity-0">{text.slice(typed.shown)}</span>
          </p>
        </div>

        <div className="flex flex-col gap-2">
          {node.kind === "end" ? (
            <>
              <p data-testid="ending" className="text-center font-pixel text-xs leading-5 text-neon-cyan">
                {endingTitle(state.sparks, state.flags)}
                <br />
                Искр собрано: {state.sparks}
              </p>
              {filmClosed ? null : state.flags["ending"] === "family" ? (
                <AnimatedEnding catName={state.flags["catName"] ?? "Искра"} mode={mode} motion={settings.motion} ending={`${endingTitle(state.sparks, state.flags)} · искр: ${state.sparks}`} onClose={() => setFilmClosed(true)} />
              ) : (
                <FinalCutscene flags={state.flags} mode={mode} motion={settings.motion} ending={`${endingTitle(state.sparks, state.flags)} · искр: ${state.sparks}`} onClose={() => setFilmClosed(true)} />
              )}
              <PixelButton onClick={() => setFilmClosed(false)} variant="secondary">Кат-сцена ещё раз</PixelButton>
              <PixelButton onClick={onRestart}>Сыграть ещё раз</PixelButton>
              <PixelButton onClick={onHome} variant="secondary">
                На главный экран
              </PixelButton>
            </>
          ) : node.kind === "basket" ? (
            <PixelButton
              onClick={() => {
                sfx("blip");
                onChange(checkout(state));
              }}
              disabled={!basketDone(state.basket)}
            >
              {basketDone(state.basket)
                ? "На кассу"
                : `По списку: ${gotCount} из ${requiredCount}`}
            </PixelButton>
          ) : node.kind === "lock" ? (
            <p className="py-1 text-center font-body text-lg text-neon-cyan">Пройди все пять этажей чердака ↑</p>
          ) : node.kind === "sparks" ? (
            <p className="py-1 text-center font-body text-lg text-neon-cyan">Лови искры на поле ↑</p>
          ) : actions ? (
            <p className="py-1 text-center font-body text-lg text-neon-cyan">Выбери, что сделать ↑</p>
          ) : node.choices ? (
            node.choices.map((choice, index) => (
              <PixelButton
                key={choice.label}
                variant="secondary"
                onClick={() => {
                  sfx("blip");
                  answer(index);
                }}
              >
                {choice.preview ? (
                  <span className="flex items-center gap-3">
                    <span aria-hidden="true" className="flex h-20 w-14 shrink-0 items-end justify-center overflow-hidden">
                      <Sprite name={choice.preview} alt="" fallback={null} className="h-full object-contain" eager />
                    </span>
                    <span>{fillNames(choice.label, mode)}</span>
                  </span>
                ) : (
                  fillNames(choice.label, mode)
                )}
              </PixelButton>
            ))
          ) : (
            <PixelButton onClick={next}>
              <span className="flex items-center justify-between">
                Дальше <Icon name="next" className="anim-blink h-5 w-4" />
              </span>
            </PixelButton>
          )}
        </div>
      </div>
      </>
      )}
    </>
  );
}

export function Game() {
  const [screen, setScreen] = useState<Screen>("title");
  const [state, setState] = useState<GameState>(startState);
  const [saved, setSaved] = useState<GameState | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);
  const [history, setHistory] = useState<DialogueEntry[]>([]);
  const onLine = useCallback((entry: DialogueEntry) => setHistory(previous => previous.at(-1)?.text === entry.text ? previous : [...previous.slice(-79), entry]), []);

  // Saved progress and settings live in the browser, so read them after the page loads.
  useEffect(() => {
    const loaded = loadSettings();
    setSettings(loaded);
    setSoundEnabled(loaded.sound);
    setEffectsEnabled(loaded.effects);
    setVoicesEnabled(loaded.voices);
    setSaved(loadSave());
    setReady(true);
    // Warm up every sprite so emotions switch without a blank frame.
    for (const url of Object.values(SPRITE_URLS)) new Image().src = url;
  }, []);

  const updateSettings = (next: Settings) => {
    setSettings(next);
    writeSettings(next);
    setSoundEnabled(next.sound);
    setEffectsEnabled(next.effects);
    setVoicesEnabled(next.voices);
  };

  const change = (next: GameState) => {
    setState(next);
    setSaved(next);
    writeSave(next);
  };

  const [arcade, setArcade] = useState(false);
  const [film, setFilm] = useState(false);
  const [animation, setAnimation] = useState(false);
  const [chaptersOpen, setChaptersOpen] = useState(false);

  const startNew = () => {
    sfx("start");
    setHistory([]);
    clearSave();
    change(startState());
    setScreen("game");
    setChaptersOpen(false);
  };

  const startChapter = (act: number) => {
    sfx("start");
    setHistory([]);
    change(startStateAtAct(act));
    setScreen("game");
    setChaptersOpen(false);
  };

  const node = getNode(state.nodeId);
  const mode = settings.names;

  return (
    <div className="flex min-h-dvh justify-center bg-night">
      <main
        onPointerDown={() => { try { unlockAudio(); } catch { /* Audio must never block game input. */ } if (settings.haptics && typeof navigator.vibrate === "function") { try { navigator.vibrate(12); } catch { /* Haptics are optional. */ } } }}
        onKeyDown={unlockAudio}
        data-ready={ready}
        data-motion={settings.motion}
        className="relative flex min-h-dvh w-full max-w-[900px] flex-col bg-background text-foreground"
      >
        <header className="z-10 flex shrink-0 items-center justify-between gap-2 px-2 py-2 pt-[max(0.5rem,env(safe-area-inset-top))]">
          {screen === "game" ? (
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setScreen("title")}
                aria-label="На главный экран"
                className="pixel-btn flex min-h-11 min-w-11 shrink-0 items-center justify-center bg-secondary text-secondary-foreground"
              >
                <Icon name="back" className="h-5 w-5" />
              </button>
              <p className="min-w-0 truncate font-pixel text-[10px] leading-4 text-muted-foreground">
                Акт {node.act}
                <br />
                <span className="inline-flex items-center gap-1 text-spark">
                  <Icon name="spark" className="h-3 w-3" />
                  <span className="sr-only">Искры:</span> {state.sparks}
                </span>
              </p>
            </div>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2">
            <button type="button" aria-label={settings.sound ? "Выключить звук" : "Включить звук"} aria-pressed={settings.sound} onClick={() => updateSettings({ ...settings, sound: !settings.sound })} className="toolbar-btn">
              <Icon name={settings.sound ? "note" : "noteOff"} className="h-5 w-5" />
            </button>
            <GameMenu settings={settings} onSettings={updateSettings} history={history} onRestart={startNew} playing={screen === "game"} />
          </div>
        </header>

        {screen === "title" && arcade ? (
          <section className="flex flex-col gap-3 px-3 py-2">
            <CatchGame />
            <PixelButton variant="secondary" className="text-center" onClick={() => setArcade(false)}>Назад</PixelButton>
          </section>
        ) : screen === "title" ? (
          <section className="flex flex-1 flex-col">
            <div className="game-scene pointer-events-none relative aspect-[3/2] w-full overflow-hidden">
              <Backdrop id="title" priority scene="home-moment" />
              <SceneFx scene="home-moment" motion={settings.motion} />
              <div className="pointer-events-none absolute inset-x-0 top-4 text-center">
                <p className="font-body text-xl text-foreground text-glow">Маленькая история большого дома</p>
              </div>

            </div>
            <div className="relative z-10 flex flex-1 flex-col items-center gap-4 px-5 py-6 text-center title-copy">
              <p className="font-pixel text-[9px] tracking-widest text-neon-cyan">ПИКСЕЛЬНАЯ НОВЕЛЛА</p>
              <h1 className="font-pixel text-[1.5rem] leading-[1.5] text-primary text-glow">{GAME_TITLE}</h1>
              <p className="font-body text-xl text-neon-cyan">{pairTitle(mode)}</p>
              <p className="max-w-md font-body text-2xl leading-7 text-muted-foreground">
                Новый дом. Сорок коробок. Один рыжий кот,<br className="hidden sm:block" /> который знает больше, чем кажется.
              </p>
              <div className="mt-auto flex w-full max-w-md flex-col gap-3 pt-2">
                <PixelButton onClick={startNew} className="text-center font-pixel text-sm">Начать</PixelButton>
                <PixelButton variant="secondary" className="text-center" onClick={() => setFilm(true)}>Кат-сцена финала</PixelButton>
                <PixelButton variant="secondary" className="text-center" onClick={() => setAnimation(true)}>Анимированная концовка</PixelButton>
                {animation ? <AnimatedEnding catName="Искра" mode={settings.names} motion={settings.motion} onClose={() => setAnimation(false)} /> : null}
                {film ? <FinalCutscene flags={{}} mode={settings.names} motion={settings.motion} onClose={() => setFilm(false)} /> : null}
                <PixelButton variant="secondary" className="text-center" onClick={() => setArcade(true)}>Мини-игра: квадратный чердак · 5 этажей</PixelButton>
                <PixelButton variant="secondary" className="text-center" onClick={() => setChaptersOpen(value => !value)}>{chaptersOpen ? "Скрыть главы" : "Выбрать главу"}</PixelButton>
                {chaptersOpen ? (
                  <div className="grid grid-cols-2 gap-2 rounded-sm border-2 border-secondary bg-card p-3 text-left">
                    {Object.entries(ACTS).map(([act, title]) => (
                      <button key={act} type="button" onClick={() => startChapter(Number(act))}
                        className="chapter-choice min-h-16 border-2 border-secondary bg-background px-2 py-2 text-left font-body text-lg text-foreground">
                        <span className="block font-pixel text-[9px] text-neon-cyan">ГЛАВА {act}</span>
                        <span>{title}</span>
                      </button>
                    ))}
                  </div>
                ) : null}
                {saved && saved.nodeId !== startState().nodeId ? (
                  <PixelButton variant="secondary" className="text-center" onClick={() => { setState(saved); setScreen("game"); }}>
                    Продолжить · акт {getNode(saved.nodeId).act}
                  </PixelButton>
                ) : null}
              </div>
              <p className="font-body text-base text-muted-foreground">7 актов · твои решения · ваша история</p>
            </div>
          </section>
        ) : (
          <Play
            state={state}
            mode={mode}
            onChange={change}
            onRestart={startNew}
            onHome={() => setScreen("title")}
            settings={settings}
            onLine={onLine}
          />
        )}
      </main>
    </div>
  );
}

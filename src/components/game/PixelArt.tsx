// Hand-drawn pixel fallback art, used when a sprite image is missing or fails to load.
// Colours here are artwork pixels, not UI theme colours.
import type { AlinaEmo, DuoPose, SashaEmo } from "@/game/story";

const INK: Record<string, string> = {
  o: "#1a1020",
  h: "#3b2620",
  H: "#5c3b30",
  n: "#a5825f",
  s: "#f0c8b4",
  b: "#e89aa6",
  g: "#15101c",
  q: "#17121d", // Glasses frames
  k: "#1c1a22",
  K: "#34303f",
  O: "#e8974a",
  L: "#f6c890",
  e: "#2a2030",
  p: "#e58aa8",
  P: "#e07ab8",
  D: "#a84a88",
  w: "#f4eefa",
  W: "#2a2040",
  t: "#15101c",
  y: "#ffd966",
  G: "#6fbf73",
  r: "#e0564f",
  c: "#6fd3e8",
  B: "#8a6a4a",
  x: "currentColor",
};

type Face = "open" | "closed" | "wide";

interface PixelArtProps {
  rows: string[];
  label: string;
  className?: string;
  face?: Face;
  mouth?: string;
}

export function PixelArt({ rows, label, className, face = "open", mouth }: PixelArtProps) {
  const width = Math.max(...rows.map((row) => row.length));
  const cells: React.ReactNode[] = [];
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch === ".") return;
      const key = `${x}-${y}`;
      if (ch === "E") {
        // Eye slot: skin underneath, then the eye shape for the current emotion.
        cells.push(<rect key={`${key}s`} x={x} y={y} width={1.02} height={1.02} fill={INK["s"]} />);
        cells.push(
          face === "closed" ? (
            <rect key={key} x={x} y={y + 0.55} width={1.02} height={0.45} fill={INK["e"]} />
          ) : (
            <rect
              key={key}
              x={x}
              y={face === "wide" ? y - 0.3 : y}
              width={1.02}
              height={face === "wide" ? 1.32 : 1.02}
              fill={INK["e"]}
            />
          ),
        );
        return;
      }
      const fill = ch === "M" ? (mouth ?? INK["s"]) : INK[ch];
      if (!fill) return;
      cells.push(<rect key={key} x={x} y={y} width={1.02} height={1.02} fill={fill} />);
    });
  });
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${width} ${rows.length}`}
      shapeRendering="crispEdges"
      className={className}
      data-fallback="true"
    >
      {cells}
    </svg>
  );
}

const ALINA = [
  "....oooooooo....",
  "..oohhhhhhhhoo..",
  ".ohhhHHHHhhhhho.",
  ".ohhHHHHHHhhhho.",
  "ohhhHHHHHHhhhhho",
  "ohhhhshhhhshhhho",
  "ohhhssshhsssshho",
  "ohhqEEqqqEEqhhho",
  "ohhsbssMMssbshho",
  "ohhhssssssssshho",
  "ohhhhossssohhhho",
  "ohhhkkkkkkkkhhho",
  "ohhkkkkKKkkkkhho",
  "ohhkkkkkkkkkkhho",
  "ohkkkkkkkkkkkkho",
  "oooooooooooooooo",
];

// Sasha's head is intentionally bare: the top contour is scalp, not hair.
const SASHA = [
  "....oooooooo....",
  "...onnnnnnnno...",
  "..onnnnnnnnnno..",
  "..onnnnnnnnnno..",
  "..onssssssssno..",
  ".osssssssssssso.",
  ".ossEEsssEEssso.",
  ".osbssssssssbso.",
  "..ossssMMsssso..",
  "...osssssssso...",
  "..okkkkkkkkkko..",
  ".okkKkkkkkkKkko.",
  ".okkkkkKKkkkkko.",
  ".okkKkkkkkkKkko.",
  ".okkkkkkkkkkkko.",
  ".oooooooooooooo.",
];

const CAT = [
  ".o........o.",
  "oOo......oOo",
  "oOOooooooOOo",
  "oOOOOOOOOOOo",
  "oOeOOOOOOeOo",
  "oOOOLppLOOOo",
  ".oOLLLLLLOo.",
  ".oOOLLLLOOo.",
  ".oOOOLLOOOoo",
  ".oOOOLLOOOOo",
  ".oOLOOOOLOo.",
  ".oooooooooo.",
];

const CAR = [
  "......oooooooo......",
  ".....oPWWWPWWWo...oo",
  "....oPWWWWPWWWWo..oP",
  ".oooPPPPPPPPPPPPoooP",
  "oyPPPPPPPPPPPPPPPPPo",
  "oPPPDDDDDDDDDDDDPPPo",
  "oPPtttPPPPPPPPtttPPo",
  ".ootttooooooootttoo.",
  "...ttt........ttt...",
];

const ITEMS: Record<string, string[]> = {
  pineapple: [
    "..G.G...",
    ".GGGGG..",
    "..GGG...",
    ".oyyyo..",
    "oyOyOyo.",
    "oyyOyyo.",
    "oyOyOyo.",
    ".ooooo..",
  ],
  pelmeni: [
    ".oooooo.",
    "owwwwwwo",
    "owccccwo",
    "owcwwcwo",
    "owcwwcwo",
    "owccccwo",
    "owwwwwwo",
    ".oooooo.",
  ],
  chips: [
    ".oooooo.",
    "orrrrrro",
    "orryyrro",
    "oryyyyro",
    "oryyyyro",
    "orryyrro",
    "orrrrrro",
    ".oooooo.",
  ],
  tea: [
    "........",
    ".oooooo.",
    "oGGGGGGo",
    "oGwwwwGo",
    "oGwGGwGo",
    "oGwwwwGo",
    "oGGGGGGo",
    ".oooooo.",
  ],
  bulb: [
    "..oooo..",
    ".oyyyyo.",
    "oyywyyyo",
    "oyyyyyyo",
    ".oyyyyo.",
    "..oyyo..",
    "..oBBo..",
    "..oooo..",
  ],
  catfood: [
    ".o....o.",
    "oOo..oOo",
    "oOOooOOo",
    "oOOOOOOo",
    "oOwOOwOo",
    "oOOppOOo",
    "oOOOOOOo",
    ".oooooo.",
  ],
  sponge: [
    "........",
    ".oooooo.",
    "oGGGGGGo",
    "oyyyyyyo",
    "oyoyyoyo",
    "oyyyyyyo",
    "oyyooyyo",
    ".oooooo.",
  ],
};

const ICONS = {
  note: ["...xxx.", "...x.x.", "...x...", "...x...", ".xxx...", "xxxx...", ".xx...."],
  noteOff: ["r..xxx.", ".r.x.x.", "..rx...", "...r...", ".xxxr..", "xxxx.r.", ".xx...r"],
  back: ["...x...", "..xx...", ".xxxxxx", "xxxxxxx", ".xxxxxx", "..xx...", "...x..."],
  next: ["x....", "xx...", "xxx..", "xxxx.", "xxx..", "xx...", "x...."],
  spark: ["...x...", "...x...", "..xxx..", "xxxxxxx", "..xxx..", "...x...", "...x..."],
} satisfies Record<string, string[]>;

/** Small UI glyph drawn in pixels, coloured by the surrounding text colour. */
export function Icon({ name, className }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${ICONS[name][0]?.length ?? 7} ${ICONS[name].length}`}
      shapeRendering="crispEdges"
      className={className}
    >
      {ICONS[name].flatMap((row, y) =>
        [...row].map((ch, x) =>
          ch === "." ? null : (
            <rect key={`${x}-${y}`} x={x} y={y} width={1.02} height={1.02} fill={INK[ch]} />
          ),
        ),
      )}
    </svg>
  );
}

interface Mood {
  face: Face;
  mouth?: string;
  emote?: string;
}

const MOODS: Record<AlinaEmo | SashaEmo, Mood> = {
  neutral: { face: "open" },
  shy: { face: "closed", mouth: INK["b"] ?? "", emote: "!" },
  confused: { face: "wide", mouth: INK["e"] ?? "", emote: "?" },
  happy: { face: "closed", mouth: INK["p"] ?? "", emote: "♥" },
  sad: { face: "open", mouth: INK["e"] ?? "", emote: "…" },
  headphones: { face: "open", emote: "♪" },
  sparkle: { face: "wide", mouth: INK["p"] ?? "", emote: "✦" },
  annoyed: { face: "closed", mouth: INK["e"] ?? "", emote: "#" },
  blush: { face: "open", mouth: INK["b"] ?? "", emote: "♥" },
  thinking: { face: "closed", emote: "…" },
  bed: { face: "wide", mouth: INK["p"] ?? "", emote: "✦" },
  bags: { face: "open", mouth: INK["b"] ?? "", emote: "♥" },
};

const DUO_EMOTE: Record<DuoPose, string> = {
  tap: "!",
  chocolate: "♥",
  together: "♥",
  kiss: "♥",
  hug: "♥",
  cheek: "♥",
  bench: "♥",
  peek: "♥",
  sleep: "zzz",
};

function Emote({ children }: { children: string }) {
  return (
    <span
      aria-hidden="true"
      className="absolute -top-1 right-0 font-pixel text-sm text-primary text-glow"
    >
      {children}
    </span>
  );
}

export function FallbackPerson({
  who,
  emo,
  label,
}: {
  who: "alina" | "sasha";
  emo: AlinaEmo | SashaEmo;
  label: string;
}) {
  const mood = MOODS[emo];
  return (
    <span className="relative block w-full">
      <PixelArt
        rows={who === "alina" ? ALINA : SASHA}
        label={label}
        face={mood.face}
        {...(mood.mouth ? { mouth: mood.mouth } : {})}
        className="block w-full"
      />
      {mood.emote ? <Emote>{mood.emote}</Emote> : null}
    </span>
  );
}

export function FallbackDuo({ pose, label }: { pose: DuoPose; label: string }) {
  const face: Face = pose === "together" || pose === "peek" ? "open" : "closed";
  return (
    <span role="img" aria-label={label} className="relative flex w-full items-end">
      <PixelArt rows={ALINA} label="" face={face} className="block w-1/2" />
      <PixelArt rows={SASHA} label="" face={face} className="-ml-[4%] block w-1/2" />
      <span
        aria-hidden="true"
        className="absolute -top-2 left-1/2 -translate-x-1/2 font-pixel text-sm text-primary text-glow"
      >
        {DUO_EMOTE[pose]}
      </span>
    </span>
  );
}

export function FallbackCat({ label }: { label: string }) {
  return <PixelArt rows={CAT} label={label} className="block w-full" />;
}

export function FallbackCar({ label }: { label: string }) {
  return <PixelArt rows={CAR} label={label} className="block w-full" />;
}

export function ItemIcon({ id, className }: { id: string; className?: string }) {
  const rows = ITEMS[id];
  if (!rows) return null;
  return <PixelArt rows={rows} label="" {...(className ? { className } : {})} />;
}

const PROP_ROWS: Record<"bed" | "bed-box" | "bag", string[]> = {
  bed: [
    "..oooooooo..",
    ".oDDDDDDDDo.",
    "oDppppppppDo",
    "oDppppppppDo",
    "oDDDDDDDDDDo",
    ".oooooooooo.",
  ],
  "bed-box": [
    "oo........oo",
    "oBooooooooBo",
    "oBDppppppDBo",
    "oBBBBBBBBBBo",
    "oBBBBnnBBBBo",
    "oBBBBBBBBBBo",
    "oooooooooooo",
  ],
  bag: [
    "..o..o..",
    ".owoowo.",
    ".owGrwo.",
    "owwwwwwo",
    "owwwwwwo",
    "owwwwwwo",
    ".oooooo.",
  ],
};

export function FallbackProp({ kind, label }: { kind: "bed" | "bed-box" | "bag"; label: string }) {
  return <PixelArt rows={PROP_ROWS[kind]} label={label} className="block w-full" />;
}

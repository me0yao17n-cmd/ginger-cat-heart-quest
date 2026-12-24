import type { SceneId } from "@/game/story";
import { Icon } from "./PixelArt";

interface Glow { x: number; y: number; size: number; tone: "pink" | "warm" | "cyan" }
interface SceneLook {
  glows?: Glow[];
  /** Small stars that blink: fairy lights, city windows, magic dust. */
  twinkles?: [number, number][];
  snow?: boolean;
  /** Sleepy "z z z" drifting up from this point. */
  sleep?: [number, number];
}

// Where the lights are in each illustration, in percent of the frame.
const SLEEP_LOOK: SceneLook = {
    glows: [{ x: 20, y: 26, size: 26, tone: "warm" }, { x: 85, y: 6, size: 20, tone: "pink" }],
    twinkles: [[8, 4], [15, 10], [22, 12], [29, 9], [35, 4]],
    sleep: [70, 30],
};

const LOOKS: Partial<Record<SceneId, SceneLook>> = {
  walk: { glows: [{ x: 15, y: 19, size: 34, tone: "pink" }], twinkles: [[52, 8], [70, 5], [36, 12]], snow: true },
  carbags: { glows: [{ x: 87, y: 8, size: 22, tone: "pink" }], twinkles: [[30, 31], [18, 62], [75, 70]], snow: true },
  catmeet: { glows: [{ x: 58, y: 6, size: 38, tone: "pink" }], twinkles: [[42, 43], [20, 30], [80, 62]], snow: true },
  spark: {
    glows: [{ x: 51, y: 64, size: 46, tone: "pink" }, { x: 15, y: 17, size: 26, tone: "pink" }],
    twinkles: [[44, 56], [58, 58], [50, 74], [38, 70], [62, 72]],
  },
  "home-window": {
    glows: [{ x: 80, y: 12, size: 22, tone: "pink" }],
    twinkles: [[13, 14], [14, 34], [12, 52], [95, 20], [94, 44], [45, 36], [62, 40]],
  },
  "home-sofa": {
    glows: [{ x: 52, y: 14, size: 30, tone: "warm" }, { x: 91, y: 7, size: 16, tone: "pink" }],
    twinkles: [[78, 30], [86, 34], [70, 4]],
  },
  "home-box": {
    glows: [{ x: 82, y: 19, size: 30, tone: "warm" }],
    twinkles: [[8, 6], [16, 8], [88, 4], [95, 6], [40, 36], [56, 38]],
  },
  "home-moment": {
    glows: [{ x: 50, y: 62, size: 40, tone: "warm" }],
    twinkles: [[10, 6], [22, 10], [36, 8], [66, 8], [82, 12], [48, 52], [56, 66]],
  },
};

/** Light, looping life for a full-frame illustration: glowing lamps, blinking lights, snow. */
export function SceneFx({ scene, motion, light, nodeId }: { scene: SceneId; motion: boolean; light?: "dusk" | "pop" | "dark" | "phone" | "garland" | undefined; nodeId?: string }) {
  const look = LOOKS[scene] ?? SLEEP_LOOK;
  return (
    <div aria-hidden="true" data-testid="scene-fx" data-scene={scene} data-light={light ?? "ambient"} data-node={nodeId} data-moving={motion} className="scene-fx pointer-events-none absolute inset-0">
      {look.glows?.map((glow, i) => (
        <i
          key={`g${i}`}
          className="scene-glow"
          data-tone={glow.tone}
          style={{ left: `${glow.x}%`, top: `${glow.y}%`, width: `${glow.size}%`, animationDelay: `${i * -1.3}s` }}
        />
      ))}
      {look.twinkles?.map(([x, y], i) => (
        <span key={`t${i}`} className="scene-twinkle text-spark" style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${i * -0.47}s` }}>
          <Icon name="spark" className="h-2.5 w-2.5" />
        </span>
      ))}
      {look.sleep ? (
        <span className="scene-sleep font-pixel text-[10px] text-foreground" style={{ left: `${look.sleep[0]}%`, top: `${look.sleep[1]}%` }}>
          <b>z</b><b>z</b><b>Z</b>
        </span>
      ) : null}
      {look.snow ? (
        <div className="snow-layer" data-moving={motion}>
          {Array.from({ length: 24 }, (_, i) => (
            <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 100}%`, animationDelay: `${-i * 0.7}s`, animationDuration: `${6 + (i % 5)}s`, width: i % 3 ? 2 : 4, height: i % 3 ? 2 : 4 }} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

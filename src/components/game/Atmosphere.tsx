import type { BgId } from "@/game/story";

export function Atmosphere({ bg, motion, flicker, light, nodeId }: { bg: BgId; motion: boolean; flicker?: boolean; light?: "dusk" | "pop" | "dark" | "phone" | "garland" | undefined; nodeId?: string }) {
  const outside = bg === "parking" || bg === "yard";
  return <div aria-hidden="true" className="atmosphere pointer-events-none absolute inset-0" data-bg={bg} data-weather={outside ? "snow" : "warm"}>
    <div data-testid="story-lighting" data-light={light ?? "ambient"} data-node={nodeId} className="story-lighting absolute inset-0" />
    {outside ? <div className="snow-layer" data-moving={motion}>
      {Array.from({ length: 24 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 100}%`, animationDelay: `${-i * 0.7}s`, animationDuration: `${6 + i % 5}s`, width: i % 3 ? 2 : 4, height: i % 3 ? 2 : 4 }} />)}
    </div> : <div className="room-light" />}
    {/* The yard lamp sits at the top left of the painted yard. */}
    {bg === "yard" ? <i data-testid="lamp" data-flicker={Boolean(flicker)} className="yard-lamp" /> : null}
    {bg === "kitchen" ? <i className="fridge-glow" /> : null}
    {bg === "parking" ? <i className="headlights" /> : null}
    {bg === "greenhouse" ? <div className="greenhouse-fireflies" data-moving={motion}>
      {Array.from({ length: 7 }, (_, i) => <i key={i} style={{ left: `${12 + (i * 17) % 78}%`, top: `${18 + (i * 29) % 65}%`, animationDelay: `${-i * 1.4}s` }} />)}
    </div> : null}
  </div>;
}

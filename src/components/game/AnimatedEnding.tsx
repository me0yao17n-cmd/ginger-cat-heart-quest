import { useEffect, useRef, useState } from "react";
import { SPRITE_URLS } from "@/game/assets";
import { sfx } from "@/game/audio";
import { fillNames, type NameMode } from "@/game/names";
import { drawEnding, ENDING_SHOTS, type Pictures } from "./endingScene";

const files = import.meta.glob<string>("@/assets/doll/*.png", { eager: true, query: "?url", import: "default" });

function load(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/** The animated ending: the two of them on the roof, hair in the wind. */
export function AnimatedEnding({ catName, mode, motion, ending, onClose }: {
  catName: string;
  mode: NameMode;
  motion: boolean;
  ending?: string;
  onClose: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const [pictures, setPictures] = useState<Pictures | null>(null);
  const [index, setIndex] = useState(0);
  const shot = ENDING_SHOTS[index] ?? ENDING_SHOTS[0]!;
  const last = index === ENDING_SHOTS.length - 1;
  const next = () => setIndex((i) => Math.min(ENDING_SHOTS.length - 1, i + 1));

  useEffect(() => {
    let alive = true;
    const parts = Object.entries(files).map(([path, url]) => [path.split("/").pop()!.replace(".png", ""), url] as const);
    const cat = (SPRITE_URLS as Record<string, string>)["cat-sit"];
    if (cat) parts.push(["cat", cat]);
    void Promise.all(parts.map(async ([name, url]) => [name, await load(url)] as const)).then((loaded) => {
      if (alive) setPictures(Object.fromEntries(loaded));
    });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!pictures) return;
    if (shot.sound) sfx(shot.sound);
    if (last) return;
    const timer = window.setTimeout(next, shot.ms);
    return () => window.clearTimeout(timer);
  }, [index, pictures]);

  // One drawing loop; the camera glides from where it was to the new shot.
  const shotRef = useRef(shot);
  shotRef.current = shot;
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context || !pictures) return;
    const camera = { x: shotRef.current.x, y: shotRef.current.y, zoom: shotRef.current.zoom };
    let frame = 0;
    let previous = 0;
    let since = 0;
    let current = shotRef.current;
    const tick = (now: number) => {
      const passed = previous ? Math.min(0.1, (now - previous) / 1000) : 0;
      previous = now;
      if (current !== shotRef.current) { current = shotRef.current; since = 0; }
      since += passed;
      const ease = motion ? Math.min(1, passed * 1.8) : 1;
      camera.x += (current.x - camera.x) * ease;
      camera.y += (current.y - camera.y) * ease;
      camera.zoom += (current.zoom - camera.zoom) * ease;
      drawEnding(context, pictures, { time: motion ? now / 1000 : 0, since: motion ? since : 9, camera, shot: current });
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [pictures, motion]);

  const text = fillNames(shot.text, mode).replaceAll("{catName}", catName);

  return (
    <div role="dialog" aria-label="Анимированная концовка" className="fixed inset-0 z-[60] flex flex-col items-center justify-center gap-3 overflow-hidden bg-[#0c0716] px-2 py-3" onClick={next}>
      <canvas ref={canvas} width={600} height={750} aria-label="Алина и Саша на крыше, ветер шевелит волосы" className="block w-full max-w-[min(100%,56vh)]" />
      <div key={index} className="flex min-h-24 flex-col items-center justify-center gap-2 px-3 text-center" aria-live="polite">
        <p className={last ? "font-pixel text-2xl text-primary text-glow" : "font-body text-2xl text-white"}>{pictures ? text : "Секунду…"}</p>
        {last && ending ? <p className="font-pixel text-xs leading-5 text-neon-cyan">{ending}</p> : null}
      </div>
      <button type="button" onClick={(event) => { event.stopPropagation(); onClose(); }} className="pixel-btn min-h-11 bg-secondary px-5 font-body text-base text-secondary-foreground">
        {last ? "Закрыть" : "Пропустить"}
      </button>
    </div>
  );
}

import { useEffect, useState } from "react";
import { clearBackdrop, cutFrames, looksLeft, trimLightFringe } from "@/game/spriteCut";

export interface WalkFrame { url: string; w: number; h: number; anchor: number }
export interface WalkSet {
  /** front, back, side looking left, side looking right; each: standing, step one, step two. */
  views: { frames: WalkFrame[]; mirrored: boolean }[];
  /** Height of the standing front view in sheet pixels, the measure for scaling. */
  height: number;
}

const COLS = 8;
const ROWS = 3;

/** Loads the sheet and cuts it into the two heroes; `null` until ready or if the browser cannot. */
export function useWalkSprites(url: string): { alina: WalkSet; sasha: WalkSet } | null {
  const [sets, setSets] = useState<{ alina: WalkSet; sasha: WalkSet } | null>(null);

  useEffect(() => {
    let alive = true;
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) return;
        context.drawImage(image, 0, 0);
        const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
        clearBackdrop(data, canvas.width, canvas.height);
        const frames = cutFrames(data, canvas.width, canvas.height, COLS, ROWS);
        if (frames.some((f) => !f)) return;

        const toUrl = (index: number): WalkFrame => {
          const source = frames[index]!;
          // Columns 0-3 of every row are Alina: her hair also loses the white streaks.
          const frame = trimLightFringe(source, index % COLS < 4);
          const small = document.createElement("canvas");
          small.width = frame.w;
          small.height = frame.h;
          small.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(frame.pixels), frame.w, frame.h), 0, 0);
          return { url: small.toDataURL(), w: frame.w, h: frame.h, anchor: frame.anchor };
        };
        // Only one side view is drawn; the other direction is its exact mirror.
        // His side drawings in this sheet look the opposite way from hers.
        const left = looksLeft(frames[2]!);
        const build = (first: number, sideLooksLeft: boolean): WalkSet => {
          const column = (c: number) => [0, 1, 2].map((row) => toUrl(row * COLS + first + c));
          const side = column(2);
          return {
            height: frames[first]!.h,
            views: [
              { frames: column(0), mirrored: false },
              { frames: column(1), mirrored: false },
              { frames: side, mirrored: !sideLooksLeft },
              { frames: side, mirrored: sideLooksLeft },
            ],
          };
        };
        const ready = { alina: build(0, left), sasha: build(4, !left) };
        if (alive) setSets(ready);
      } catch {
        // The plain grid slicing stays on screen.
      }
    };
    image.src = url;
    return () => { alive = false; };
  }, [url]);

  return sets;
}

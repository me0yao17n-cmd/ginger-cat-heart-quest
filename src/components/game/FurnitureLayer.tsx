import bed from "@/assets/furniture/bed.svg";
import shelf from "@/assets/furniture/shelf.svg";
import nightstand from "@/assets/furniture/nightstand.svg";
import stove from "@/assets/furniture/stove.svg";
import fridge from "@/assets/furniture/fridge.svg";
import sofa from "@/assets/furniture/sofa.svg";
import coffeeTable from "@/assets/furniture/coffee-table.svg";
import window from "@/assets/furniture/window.svg";
import catBed from "@/assets/furniture/cat-bed.svg";
import tv from "@/assets/furniture/tv.svg";

const OBJECTS = [
  { src: shelf, x: 160, y: 330 }, { src: bed, x: 310, y: 335 },
  { src: nightstand, x: 468, y: 275 }, { src: stove, x: 950, y: 300 },
  { src: fridge, x: 1440, y: 300 }, { src: sofa, x: 1100, y: 745 },
  { src: coffeeTable, x: 1280, y: 762 }, { src: window, x: 1400, y: 660 },
  { src: catBed, x: 1183, y: 748 }, { src: tv, x: 1545, y: 745 },
] as const;

/** Independent pixel-art furniture files, layered over the apartment map. */
export function FurnitureLayer() {
  return <g aria-label="Мебель и предметы квартиры" pointerEvents="none">
    {OBJECTS.map((object) => (
      <image key={object.src} href={object.src} x={object.x - 38} y={object.y - 42}
        width="76" height="76" style={{ imageRendering: "pixelated" }} />
    ))}
  </g>;
}

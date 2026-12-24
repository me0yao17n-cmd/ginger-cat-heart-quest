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
import { APARTMENT_FURNITURE, type SpotId } from "@/game/apartment";

const ASSETS: Record<SpotId, string> = {
  shelf, bed, nightstand, stove, fridge, sofa, table: coffeeTable, window, catbed: catBed, tv,
};

/** Visual placement is read from the same world definition as collision and interaction. */
export function FurnitureLayer() {
  return <g aria-label="Мебель и предметы квартиры" pointerEvents="none">
    {APARTMENT_FURNITURE.map((object) => (
      <image key={object.id} href={ASSETS[object.id]}
        x={object.x - object.width / 2} y={object.y - object.height / 2}
        width={object.width} height={object.height}
        style={{ imageRendering: "pixelated" }} />
    ))}
  </g>;
}

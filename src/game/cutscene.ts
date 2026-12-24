// The closing film: where the camera looks and what is said, depending on the last answers.
import type { Flags } from "./story";

export interface Shot {
  /** Point of the picture in the middle of the frame, 0..1. */
  x: number;
  y: number;
  /** 0.5 shows the whole picture, 1 fills the frame by height. */
  zoom: number;
  text: string;
  sound?: "spark" | "purr" | "win";
  sleeping?: boolean;
}

function promise(flags: Flags): string {
  if (flags["ending"] === "family") return "Роза обещала прийти в субботу. Конечно, с пирогом.";
  if (flags["ending"] === "sunday") return "Теперь по воскресеньям весь дом пахнет пирогом.";
  if (flags["ending"] === "free") {
    return flags["catTrust"] === "yes"
      ? "Он выбирал сам. И выбрал вас."
      : "Кот живёт на два дома. Ночует там, где теплее.";
  }
  return "И никуда не нужно спешить.";
}

export function cutsceneShots(flags: Flags): Shot[] {
  return [
    { x: 0.2, y: 0.5, zoom: 1.15, text: "Тайная комната. Теперь — их комната." },
    { x: 0.82, y: 0.4, zoom: 1.35, text: "За старым стеклом засыпает город." },
    { x: 0.45, y: 0.55, zoom: 1.5, text: promise(flags), sound: "spark" },
    { x: 0.46, y: 0.76, zoom: 2.3, text: "{catName} спит и делает вид, что всё это придумал сам.", sound: "purr", sleeping: true },
    { x: 0.38, y: 0.54, zoom: 2.1, text: "{A}: «{S:voc}… мы дома?»" },
    { x: 0.52, y: 0.5, zoom: 2.1, text: "{S}: «Дома»." },
    { x: 0.5, y: 0.5, zoom: 0.5, text: "Конец", sound: "win" },
  ];
}

export type NameMode = "full" | "short";
export type Who = "A" | "S";
export type NameCase = "nom" | "gen" | "dat" | "acc" | "ins" | "voc";

const FORMS: Record<NameMode, Record<Who, Record<NameCase, string>>> = {
  full: {
    A: { nom: "Алина", gen: "Алины", dat: "Алине", acc: "Алину", ins: "Алиной", voc: "Алин" },
    S: { nom: "Саша", gen: "Саши", dat: "Саше", acc: "Сашу", ins: "Сашей", voc: "Саш" },
  },
  short: {
    A: { nom: "Аля", gen: "Али", dat: "Але", acc: "Алю", ins: "Алей", voc: "Аль" },
    S: { nom: "Шура", gen: "Шуры", dat: "Шуре", acc: "Шуру", ins: "Шурой", voc: "Шур" },
  },
};

export function nameOf(who: Who, mode: NameMode, nameCase: NameCase = "nom"): string {
  return FORMS[mode][who][nameCase];
}

export function pairTitle(mode: NameMode): string {
  return `${nameOf("A", mode)} и ${nameOf("S", mode)}`;
}

const TOKEN = /\{([AS])(?::(nom|gen|dat|acc|ins|voc))?\}/g;

/** Replaces {A}, {S} and cased forms such as {A:acc} with the chosen names. */
export function fillNames(text: string, mode: NameMode): string {
  return text.replace(TOKEN, (_match, who: Who, nameCase?: NameCase) =>
    nameOf(who, mode, nameCase ?? "nom"),
  );
}

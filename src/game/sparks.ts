// Rules of the mini-game «Зажги ночные искры». Pure functions: the screen only draws the round
// and feeds it taps, timer ticks and random cells.

export interface SparkRules {
  goal: number;
  lives: number;
  /** How long a spark lives (ms) at the start of the round and near the end. */
  life: [number, number];
  /** Pause between new sparks (ms) at the start and near the end. */
  delay: [number, number];
  /** Share of sparks that are cold and must be left alone. */
  coldChance: number;
}

/** The round in the menu. */
export const MEDIUM_RULES: SparkRules = { goal: 12, lives: 3, life: [1800, 1100], delay: [850, 520], coldChance: 0.25 };
/** The round inside the story: more sparks to catch, faster, and every third one is cold. */
export const HARD_RULES: SparkRules = { goal: 16, lives: 3, life: [1500, 950], delay: [720, 430], coldChance: 0.34 };

export const SPARK_GOAL = MEDIUM_RULES.goal;
export const SPARK_LIVES = MEDIUM_RULES.lives;
export const SPARK_CELLS = 12; // a 4 × 3 board

export type SparkKind = "warm" | "cold";
export type RoundStatus = "playing" | "won" | "lost";

export interface Spark {
  id: number;
  cell: number;
  kind: SparkKind;
  /** Time (ms) when the spark fades by itself. */
  dies: number;
  /** How long it lives in total, for the countdown ring. */
  life: number;
}

export interface SparkRound {
  lit: number;
  lives: number;
  sparks: Spark[];
  nextId: number;
  rules: SparkRules;
}

export function newRound(rules: SparkRules = MEDIUM_RULES): SparkRound {
  return { lit: 0, lives: rules.lives, sparks: [], nextId: 1, rules };
}

export function roundStatus(round: SparkRound): RoundStatus {
  if (round.lit >= round.rules.goal) return "won";
  if (round.lives <= 0) return "lost";
  return "playing";
}

function eased(lit: number, [from, to]: [number, number], goal: number): number {
  const progress = Math.min(Math.max(lit, 0), goal) / goal;
  return Math.round(from - (from - to) * progress);
}

/** Sparks fade faster as the garland fills up: in the menu round 1.8 s at the start, 1.1 s near the end. */
export function sparkLife(lit: number, rules: SparkRules = MEDIUM_RULES): number {
  return eased(lit, rules.life, rules.goal);
}

/** Pause between new sparks: in the menu round 850 ms at the start, 520 ms near the end. */
export function spawnDelay(lit: number, rules: SparkRules = MEDIUM_RULES): number {
  return eased(lit, rules.delay, rules.goal);
}

export function freeCells(round: SparkRound): number[] {
  const busy = new Set(round.sparks.map((spark) => spark.cell));
  return Array.from({ length: SPARK_CELLS }, (_, cell) => cell).filter((cell) => !busy.has(cell));
}

/** Puts a new spark on a free cell. A busy cell or a finished round changes nothing. */
export function spawnSpark(round: SparkRound, cell: number, kind: SparkKind, now: number): SparkRound {
  if (roundStatus(round) !== "playing" || !freeCells(round).includes(cell)) return round;
  const life = sparkLife(round.lit, round.rules);
  return {
    ...round,
    nextId: round.nextId + 1,
    sparks: [...round.sparks, { id: round.nextId, cell, kind, dies: now + life, life }],
  };
}

/** A warm spark lights one more bulb; touching a cold one costs a life. */
export function tapSpark(round: SparkRound, id: number): SparkRound {
  const spark = round.sparks.find((item) => item.id === id);
  if (!spark || roundStatus(round) !== "playing") return round;
  const sparks = round.sparks.filter((item) => item.id !== id);
  return spark.kind === "warm"
    ? { ...round, sparks, lit: round.lit + 1 }
    : { ...round, sparks, lives: round.lives - 1 };
}

/** Removes sparks whose time is up. A warm spark that got away costs a life; a cold one does not. */
export function expireSparks(round: SparkRound, now: number): SparkRound {
  if (roundStatus(round) !== "playing") return round;
  const gone = round.sparks.filter((spark) => spark.dies <= now);
  if (gone.length === 0) return round;
  const missed = gone.filter((spark) => spark.kind === "warm").length;
  return {
    ...round,
    sparks: round.sparks.filter((spark) => spark.dies > now),
    lives: Math.max(0, round.lives - missed),
  };
}

/** Three stars for a clean round, one for winning on the last life. */
export function roundStars(round: SparkRound): number {
  return roundStatus(round) === "won" ? Math.max(1, round.lives) : 0;
}

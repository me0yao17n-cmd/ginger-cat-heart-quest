// Rules of the mini-game «Старый замок». Pure functions: the screen only moves the slider
// and reports where it was when the key was turned.

export const LOCK_CLICKS = 3;
export const LOCK_TRIES = 3;

/** One tumbler: how fast the slider crosses the bar and where the light zone is, in percent. */
export interface Tumbler {
  /** Time (ms) for the slider to go from one end of the bar to the other. */
  sweep: number;
  from: number;
  to: number;
}

/** Each next tumbler is faster and its light zone is narrower. */
export const TUMBLERS: readonly Tumbler[] = [
  { sweep: 1500, from: 20, to: 46 },
  { sweep: 1150, from: 58, to: 78 },
  { sweep: 850, from: 36, to: 51 },
];

export type LockStatus = "turning" | "open" | "jammed";

export interface LockRound {
  clicks: number;
  misses: number;
}

export function newLock(): LockRound {
  return { clicks: 0, misses: 0 };
}

export function lockStatus(round: LockRound): LockStatus {
  if (round.clicks >= LOCK_CLICKS) return "open";
  if (round.misses >= LOCK_TRIES) return "jammed";
  return "turning";
}

/** The tumbler being worked on, or undefined once the lock is open. */
export function tumblerOf(round: LockRound): Tumbler | undefined {
  return TUMBLERS[round.clicks];
}

/** Where the slider is (0–100) after `elapsed` ms: it runs to the end of the bar and back. */
export function sliderAt(elapsed: number, tumbler: Tumbler): number {
  const phase = (Math.max(0, elapsed) % (tumbler.sweep * 2)) / tumbler.sweep;
  return (phase <= 1 ? phase : 2 - phase) * 100;
}

/** Turning the key inside the light zone is a click; outside it the lock sticks and a try is lost. */
export function turnKey(round: LockRound, position: number): LockRound {
  const tumbler = tumblerOf(round);
  if (!tumbler || lockStatus(round) !== "turning") return round;
  return position >= tumbler.from && position <= tumbler.to
    ? { ...round, clicks: round.clicks + 1 }
    : { ...round, misses: round.misses + 1 };
}

// Rules of the mini-game «Квадратный чердак»: the blocky couple catches falling keys and
// dodges dust. Pure functions; positions are percent of the board.

export const CATCH_GOAL = 10;
export const CATCH_LIVES = 3;
/** Half of the width the couple can catch with. */
export const REACH = 14;
/** The height at which a falling thing meets the couple. */
export const CATCH_LINE = 74;
const EDGE = 15;

export interface Falling {
  id: number;
  x: number;
  y: number;
  kind: "key" | "dust";
}

export interface CatchRound {
  x: number;
  items: Falling[];
  caught: number;
  lives: number;
  nextId: number;
}

export function newCatch(): CatchRound {
  return { x: 50, items: [], caught: 0, lives: CATCH_LIVES, nextId: 0 };
}

export function catchStatus(round: CatchRound): "playing" | "won" | "lost" {
  if (round.caught >= CATCH_GOAL) return "won";
  return round.lives <= 0 ? "lost" : "playing";
}

export function moveTo(round: CatchRound, x: number): CatchRound {
  return { ...round, x: Math.max(EDGE, Math.min(100 - EDGE, x)) };
}

export function drop(round: CatchRound, x: number, kind: Falling["kind"]): CatchRound {
  return { ...round, items: [...round.items, { id: round.nextId, x, y: 0, kind }], nextId: round.nextId + 1 };
}

/** Lets everything fall by `dy`; what crosses the catch line within reach is picked up. */
export function fall(round: CatchRound, dy: number): CatchRound {
  if (catchStatus(round) !== "playing") return round;
  let { caught, lives } = round;
  const items: Falling[] = [];
  for (const item of round.items) {
    const y = item.y + dy;
    if (item.y < CATCH_LINE && y >= CATCH_LINE && Math.abs(item.x - round.x) <= REACH) {
      if (item.kind === "key") caught += 1;
      else lives -= 1;
    } else if (y < 100) {
      items.push({ ...item, y });
    }
  }
  return { ...round, items, caught, lives };
}

import { gameById } from "./catalog";
import type { Match } from "./games";

export const gameplaySpeeds = ["slow", "normal", "fast"] as const;
export type GameplaySpeed = (typeof gameplaySpeeds)[number];

// Minimum time on screen for each move. Completed tricks need a longer look.
const delays = {
  slow: { move: 1800, card: 2500, trick: 4000 },
  normal: { move: 1000, card: 1400, trick: 2400 },
  fast: { move: 400, card: 550, trick: 1100 },
};

export function turnDelay(state: Match, speed: GameplaySpeed) {
  const pace = delays[speed];

  // Mancala sows stones one at a time for up to 650 ms.
  if (state.id === "mancala") return Math.max(700, pace.move);

  if ("phase" in state && state.phase === "collect") return pace.trick;
  return gameById(state.id).category === "Cards" ? pace.card : pace.move;
}

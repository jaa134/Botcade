import type { Match } from "../../lib/games";
import { botStep } from "../../lib/games/bots";
import { turnDelay, type GameplaySpeed } from "../../lib/gameplay";
import { workerMove, withTimeout } from "./worker";

// Only limit lookahead when the UI thread has to calculate the move.
const fallbackDepth = 2;

async function calculate(state: Match, skill: number, signal: AbortSignal) {
  try {
    return await workerMove(state, skill, signal);
  } catch {
    // Closing a game or undoing a move must never start a fallback search.
    signal.throwIfAborted();
    const next = await withTimeout(botStep(state, skill, fallbackDepth), signal);
    if (next === state || next.id !== state.id) throw new Error("The bot could not advance the game");
    return next;
  }
}

export function scheduleBotTurn(
  state: Match,
  skill: number,
  speed: GameplaySpeed,
  commit: (state: Match) => void,
  fail: () => void,
) {
  const controller = new AbortController();
  const { signal } = controller;
  const due = performance.now() + turnDelay(state, speed);
  let timer: ReturnType<typeof setTimeout> | undefined;

  // Count calculation time toward the selected pace, including during recovery.
  void calculate(state, skill, signal).then(
    (reply) => {
      if (signal.aborted) return;
      timer = setTimeout(() => commit(reply), Math.max(0, due - performance.now()));
    },
    () => {
      if (!signal.aborted) fail();
    },
  );

  return () => {
    controller.abort();
    clearTimeout(timer);
  };
}

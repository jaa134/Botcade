import { movesFor, type Checkers } from "./rules";

export { startCheckers as start } from "./rules";

export function canResume(s: Checkers) {
  return movesFor(s).length > 0;
}

export function prompt(s: Checkers) {
  if (s.result || s.turn === 2) return null;
  if (s.forced !== null) return "Continue with the same piece until there are no jumps left.";

  return movesFor(s).some((m) => m.capture !== null)
    ? "You must jump over a black piece."
    : "Select a coral piece to move.";
}

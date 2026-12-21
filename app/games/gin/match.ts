import type { Gin } from "./rules";
import { tableLabels } from "../../../lib/tableInfo";

export { startGin as start } from "./rules";

export function prompt(s: Gin, skill: number): [string, string] {
  const { end, thinking } = tableLabels(s, skill);
  const score = s.scores[1] + " – " + s.scores[2];

  if (s.result) return [end, "Final score · " + score];
  if (s.phase === "round") return ["Hand complete", "Score · " + score];
  if (s.turn === 2) return [thinking, s.phase === "discard" ? "Choosing a discard…" : "Choosing a draw…"];
  if (s.phase === "offer") return ["Opening card", "Take the discard or pass."];
  if (s.phase === "forced") return ["Both passed", "Draw from the stock."];
  if (s.phase === "discard") return ["Discard one", "Knock with 10 deadwood or less."];
  return ["Draw one", "Choose stock or the top discard."];
}

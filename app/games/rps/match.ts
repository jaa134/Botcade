import { type Rps, signs } from "./rules";
import { tableLabels } from "../../../lib/tableInfo";

export { startRps as start } from "./rules";

export function prompt(s: Rps, skill: number): [string, string] {
  const { name, end } = tableLabels(s, skill);
  if (s.result) return [end, "Final score · " + s.score.join(" – ")];
  if (s.turn === 2) return ["Ready…", "Rock, paper, scissors!"];

  const last = s.rounds.at(-1);
  if (!last) return ["Pick a sign", "Win three rounds to take the match."];

  return [
    last.result === "draw" ? "Tie!" : last.result === 1 ? "You scored!" : name + " scored",
    signs[last.human] + " vs " + signs[last.bot],
  ];
}

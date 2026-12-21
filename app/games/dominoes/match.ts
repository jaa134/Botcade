import { type Dominoes, dominoMoves } from "./rules";
import { tableLabels } from "../../../lib/tableInfo";

export { startDominoes as start } from "./rules";

export function prompt(s: Dominoes, skill: number): [string, string] {
  const { name, end, thinking } = tableLabels(s, skill);
  if (s.result) return [end, s.passes === 2 ? "Blocked · lowest pip count wins" : "The last tile has been played."];

  if (s.turn === 2)
    return [
      thinking,
      s.passes ? "You passed. No matching tile." : s.drawn ? name + " drew " + s.drawn + "." : "Choosing a tile.",
    ];

  if (!dominoMoves(s).length) return ["No match", s.stock.length ? "Draw until you find a match." : "Pass your turn."];

  return [
    "Your turn",
    !s.line.length
      ? "Start with any tile."
      : s.drawn
        ? "Drew " + s.drawn + " · choose a tile."
        : s.passes
          ? name + " passed."
          : "Match " + s.line[0]![0] + " on the left or " + s.line.at(-1)![1] + " on the right.",
  ];
}

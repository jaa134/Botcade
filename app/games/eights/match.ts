import { face, rank, suits } from "../../../lib/games/cards";
import { type Eights, eightsMoves } from "./rules";
import { tableLabels } from "../../../lib/tableInfo";

export { startEights as start } from "./rules";

export function prompt(s: Eights, skill: number): [string, string] {
  const { name, end, thinking } = tableLabels(s, skill);
  if (s.result) return [end, s.passes === 2 ? "Both hands blocked. Lowest value wins." : "Hand cleared!"];
  if (s.turn === 2)
    return [thinking, s.last === "pass" ? (s.passes ? "You passed." : "You drew and passed.") : "Choosing a card."];
  if (!eightsMoves(s).length)
    return ["No match", s.stock.length || s.discard.length > 1 ? "Draw one card." : "Pass your turn."];

  const top = s.discard.at(-1)!;

  return [
    "Your turn",
    s.last === "pass"
      ? name + " passed."
      : s.last === "draw"
        ? "Play your new card."
        : rank(top) === 8
          ? "Play " + suits[s.active]!.toLowerCase() + " or an eight."
          : "Match " + suits[s.active]!.toLowerCase() + " or " + face(top) + ". Eights are wild.",
  ];
}

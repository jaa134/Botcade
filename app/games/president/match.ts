import { seatName } from "../../../lib/games/seats";
import { face } from "../../../lib/games/cards";
import { type President, presidentMoves } from "./rules";

export { startPresident as start } from "./rules";

export function prompt(s: President, skill: number): [string, string] {
  const person = seatName(s.seat, skill);

  if (s.result) {
    const high = Math.max(...s.scores);
    const names = s.scores.flatMap((score, i) => (score === high ? [seatName(i, skill)] : []));
    return [names.length > 1 ? "Tied for first" : names[0] + " won!", names.join(" & ") + " · " + high + " points"];
  }

  if (s.phase === "round") return ["Hand complete", "Review scores and deal again."];

  if (s.turn === 2) return [person + " is thinking…", "Choosing a play…"];
  if (!s.last && s.deal === 1) return ["Your lead", "Include the three of clubs."];
  if (!presidentMoves(s).length) return ["Your turn", "Pass. You can’t beat this play."];

  return s.pile.length
    ? [
        "Your turn",
        "Play " +
          ["", "a card", "a pair", "three of a kind", "four of a kind"][s.pile.length] +
          " above " +
          face(s.pile[0]!) +
          " or pass.",
      ]
    : ["Your lead", "Play one or more of a rank."];
}

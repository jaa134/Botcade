import { total, combos, type Dice } from "./rules";
import { bots } from "../../../lib/games/types";

export { startDice as start } from "./rules";

export function prompt(s: Dice, skill: number) {
  const name = bots[skill]!.name;
  if (s.result) return "You " + total(s.scores[1]) + " · " + name + " " + total(s.scores[2]);
  if (s.turn === 2 && s.rolls) return name + " rolled " + s.rolls + " of 3.";
  if (s.turn === 1 && s.rolls)
    return "Round " + (s.scores[1].filter((n) => n !== null).length + 1) + " of " + combos.length;

  if (s.last)
    return (
      (s.last.player === 1 ? "You" : name) +
      " scored " +
      s.last.pts +
      " for " +
      combos[s.last.combo]!.toLowerCase() +
      "."
    );
  return s.turn === 1 ? "Roll to start the round." : null;
}

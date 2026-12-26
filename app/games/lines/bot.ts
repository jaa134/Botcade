import { pick } from "../../../lib/games/types";
import { search } from "../../../lib/games/search";
import { choices, evaluate, playLine, type Lines } from "./rules";

function chooseLine(s: Lines, skill: number, maxDepth?: number) {
  const moves = choices(s);
  if (Math.random() < [0.8, 0.45, 0.18, 0.08, 0, 0][skill]!) return pick(moves);

  return search(
    s,
    skill,
    {
      moves: choices,
      play: playLine,
      depth: () => (s.id === "tic" ? [1, 2, 3, 4, 6, 9] : [1, 2, 3, 4, 5, 7])[skill]!,
      evaluate(state, player) {
        const attack = skill === 3 ? 1.8 : skill === 1 ? 0.65 : 1;
        return state.turn === player ? evaluate(state, attack) : -evaluate(state, 1 / attack);
      },
    },
    maxDepth,
  );
}

export function lineTurn(s: Lines, skill: number, maxDepth?: number) {
  return playLine(s, chooseLine(s, skill, maxDepth));
}

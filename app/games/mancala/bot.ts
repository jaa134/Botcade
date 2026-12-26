import { mancalaMoves, playMancala, store, rows, type Mancala } from "./rules";
import { choose, type Strategy } from "../../../lib/games/search";
import { other, type Player } from "../../../lib/games/types";

const mancala: Strategy<Mancala> = {
  moves: mancalaMoves,
  play: playMancala,
  depth: (_, skill) => [1, 1, 3, 4, 6, 7][skill]!,
  evaluate(s, player, skill) {
    const value = (side: Player) => {
      let n = s.pits[store[side]]! * 10;

      for (const i of rows[side]) {
        n += s.pits[i]! * 0.6;
        if (s.pits[i]! % 13 === store[side] - i) n += s.turn === side ? 6 : 2;
      }

      if (s.turn === side) n += skill === 3 ? 8 : 4;

      return n;
    };

    return value(player) - value(other(player));
  },
};

export function mancalaTurn(s: Mancala, skill: number, maxDepth?: number) {
  return choose(s, skill, mancala, maxDepth);
}

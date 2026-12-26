import { Minimax, Node } from "minimaxer";
import { pick, type Player, type Result } from "./types";

type Position = { turn: Player; result: Result };

export type Strategy<S extends Position> = {
  moves: (state: S) => number[];
  play: (state: S, move: number) => S;
  evaluate: (state: S, player: Player, skill: number) => number;
  depth: (state: S, skill: number) => number;
};

// The same player can move again after a capture, a bonus move or a forced pass.
// Pick the search direction from the actual turn instead of alternating by depth.
export function search<S extends Position>(s: S, skill: number, strategy: Strategy<S>, maxDepth = Infinity) {
  // minimaxer's const enums are erased in the published JavaScript.
  const ROOT = 0,
    INNER = 1,
    LEAF = 2,
    MAX = 1,
    MIN = -1,
    ALPHA_BETA = 1;

  const tree = new Minimax(new Node<S, number, number>(ROOT, s, -1, 0, MAX));

  tree.opts.depth = Math.min(maxDepth, strategy.depth(s, skill));
  tree.opts.pruning = ALPHA_BETA;
  tree.opts.genBased = true;
  tree.GetMoves = (node) => strategy.moves(node.gamestate);

  tree.CreateChildNode = (parent, move) => {
    const child = strategy.play(parent.gamestate, move);
    return new Node(child.result ? LEAF : INNER, child, move, parent.data + 1, child.turn === s.turn ? MAX : MIN);
  };

  tree.EvaluateNode = ({ gamestate: state, data: ply }) => {
    if (state.result === "draw") return 0;
    if (state.result) return (state.result === s.turn ? 1 : -1) * (100000 - ply);
    return strategy.evaluate(state, s.turn, skill);
  };

  return tree.evaluate().move;
}

export function choose<S extends Position>(s: S, skill: number, strategy: Strategy<S>, maxDepth?: number): S {
  const legal = strategy.moves(s);
  const random = Math.random() < [0.88, 0.4, 0.14, 0.07, 0, 0][skill]!;
  const move = random || legal.length === 1 ? pick(legal) : search(s, skill, strategy, maxDepth);

  return strategy.play(s, move);
}

import { ginBot } from "./gin";
import { blackjackBot } from "./blackjack";
import { presidentBot } from "./president";
import { trickBot } from "./tricks";
import { fleetBot } from "./fleet";
import { predict, resolveThrow } from "./rps";
import { eightsBot } from "./eights";
import { dominoBot } from "./dominoes";
import { ai } from "js-chess-engine";
import { Chess } from "chess.js";
import { EnglishDraughts, EnglishDraughtsComputerFactory } from "rapid-draughts/english";
import { search } from "./search";
import { strategyTurn } from "./strategies";
import { pick } from "./types";
import { choices, evaluate, playLine, type Lines } from "./lines";
import { movesFor, playCheckers, type Checkers } from "./checkers";
import { playChess, type ChessState } from "./chess";
import { diceBotStep } from "./dice";
import type { Match } from "./index";

function chooseLine(s: Lines, skill: number) {
  const moves = choices(s);
  if (Math.random() < [0.8, 0.45, 0.18, 0.08, 0, 0][skill]!) return pick(moves);
  return search(s, skill, {
    moves: choices,
    play: playLine,
    depth: () => (s.id === "tic" ? [1, 2, 3, 4, 6, 9] : [1, 2, 3, 4, 5, 7])[skill]!,
    evaluate(state, player) {
      const attack = skill === 3 ? 1.8 : skill === 1 ? 0.65 : 1;
      return state.turn === player ? evaluate(state, attack) : -evaluate(state, 1 / attack);
    },
  });
}
function chessTurn(s: ChessState, skill: number) {
  const legal = new Chess(s.fen).moves({ verbose: true });
  if (Math.random() < [0.85, 0.38, 0.14, 0.07, 0, 0][skill]!) return playChess(s, pick(legal).san);
  const result = ai(s.fen, {
    level: Math.max(1, skill),
    ttSizeMB: 4,
    randomness: [100, 80, 45, 30, 12, 0][skill],
    depth: {
      base: [1, 1, 2, 2, 3, 4][skill],
      extended: 0,
      check: skill >= 3,
      quiescence: skill >= 4 ? 3 : 1,
    },
  });
  const [from, to] = Object.entries(result.move)[0]!;
  const move = legal.find(
    (m) =>
      m.from === from.toLowerCase() && m.to === to.toLowerCase().slice(0, 2) && (!m.promotion || m.promotion === "q"),
  );
  return playChess(s, (move ?? pick(legal)).san);
}

// rapid-draughts packs the 32 playable cells in diagonal bit order.
const bits = [
  11, 5, 31, 25, 10, 4, 30, 24, 3, 29, 23, 17, 2, 28, 22, 16, 27, 21, 15, 9, 26, 20, 14, 8, 19, 13, 7, 1, 18, 12, 6, 0,
];
async function checkerTurn(s: Checkers, skill: number) {
  const board = { light: 0, dark: 0, king: 0 };
  s.cells.forEach((piece, i) => {
    if (!piece) return;
    const mask = 1 << bits[Math.floor(i / 2)]!;
    board[piece > 0 ? "light" : "dark"] |= mask;
    if (Math.abs(piece) === 2) board.king |= mask;
  });
  const engine = EnglishDraughts.setup({ board });
  const computer =
    Math.random() < [0.9, 0.45, 0.16, 0.08, 0, 0][skill]!
      ? EnglishDraughtsComputerFactory.random()
      : EnglishDraughtsComputerFactory.alphaBeta({ maxDepth: [1, 2, 3, 4, 6, 8][skill] });
  const plan = await computer(engine);
  // The library returns one move for a whole jump sequence.
  let next = s;
  do {
    const legal = movesFor(next);
    const step = legal.find(
      (m) =>
        (next.forced !== null || Math.floor(m.from / 2) === plan?.origin) &&
        (m.capture === null
          ? Math.floor(m.to / 2) === plan?.destination
          : plan?.captures.includes(Math.floor(m.capture / 2))),
    );
    next = playCheckers(next, step ?? pick(legal));
  } while (next.forced !== null);
  return next;
}
export async function botStep(s: Match, skill: number): Promise<Match> {
  if (s.result || s.turn !== 2) return s;
  switch (s.id) {
    case "gin":
      return ginBot(s, skill);
    case "blackjack":
      return blackjackBot(s, skill);
    case "president":
      return presidentBot(s, skill);
    case "ohhell":
    case "hearts":
    case "euchre":
      return trickBot(s, skill);
    case "fleet":
      return fleetBot(s, skill);
    case "rps":
      return resolveThrow(s, predict(s.rounds, skill));
    case "eights":
      return eightsBot(s, skill);
    case "dominoes":
      return dominoBot(s, skill);
    case "reversi":
    case "mancala":
    case "boxes":
      return strategyTurn(s, skill);
    case "checkers":
      return checkerTurn(s, skill);
    case "chess":
      return chessTurn(s, skill);
    case "dice":
      return diceBotStep(s, skill);
    default:
      return playLine(s, chooseLine(s, skill));
  }
}

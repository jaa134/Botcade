import { startGin } from "./gin";
import { startBlackjack } from "./blackjack";
import { startPresident } from "./president";
import { startPatience } from "./patience";
import { startMinesweeper } from "./minesweeper";
import { startTricks } from "./tricks";
import { startFleet } from "./fleet";
import { startRps } from "./rps";
import { startEights } from "./eights";
import { startDominoes } from "./dominoes";
import { startBoxes } from "./boxes";
import { startReversi } from "./reversi";
import { startMancala } from "./mancala";
import { startCheckers } from "./checkers";
import { startChess } from "./chess";
import { startDice } from "./dice";
import { startLines } from "./lines";
import type { GameId } from "./types";

export function start(id: GameId) {
  switch (id) {
    case "gin":
      return startGin();
    case "blackjack":
      return startBlackjack();
    case "president":
      return startPresident();
    case "minesweeper":
      return startMinesweeper();
    case "freecell":
    case "solitaire":
      return startPatience(id);
    case "ohhell":
    case "hearts":
    case "euchre":
      return startTricks(id);
    case "fleet":
      return startFleet();
    case "rps":
      return startRps();
    case "eights":
      return startEights();
    case "dominoes":
      return startDominoes();
    case "boxes":
      return startBoxes();
    case "reversi":
      return startReversi();
    case "mancala":
      return startMancala();
    case "dice":
      return startDice();
    case "checkers":
      return startCheckers();
    case "chess":
      return startChess();
    default:
      return startLines(id);
  }
}
export type Match = ReturnType<typeof start>;

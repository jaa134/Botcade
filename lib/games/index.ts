import type { GameId, Player, Result } from "./types";

type Position = { id: GameId; turn: Player; result: Result };
type Input = "hints" | "name" | "skill" | "pauseAfterTrick" | "reviewing" | "pending";
type Rules<S> = { start: () => S; canResume?: (state: S) => boolean };

// Each registration infers its state from the rules. A bot for another game
// fails type checking here. Only the lookup by a runtime ID needs narrowing.
function game<S extends Position>(
  view: string,
  inputs: Input[],
  load: () => Promise<Rules<S>>,
  bot?: (s: NoInfer<S>, skill: number) => Promise<NoInfer<S>>,
) {
  return {
    view,
    inputs,
    load: async () => {
      const rules = await load();
      return { start: rules.start, canResume: (s: Position) => rules.canResume?.(s as S) ?? true };
    },
    bot: bot ? (s: Position, skill: number) => bot(s as S, skill) : null,
  };
}

export const registry = {
  checkers: game(
    "checkers/CheckersBoard",
    ["hints"],
    async () => {
      const m = await import("../../app/games/checkers/rules");
      return { start: m.startCheckers };
    },
    async (s, skill) => (await import("../../app/games/checkers/bot")).checkerTurn(s, skill),
  ),
  four: game(
    "lines/LineBoard",
    ["name"],
    async () => {
      const m = await import("../../app/games/lines/rules");
      return { start: () => m.startLines("four") };
    },
    async (s, skill) => (await import("../../app/games/lines/bot")).lineTurn(s, skill),
  ),
  tic: game(
    "lines/LineBoard",
    ["name"],
    async () => {
      const m = await import("../../app/games/lines/rules");
      return { start: () => m.startLines("tic") };
    },
    async (s, skill) => (await import("../../app/games/lines/bot")).lineTurn(s, skill),
  ),
  chess: game(
    "chess/ChessBoard",
    ["hints"],
    async () => {
      const m = await import("../../app/games/chess/rules");
      return { start: m.startChess, canResume: m.canResume };
    },
    async (s, skill) => (await import("../../app/games/chess/bot")).chessTurn(s, skill),
  ),
  dice: game(
    "dice/DiceTable",
    ["name"],
    async () => {
      const m = await import("../../app/games/dice/rules");
      return { start: m.startDice };
    },
    async (s, skill) => (await import("../../app/games/dice/rules")).diceBotStep(s, skill),
  ),
  reversi: game(
    "reversi/ReversiBoard",
    ["hints"],
    async () => {
      const m = await import("../../app/games/reversi/rules");
      return { start: m.startReversi };
    },
    async (s, skill) => (await import("../../app/games/reversi/bot")).reversiTurn(s, skill),
  ),
  mancala: game(
    "mancala/MancalaBoard",
    ["name", "hints"],
    async () => {
      const m = await import("../../app/games/mancala/rules");
      return { start: m.startMancala };
    },
    async (s, skill) => (await import("../../app/games/mancala/bot")).mancalaTurn(s, skill),
  ),
  boxes: game(
    "boxes/BoxesBoard",
    ["hints"],
    async () => {
      const m = await import("../../app/games/boxes/rules");
      return { start: m.startBoxes };
    },
    async (s, skill) => (await import("../../app/games/boxes/bot")).boxesTurn(s, skill),
  ),
  fleet: game(
    "fleet/FleetBoard",
    ["name"],
    async () => {
      const m = await import("../../app/games/fleet/rules");
      return { start: m.startFleet };
    },
    async (s, skill) => (await import("../../app/games/fleet/rules")).fleetBot(s, skill),
  ),
  hearts: game(
    "tricks/TrickTable",
    ["skill", "hints", "reviewing", "pauseAfterTrick"],
    async () => {
      const m = await import("../../app/games/tricks/rules");
      return { start: () => m.startTricks("hearts") };
    },
    async (s, skill) => (await import("../../app/games/tricks/rules")).trickBot(s, skill),
  ),
  dominoes: game(
    "dominoes/DominoTable",
    ["name", "hints"],
    async () => {
      const m = await import("../../app/games/dominoes/rules");
      return { start: m.startDominoes };
    },
    async (s, skill) => (await import("../../app/games/dominoes/rules")).dominoBot(s, skill),
  ),
  eights: game(
    "eights/EightsTable",
    ["name", "hints", "pending"],
    async () => {
      const m = await import("../../app/games/eights/rules");
      return { start: m.startEights };
    },
    async (s, skill) => (await import("../../app/games/eights/rules")).eightsBot(s, skill),
  ),
  rps: game(
    "rps/SignTable",
    ["name"],
    async () => {
      const m = await import("../../app/games/rps/rules");
      return { start: m.startRps };
    },
    async (s, skill) => (await import("../../app/games/rps/rules")).signTurn(s, skill),
  ),
  euchre: game(
    "tricks/TrickTable",
    ["skill", "hints", "reviewing", "pauseAfterTrick"],
    async () => {
      const m = await import("../../app/games/tricks/rules");
      return { start: () => m.startTricks("euchre") };
    },
    async (s, skill) => (await import("../../app/games/tricks/rules")).trickBot(s, skill),
  ),
  gin: game(
    "gin/GinTable",
    ["name"],
    async () => {
      const m = await import("../../app/games/gin/rules");
      return { start: m.startGin };
    },
    async (s, skill) => (await import("../../app/games/gin/rules")).ginBot(s, skill),
  ),
  blackjack: game(
    "blackjack/BlackjackTable",
    ["name"],
    async () => {
      const m = await import("../../app/games/blackjack/rules");
      return { start: m.startBlackjack };
    },
    async (s, skill) => (await import("../../app/games/blackjack/rules")).blackjackBot(s, skill),
  ),
  ohhell: game(
    "tricks/TrickTable",
    ["skill", "hints", "reviewing", "pauseAfterTrick"],
    async () => {
      const m = await import("../../app/games/tricks/rules");
      return { start: () => m.startTricks("ohhell") };
    },
    async (s, skill) => (await import("../../app/games/tricks/rules")).trickBot(s, skill),
  ),
  president: game(
    "president/PresidentTable",
    ["skill", "hints"],
    async () => {
      const m = await import("../../app/games/president/rules");
      return { start: m.startPresident };
    },
    async (s, skill) => (await import("../../app/games/president/rules")).presidentBot(s, skill),
  ),
  minesweeper: game("minesweeper/MinesweeperBoard", [], async () => {
    const m = await import("../../app/games/minesweeper/rules");
    return { start: m.startMinesweeper };
  }),
  freecell: game("patience/PatienceTable", ["hints"], async () => {
    const m = await import("../../app/games/patience/rules");
    return { start: () => m.startPatience("freecell") };
  }),
  solitaire: game("patience/PatienceTable", ["hints"], async () => {
    const m = await import("../../app/games/patience/rules");
    return { start: () => m.startPatience("solitaire") };
  }),
} satisfies Record<GameId, unknown>;

export type GameRules = Awaited<ReturnType<(typeof registry)[GameId]["load"]>>;
export type Match = ReturnType<GameRules["start"]>;

export async function start(id: GameId) {
  return (await registry[id].load()).start();
}

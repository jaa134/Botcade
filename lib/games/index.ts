import type { GameId, Player, Result } from "./types";

type Position = { id: GameId; turn: Player; result: Result };
type Input = "hints" | "name" | "skill" | "pauseAfterTrick" | "reviewing" | "pending";

// Boards may supply a move hint. Card tables supply both the headline and hint.
export type Prompt = string | [status: string, message: string] | null;
type Rules<S> = { prompt?: (state: S, skill: number) => Prompt; start: () => S; canResume?: (state: S) => boolean };

// Each registration infers its state from the rules. A bot for another game
// fails type checking here. Only the lookup by a runtime ID needs narrowing.
function game<S extends Position>(
  view: string,
  inputs: Input[],
  load: () => Promise<Rules<S>>,
  bot?: (s: NoInfer<S>, skill: number, maxDepth?: number) => Promise<NoInfer<S>>,
) {
  return {
    view,
    inputs,
    load: async () => {
      const rules = await load();

      return {
        prompt: (s: Position, skill: number) => rules.prompt?.(s as S, skill) ?? null,
        start: rules.start,
        canResume: (s: Position) => rules.canResume?.(s as S) ?? true,
      };
    },
    bot: bot ? (s: Position, skill: number, maxDepth?: number) => bot(s as S, skill, maxDepth) : null,
  };
}

function linesGame(id: "tic" | "four") {
  return game(
    "lines/LineBoard",
    ["name"],
    async () => {
      const m = await import("../../app/games/lines/rules");
      return { start: () => m.startLines(id) };
    },
    async (s, skill, maxDepth) => (await import("../../app/games/lines/bot")).lineTurn(s, skill, maxDepth),
  );
}

function tricksGame(id: "euchre" | "hearts" | "ohhell") {
  return game(
    "tricks/TrickTable",
    ["skill", "hints", "reviewing", "pauseAfterTrick"],
    async () => {
      const m = await import("../../app/games/tricks/match");
      return { prompt: m.trickPrompt, start: () => m.startTricks(id) };
    },
    async (s, skill) => (await import("../../app/games/tricks/rules")).trickBot(s, skill),
  );
}

function patienceGame(id: "freecell" | "solitaire") {
  return game("patience/PatienceTable", ["hints"], async () => {
    const m = await import("../../app/games/patience/rules");
    return { start: () => m.startPatience(id) };
  });
}

export const registry = {
  checkers: game(
    "checkers/CheckersBoard",
    ["hints"],
    () => import("../../app/games/checkers/match"),
    async (s, skill, maxDepth) => (await import("../../app/games/checkers/bot")).checkerTurn(s, skill, maxDepth),
  ),

  four: linesGame("four"),
  tic: linesGame("tic"),

  chess: game(
    "chess/ChessBoard",
    ["hints"],
    async () => {
      const m = await import("../../app/games/chess/rules");
      return { start: m.startChess, canResume: m.canResume };
    },
    async (s, skill, maxDepth) => (await import("../../app/games/chess/bot")).chessTurn(s, skill, maxDepth),
  ),

  dice: game(
    "dice/DiceTable",
    ["name"],
    () => import("../../app/games/dice/match"),
    async (s, skill) => (await import("../../app/games/dice/rules")).diceBotStep(s, skill),
  ),

  reversi: game(
    "reversi/ReversiBoard",
    ["hints"],
    async () => {
      const m = await import("../../app/games/reversi/rules");
      return { start: m.startReversi };
    },
    async (s, skill, maxDepth) => (await import("../../app/games/reversi/bot")).reversiTurn(s, skill, maxDepth),
  ),

  mancala: game(
    "mancala/MancalaBoard",
    ["name", "hints"],
    async () => {
      const m = await import("../../app/games/mancala/rules");
      return { start: m.startMancala };
    },
    async (s, skill, maxDepth) => (await import("../../app/games/mancala/bot")).mancalaTurn(s, skill, maxDepth),
  ),

  boxes: game(
    "boxes/BoxesBoard",
    ["hints"],
    async () => {
      const m = await import("../../app/games/boxes/rules");
      return { start: m.startBoxes };
    },
    async (s, skill, maxDepth) => (await import("../../app/games/boxes/bot")).boxesTurn(s, skill, maxDepth),
  ),

  fleet: game(
    "fleet/FleetBoard",
    ["name"],
    () => import("../../app/games/fleet/match"),
    async (s, skill) => (await import("../../app/games/fleet/rules")).fleetBot(s, skill),
  ),

  hearts: tricksGame("hearts"),

  dominoes: game(
    "dominoes/DominoTable",
    ["name", "hints"],
    () => import("../../app/games/dominoes/match"),
    async (s, skill) => (await import("../../app/games/dominoes/rules")).dominoBot(s, skill),
  ),

  eights: game(
    "eights/EightsTable",
    ["name", "hints", "pending"],
    () => import("../../app/games/eights/match"),
    async (s, skill) => (await import("../../app/games/eights/rules")).eightsBot(s, skill),
  ),

  rps: game(
    "rps/SignTable",
    ["name"],
    () => import("../../app/games/rps/match"),
    async (s, skill) => (await import("../../app/games/rps/rules")).signTurn(s, skill),
  ),

  euchre: tricksGame("euchre"),

  gin: game(
    "gin/GinTable",
    ["name"],
    () => import("../../app/games/gin/match"),
    async (s, skill) => (await import("../../app/games/gin/rules")).ginBot(s, skill),
  ),

  blackjack: game(
    "blackjack/BlackjackTable",
    ["name"],
    () => import("../../app/games/blackjack/match"),
    async (s, skill) => (await import("../../app/games/blackjack/rules")).blackjackBot(s, skill),
  ),

  ohhell: tricksGame("ohhell"),

  president: game(
    "president/PresidentTable",
    ["skill", "hints"],
    () => import("../../app/games/president/match"),
    async (s, skill) => (await import("../../app/games/president/rules")).presidentBot(s, skill),
  ),

  minesweeper: game("minesweeper/MinesweeperBoard", [], async () => {
    const m = await import("../../app/games/minesweeper/rules");
    return { start: m.startMinesweeper };
  }),

  freecell: patienceGame("freecell"),
  solitaire: patienceGame("solitaire"),
} satisfies Record<GameId, unknown>;

export type GameRules = Awaited<ReturnType<(typeof registry)[GameId]["load"]>>;
export type Match = ReturnType<GameRules["start"]>;

import type { Match } from "./games";
import { bots } from "./games/types";
import { combos, total } from "../app/games/dice/rules";
import { movesFor } from "../app/games/checkers/rules";
import { tableInfo } from "./tableInfo";

function scoreboard(s: Match) {
  if (s.id === "checkers")
    return { values: [s.cells.filter((n) => n > 0).length, s.cells.filter((n) => n < 0).length], unit: "piece" };
  if (s.id === "mancala") return { values: [s.pits[6]!, s.pits[13]!], unit: "stone" };
  if (s.id === "reversi" || s.id === "boxes") {
    const owned = s.id === "boxes" ? s.owners : s.cells;
    return {
      values: [owned.filter((n) => n === 1).length, owned.filter((n) => n === 2).length],
      unit: s.id === "boxes" ? "box" : "disc",
    };
  }
  return null;
}

function scoreLabel(value: number, unit: string) {
  const plural = unit === "box" ? "boxes" : unit + "s";
  return value + " " + (value === 1 ? unit : plural);
}

export function matchInfo(s: Match, skill: number) {
  if (s.id === "minesweeper" || s.id === "solitaire" || s.id === "freecell") {
    const field = s.id === "minesweeper";
    const status =
      s.result === 1
        ? "You won!"
        : s.result === 2
          ? "Mine hit"
          : field
            ? "Clear the field"
            : s.id === "freecell"
              ? "FreeCell"
              : "Klondike";
    const message = s.result
      ? s.result === 2
        ? "A mine was uncovered. Try a new field."
        : "Finished in " + s.moves + (s.moves === 1 ? " move." : " moves.")
      : field
        ? s.moves
          ? "Each number counts the mines touching that square."
          : "Start anywhere. Your first reveal is safe."
        : "Select a card, then a destination.";
    return { status, message, wide: !field, score: null };
  }
  const name = bots[skill]!.name;
  const counts = scoreboard(s);
  const score = counts && {
    ...counts,
    labels: counts.values.map((value) => scoreLabel(value, counts.unit)),
  };
  const table = tableInfo(s, skill);
  if (table) {
    const [status, message] = table;
    return { status, message, score, wide: true };
  }
  return {
    status: headline(s, name),
    message: instruction(s, name, counts),
    score,
    wide: s.id === "dice" || s.id === "mancala",
  };
}

function headline(s: Match, name: string) {
  if (s.result) return s.result === "draw" ? "It’s a draw" : s.result === 1 ? "You won!" : name + " won";
  if (s.turn === 2) return name + (s.id === "dice" ? " is rolling…" : " is thinking…");
  if (s.id === "boxes" && s.completed.length) return "Draw again";
  if (s.id === "mancala" && s.last?.player === 1) return "Bonus turn";
  if (s.id === "reversi" && s.passed === 2) return "Play again";
  if (s.id === "checkers" && s.forced !== null) return "Jump again";
  if (s.id === "chess" && s.check) return "You’re in check";
  return "Your turn";
}
function instruction(s: Match, name: string, score: ReturnType<typeof scoreboard>) {
  if (s.result) {
    if (s.id === "chess") return s.ending ?? (s.result === "draw" ? "Draw" : "Checkmate");
    if (s.id === "checkers") {
      if (s.result === "draw")
        return s.positions.length > 80
          ? "80 moves without a capture or crown."
          : "The same position occurred three times.";
      const loser = s.result === 1 ? name : "You";
      return score?.values[s.result === 1 ? 1 : 0] === 0
        ? loser + " lost all pieces."
        : loser + (s.result === 1 ? " has" : " have") + " no legal moves.";
    }
    if (s.id === "tic" || s.id === "four") {
      if (!s.line.length) return "The board filled without a winning line.";
      const distance = s.line[1]! - s.line[0]!;
      const direction = distance === 1 ? "across" : distance === (s.id === "tic" ? 3 : 7) ? "vertically" : "diagonally";
      return (s.id === "tic" ? "Three" : "Four") + " in a row " + direction + ".";
    }
    if (s.id === "dice") return "You " + total(s.scores[1]) + " · " + name + " " + total(s.scores[2]);
    if (score)
      return s.id === "mancala"
        ? "All remaining stones went to their owners."
        : s.id === "reversi"
          ? "Neither side can place another disc."
          : "All 16 boxes are claimed.";
  }
  if (s.id === "dice" && s.turn === 2 && s.rolls) return name + " rolled " + s.rolls + " of 3.";
  if (s.id === "dice" && s.turn === 1 && s.rolls)
    return "Round " + (s.scores[1].filter((n) => n !== null).length + 1) + " of " + combos.length;
  if (s.id === "dice" && s.last)
    return (
      (s.last.player === 1 ? "You" : name) +
      " scored " +
      s.last.pts +
      " for " +
      combos[s.last.combo]!.toLowerCase() +
      "."
    );
  if (s.id === "reversi") {
    if (s.passed) return s.passed === 1 ? "No moves left for you this turn." : name + " has no legal move.";
    if (s.last !== -1)
      return (
        (s.turn === 1 ? name : "You") + " flipped " + s.flipped.length + (s.flipped.length === 1 ? " disc." : " discs.")
      );
    return "Trap white discs between two black ones.";
  }
  if (s.id === "boxes") {
    if (s.completed.length)
      return (s.turn === 1 ? "You" : name) + " claimed " + (s.completed.length === 2 ? "two boxes!" : "a box!");
    if (s.turn === 1) return "Tap a gap. Close a box to play again.";
  }
  if (s.id === "mancala") {
    if (s.last?.captured) return (s.last.player === 1 ? "You" : name) + " captured " + s.last.captured + " stones.";
    if (s.last?.player === s.turn)
      return s.turn === 1 ? "You landed in your store. Pick again." : name + " earned another turn.";
    if (s.turn === 1) return "Pick a bottom pit to sow its stones to the right.";
  }
  if (s.turn === 2)
    return s.id === "chess" && s.check ? "You put " + name + " in check." : name + " is choosing a move.";
  if (s.id === "checkers" && s.forced !== null) return "Continue with the same piece until there are no jumps left.";
  if (s.id === "checkers")
    return movesFor(s).some((m) => m.capture !== null)
      ? "You must jump over a black piece."
      : "Select a coral piece to move.";
  if (s.id === "tic") return "Place an X. Connect three in any direction.";
  if (s.id === "four") return "Pick a column. Connect four coral discs.";
  if (s.id === "chess")
    return s.check ? "Move the king, block or capture the attacker." : "Select a white piece, then its destination.";
  return "Roll to start the round.";
}

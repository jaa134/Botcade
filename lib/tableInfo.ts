import { trickPrompt } from "./trickInfo";
import type { Match } from "./games";
import { seatName } from "../app/games/tricks/rules";
import { face, rank, suits } from "./games/cards";
import { eightsMoves } from "../app/games/eights/rules";
import { position } from "../app/games/fleet/rules";
import { dominoMoves } from "../app/games/dominoes/rules";
import { presidentMoves } from "../app/games/president/rules";
import { signs } from "../app/games/rps/rules";
import { bots } from "./games/types";

export function tableInfo(s: Match, skill: number): [string, string] | null {
  const name = bots[skill]!.name;
  const thinking = name + " is thinking…";
  const end = s.result === "draw" ? "It’s a draw" : s.result === 1 ? "You won!" : name + " won";
  if (s.id === "blackjack" || s.id === "gin") {
    const score = s.scores[1] + " – " + s.scores[2];
    if (s.result) return [end, "Final score · " + score];
    if (s.phase === "round") return ["Hand complete", "Score · " + score];
    if (s.id === "blackjack") {
      if (s.phase === "dealer") return ["Dealer’s turn", "Dealer stands on 17."];
      return s.turn === 2
        ? [thinking, "Facing the same dealer."]
        : [
            "Your turn",
            s.hands[1].length === 2
              ? "Beat the dealer without going over 21."
              : "Hit or stand. Doubling is only for your first two cards.",
          ];
    }
    if (s.turn === 2) return [thinking, s.phase === "discard" ? "Choosing a discard…" : "Choosing a draw…"];
    if (s.phase === "offer") return ["Opening card", "Take the discard or pass."];
    if (s.phase === "forced") return ["Both passed", "Draw from the stock."];
    if (s.phase === "discard") return ["Discard one", "Knock with 10 deadwood or less."];
    return ["Draw one", "Choose stock or the top discard."];
  }
  if (s.id === "hearts" || s.id === "ohhell" || s.id === "euchre") return trickPrompt(s, skill);
  if (s.id === "president") {
    const person = seatName(s.seat, skill);
    if (s.result) {
      const high = Math.max(...s.scores);
      const names = s.scores.flatMap((score, i) => (score === high ? [seatName(i, skill)] : []));
      return [names.length > 1 ? "Tied for first" : names[0] + " won!", names.join(" & ") + " · " + high + " points"];
    }
    if (s.phase === "round") return ["Hand complete", "Review scores and deal again."];

    if (s.turn === 2) return [person + "’s turn", "Choosing a play…"];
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
  if (s.id === "rps") {
    if (s.result) return [end, "Final score · " + s.score.join(" – ")];
    if (s.turn === 2) return ["Ready…", "Rock, paper, scissors!"];
    const last = s.rounds.at(-1);
    if (!last) return ["Pick a sign", "Win three rounds to take the match."];
    return [
      last.result === "draw" ? "Tie!" : last.result === 1 ? "You scored!" : name + " scored",
      signs[last.human] + " vs " + signs[last.bot],
    ];
  }
  if (s.id === "fleet") {
    if (s.placing) return ["Place your fleet", "Choose a ship and set its starting square, or launch as is."];
    const last = s.last;
    const report = last
      ? (last.by === 1 ? "You" : name) +
        " · " +
        position(last.at) +
        " · " +
        (last.what === "scan" ? "Sonar" : last.what === "sunk" ? "Ship sunk" : last.what === "hit" ? "Hit" : "Miss")
      : "Pick a square in " + name + "’s waters.";
    return [s.result ? end : s.turn === 1 ? "Your turn" : thinking, report];
  }
  if (s.id === "dominoes") {
    if (s.result) return [end, s.passes === 2 ? "Blocked · lowest pip count wins" : "The last tile has been played."];
    if (s.turn === 2)
      return [
        thinking,
        s.passes ? "You passed. No matching tile." : s.drawn ? name + " drew " + s.drawn + "." : "Choosing a tile.",
      ];
    if (!dominoMoves(s).length)
      return ["No match", s.stock.length ? "Draw until you find a match." : "Pass your turn."];
    return [
      "Your turn",
      !s.line.length
        ? "Start with any tile."
        : s.drawn
          ? "Drew " + s.drawn + " · choose a tile."
          : s.passes
            ? name + " passed."
            : "Match " + s.line[0]![0] + " on the left or " + s.line.at(-1)![1] + " on the right.",
    ];
  }
  if (s.id === "eights") {
    if (s.result) return [end, s.passes === 2 ? "Both hands blocked. Lowest value wins." : "Hand cleared!"];
    if (s.turn === 2)
      return [thinking, s.last === "pass" ? (s.passes ? "You passed." : "You drew and passed.") : "Choosing a card."];
    if (!eightsMoves(s).length)
      return ["No match", s.stock.length || s.discard.length > 1 ? "Draw one card." : "Pass your turn."];
    const top = s.discard.at(-1)!;
    return [
      "Your turn",
      s.last === "pass"
        ? name + " passed."
        : s.last === "draw"
          ? "Play your new card."
          : rank(top) === 8
            ? "Play " + suits[s.active]!.toLowerCase() + " or an eight."
            : "Match " + suits[s.active]!.toLowerCase() + " or " + face(top) + ". Eights are wild.",
    ];
  }
  return null;
}

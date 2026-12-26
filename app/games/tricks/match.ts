import { seatName } from "../../../lib/games/seats";
import { cardText, suit, suits, symbols } from "../../../lib/games/cards";
import {
  passSeats,
  handSizes,
  penalty,
  sitting,
  team,
  trickMoves,
  trickSuit,
  winningPlay,
  type Tricks,
  type Play,
} from "./rules";

export function trickProgress(s: Tricks) {
  const size = s.id === "hearts" ? 13 : s.id === "ohhell" ? handSizes[s.deal]! : 5;

  // A partner sitting out a lone hand keeps all five cards.
  const remaining = Math.max(...s.hands.map((h, i) => (sitting(s, i) ? 0 : h.length)));
  return { size, number: size - remaining + (s.phase === "play" ? 1 : 0) };
}

export function trumpGuide(s: Tricks) {
  const trump = s.trump;

  return (
    "Highest trumps · J" +
    symbols[trump] +
    " then J" +
    symbols[trump ^ 2] +
    ". Both count as " +
    suits[trump]!.toLowerCase() +
    "."
  );
}

export function trickReport(s: Tricks, plays: Play[], skill: number) {
  if (!plays.length) return null;

  const lead = trickSuit(s, plays[0]!.card);
  const winner = winningPlay({ ...s, trick: plays });
  const high = trickSuit(s, winner.card);

  const points = plays.reduce((sum, p) => sum + penalty(p.card), 0);
  const reason = high === s.trump ? "highest trump" : "highest " + ["club", "diamond", "spade", "heart"][lead];

  return { lead, winner, reason, points, name: seatName(winner.seat, skill), card: cardText(winner.card) };
}

export function roundReason(s: Tricks, skill: number) {
  if (s.id === "ohhell") {
    const bid = s.bids[0]!,
      won = s.taken[0]!;

    return (
      "You bid " +
      bid +
      " and won " +
      won +
      ". " +
      (bid === won ? "Exact bid! You earned 10 bonus points." : "You earned one point per trick.")
    );
  }

  if (s.id === "hearts") {
    if (s.taken.includes(26)) return "Taking all 26 penalty points gives each other player 26 instead.";

    return (
      "You took " +
      s.points[0] +
      " penalty " +
      (s.points[0] === 1 ? "point" : "points") +
      ". Lowest total wins when someone reaches 100."
    );
  }

  const maker = team(s.maker);
  const count = s.taken[maker]! + s.taken[maker + 2]!;
  const called = seatName(s.maker, skill) + " called " + suits[s.trump] + (s.alone ? " alone" : "") + ". ";

  if (count < 3) return called + "The calling team took only " + count + " of 5 tricks. The defenders earn 2 points.";
  if (count === 5) return called + "All five tricks " + (s.alone ? "alone earn 4 points." : "earn 2 points.");
  return called + "Winning " + count + " of 5 tricks earns the calling team 1 point.";
}

export function trickPrompt(s: Tricks, skill: number): [string, string] {
  const who = (i: number) => seatName(i, skill);
  const dealer = who(s.dealer);
  const actor = who(s.seat);
  const hearts = s.id === "hearts";

  if (s.result) {
    if (s.id === "euchre")
      return [
        s.result === 1 ? "Your team won!" : "Rivals won",
        "Your team " + s.scores[0] + " · Rivals " + s.scores[1],
      ];

    const best = hearts ? Math.min(...s.scores) : Math.max(...s.scores);
    const winners = s.scores.flatMap((n, i) => (n === best ? [who(i)] : []));

    return [
      winners.length > 1 ? "Tied for first" : winners[0] + " won!",
      winners.join(" & ") + " · " + best + " points",
    ];
  }

  if (s.phase === "round") return ["Hand complete", "Next dealer · " + who((s.dealer + 1) % 4)];

  if (s.phase === "collect") {
    const report = trickReport(s, s.trick, skill)!;
    return [actor + " won", report.card + " was the " + report.reason + "."];
  }

  if (s.phase === "pass")
    return [
      "Pass three cards",
      "Give 3 to " + who(passSeats(s).to) + ". You’ll receive 3 from " + who(passSeats(s).from) + ".",
    ];

  if (s.phase === "discard")
    return s.seat === 0
      ? ["Discard one", "You picked up " + cardText(s.up) + ". Choose one of your six cards to discard."]
      : [dealer + " is thinking…", dealer + " picked up " + cardText(s.up) + " and must discard one card."];

  if (s.phase === "order" || s.phase === "call") {
    const first = s.phase === "order";
    const suitName = suits[suit(s.up)]!;

    if (s.seat !== 0)
      return [
        actor + " is thinking…",
        first
          ? "Deciding whether to make " + suitName + " trump."
          : s.seat === s.dealer
            ? "The dealer must choose trump."
            : "Choosing another suit or passing.",
      ];

    if (first)
      return [
        "Order up?",
        (s.dealer === 0 ? "You pick" : dealer + " picks") +
          " up " +
          cardText(s.up) +
          " if you make " +
          suitName +
          " trump.",
      ];

    return [
      "Call trump",
      s.dealer === 0
        ? "You’re the dealer. Choose one of the three remaining suits."
        : suitName + " was turned down. Name a different suit or pass.",
    ];
  }

  if (s.phase === "predict") {
    if (s.seat !== 0) return [actor + " is thinking…", "Predicting how many tricks to win."];

    const blocked = handSizes[s.deal]! - s.bids.reduce((n, bid) => n + Math.max(bid, 0), 0);

    return [
      "Bid tricks",
      s.seat === s.dealer && blocked >= 0
        ? "As dealer, you can’t bid " + blocked + ". Bids can’t total " + handSizes[s.deal] + "."
        : "How many tricks will you win? An exact bid earns 10 extra points.",
    ];
  }

  if (sitting(s, 0)) return [actor + " is thinking…", who(s.maker) + " is playing alone. You sit out this hand."];
  if (s.turn === 2)
    return [actor + " is thinking…", s.trick.length ? "Choosing a card to play." : actor + " leads this trick."];

  if (!s.trick.length) {
    if (hearts && s.hands[0]!.length === 13) return ["Your lead", "Start with the two of clubs."];
    if (hearts && !s.heartsBroken && s.hands[0]!.some((c) => suit(c) !== 3))
      return ["Your lead", "Hearts aren’t broken. Lead another suit."];
    return ["Your lead", "Choose the first card of this trick."];
  }

  const lead = trickSuit(s, s.trick[0]!.card);
  const led = suits[lead]!.toLowerCase();
  const legal = trickMoves(s);

  if (legal.some((c) => trickSuit(s, c) === lead))
    return [
      "Your turn",
      "Follow " +
        led +
        ". " +
        (legal.length === 1
          ? "Only " + cardText(legal[0]!) + " is legal."
          : "Choose from " + legal.length + " legal cards."),
    ];

  if (hearts && legal.length < s.hands[0]!.length)
    return ["Your turn", "No " + led + ". Avoid penalty cards on the first trick."];
  return ["Your turn", "No " + led + " in hand. Play any card."];
}

export { startTricks } from "./rules";

import { cardText, suit, suits } from "~~/lib/games/cards";
import { seatName } from "~~/lib/games/seats";
import { trickProgress, trickReport, trumpGuide } from "./match";
import { passSeats, trickTotals, type Tricks } from "./rules";

export function useTrickGuide(props: { state: Tricks; skill: number; reviewing: boolean; alone: boolean }) {
  const shown = computed(() => (props.reviewing ? props.state.previous : props.state.trick));
  const select = (i: number) => seatName(i, props.skill);

  const report = computed(() => trickReport(props.state, shown.value, props.skill));
  const progress = computed(() => trickProgress(props.state));
  const totals = computed(() => trickTotals(props.state));

  const caption = computed(() => {
    const s = props.state;
    if (s.phase === "pass") return "Pass " + passSeats(s).direction + " to " + select(passSeats(s).to);
    if (s.phase === "predict") return select(s.seat) + (s.seat ? " bids" : " bid") + " next";

    if (s.phase === "order" || s.phase === "call") {
      const count = (s.seat + 3 - s.dealer) % 4;
      const passed = Array.from({ length: count }, (_, i) => select((s.dealer + 1 + i) % 4));

      return count
        ? passed.join(", ") + " passed"
        : s.phase === "call"
          ? "Everyone passed on " + cardText(s.up)
          : select(s.seat) + (s.seat ? " bids" : " bid") + " first";
    }

    if (s.phase === "discard") return cardText(s.up) + " went to " + (s.dealer ? select(s.dealer) : "you");
    if (!report.value) return select(s.seat) + (s.seat ? " leads" : " lead");

    const { lead, name, card } = report.value;
    if (props.reviewing || s.phase === "collect") return suits[lead] + " led · " + name + " won with " + card;
    return suits[lead] + " led · " + name + (name === "You" ? " lead" : " leads") + " with " + card;
  });

  const guide = computed(() => {
    const s = props.state;
    const current = report.value;

    if (props.reviewing && current)
      return (
        select(shown.value[0]!.seat) +
        " led " +
        suits[current.lead] +
        ". " +
        current.card +
        " was the " +
        current.reason +
        "."
      );

    if (s.phase === "order" || s.phase === "call") {
      const option = s.phase === "order" ? suits[suit(s.up)] : null;
      if (s.turn === 2)
        return option
          ? "The dealer picks up " + cardText(s.up) + " if anyone orders it up."
          : "The turned-down suit can’t be trump.";

      if (props.alone) return select(2) + " sits out if you call. Win all 5 tricks alone for 4 points.";
      return "If you call, you and " + select(2) + " need 3 of 5 tricks.";
    }

    if (s.id === "euchre") return trumpGuide(s);

    if (s.id === "ohhell") {
      if (s.phase === "predict")
        return (
          "Predict your wins out of " +
          progress.value.size +
          " " +
          (progress.value.size === 1 ? "trick" : "tricks") +
          ". " +
          select(s.dealer) +
          (s.dealer ? " bids" : " bid") +
          " last."
        );

      const need = s.bids[0]! - totals.value[0]!;
      const remaining = progress.value.size - totals.value.reduce((sum, n) => sum + n, 0);

      if (!remaining)
        return need === 0 ? "Exact bid! You earn 10 bonus points." : "Hand over. You score one point per trick.";
      if (need > remaining) return "Too few tricks left for your bid. Each win still earns 1 point.";

      return need === 0
        ? "Bid met. Avoid taking more tricks."
        : need < 0
          ? "Already over your bid. Each trick still earns 1 point."
          : "Win " + need + " more " + (need === 1 ? "trick" : "tricks") + " to match your bid.";
    }

    if (s.phase === "pass") return "Avoid hearts (1 point each) and the queen of spades (13).";
    if (current) return "This trick · " + current.points + " penalty " + (current.points === 1 ? "point" : "points");
    return s.heartsBroken ? "Hearts can now be led." : "Hearts can’t lead unless you have only hearts.";
  });

  return { caption, guide, shown, report, totals };
}

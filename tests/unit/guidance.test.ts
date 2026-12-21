import { seatAt, seatName } from "../../lib/games/seats";
import test from "node:test";
import assert from "node:assert/strict";
import { games } from "../../lib/catalog";
import { cardText, suit } from "../../lib/games/cards";
import { playLine, startLines } from "../../app/games/lines/rules";
import { startPresident } from "../../app/games/president/rules";
import { startPatience, runCapacity } from "../../app/games/patience/rules";

import {
  startTricks,
  bid,
  discard,
  trickMoves,
  playTrick,
  collectTrick,
  trickTotals,
  passSeats,
  tally,
  legalPredictions,
  predictTricks,
  type Tricks,
} from "../../app/games/tricks/rules";
import { matchInfo } from "../../lib/matchInfo";
import { roundReason, trickProgress, trickPrompt, trickReport, trumpGuide } from "../../app/games/tricks/match";

test("Every game has a goal and instructions", () => {
  for (const game of games) {
    assert.ok(game.goal.trim(), game.title);
    assert.ok(game.rules.length, game.title);
  }
});

test("The order and discard messages identify the actual dealer for every rotation", () => {
  for (let deal = 0; deal < 4; deal++) {
    let s = startTricks("euchre", deal);
    const name = seatName(s.dealer, 2);

    for (let i = 0; i < 4 && s.seat !== 0; i++) s = bid(s, null);

    assert.ok(trickPrompt(s, 2)[1].includes(name + " pick"));

    const next = bid(s, suit(s.up));
    const report = trickPrompt(next, 2)[1];
    assert.ok(report.includes(name + " picked up " + cardText(s.up)));
    assert.equal(next.hands[next.dealer]!.length, 6);
    assert.equal(next.seat, next.dealer);
  }
});

test("The second bidding round explains why the dealer can't pass", () => {
  let s = startTricks("euchre", 1);
  for (let i = 0; i < 7; i++) s = bid(s, null);

  assert.equal(s.phase, "call");
  assert.equal(s.seat, 0);
  assert.equal(bid(s, null), s);
  assert.match(trickPrompt(s, 2)[1], /dealer.+three remaining suits/);
});

test("The lead, legal card and winning card agree on the left bower", () => {
  const s: Tricks = {
    ...startTricks("euchre"),
    phase: "play",
    trump: 3,
    trick: [{ seat: 3, card: 22 }],
    hands: [[48, 25], [], [], []],
  };

  assert.match(trumpGuide(s), /J♥ then J♦/);
  assert.equal(trickReport(s, s.trick, 2)?.lead, 3);
  assert.match(trickPrompt(s, 2)[1], /Follow hearts.+J♥/);

  const after = playTrick(s, 48);
  const report = trickReport(after, after.trick, 2);
  assert.equal(report?.name, "You");
  assert.equal(report?.reason, "highest trump");
  assert.equal(trickReport({ ...s, id: "ohhell" }, s.trick, 2)?.lead, 1);
});

test("A sitting partner's five cards do not delay progress or count a paused trick twice", () => {
  let s = startTricks("euchre");
  s = bid(bid(bid(s, null), null), suit(s.up), true);
  s = discard(s, s.hands[s.dealer]![0]!);

  assert.match(trickPrompt(s, 2)[1], /sit out/);

  for (let n = 1; n <= 5; n++) {
    for (let i = 0; i < 3; i++) {
      assert.equal(trickProgress(s).number, n);

      s = playTrick(s, trickMoves(s)[0]!);
    }

    assert.equal(s.phase, "collect");
    assert.equal(trickProgress(s).number, n);

    const live = trickTotals(s);

    assert.equal(
      live.reduce((a, b) => a + b),
      n,
    );

    assert.equal(
      s.taken.reduce((a, b) => a + b),
      n - 1,
    );

    s = collectTrick(s);

    assert.deepEqual(trickTotals(s), live);
  }

  assert.equal(s.phase, "round");
  assert.equal(s.hands[0]!.length, 5);
  assert.match(roundReason(s, 2), /Dash called .+ alone/);
});

test("Euchre explains a stopped call, a successful call and both sweeps", () => {
  const s: Tricks = { ...startTricks("euchre"), trump: 1, maker: 1 };

  for (const [n, alone, reason] of [
    [2, false, /defenders earn 2/],
    [3, false, /1 point/],
    [5, false, /2 points/],
    [5, true, /4 points/],
  ] as const) {
    const result = tally({ ...s, alone, taken: [5 - n, n, 0, 0] });
    assert.match(roundReason(result, 2), reason);
  }
});

test("Hearts pass directions and penalty points are shown from the player's seat", () => {
  const seats = [0, 1, 2, 3].map((i) => passSeats(startTricks("hearts", i)));

  assert.deepEqual(
    seats.map((s) => s.to),
    [1, 3, 2, 0],
  );

  assert.deepEqual(
    seats.map((s) => s.from),
    [3, 1, 2, 0],
  );

  const s = startTricks("hearts");
  assert.match(trickPrompt(s, 2)[1], /to Byte.+from Nova/);

  const trick: Tricks["trick"] = [
    { seat: 0, card: 36 },
    { seat: 1, card: 39 },
    { seat: 2, card: 38 },
    { seat: 3, card: 0 },
  ];

  const paused: Tricks = { ...s, phase: "collect", turn: 2, seat: 2, trick };
  assert.equal(trickReport(paused, trick, 2)?.points, 14);
  assert.deepEqual(trickTotals(paused), [0, 0, 14, 0]);
});

test("Oh Hell explains a blocked dealer bid only if it is in range", () => {
  let s = startTricks("ohhell", 1);
  for (const bid of [0, 1, 0]) s = predictTricks(s, bid);

  assert.deepEqual(legalPredictions(s), [0, 2]);
  assert.match(trickPrompt(s, 2)[1], /can’t bid 1/);
  assert.doesNotMatch(trickPrompt({ ...s, bids: [-1, 2, 1, 1] }, 2)[1], /can’t bid/);
  assert.match(roundReason({ ...s, bids: [0, 1, 1, 1] }, 2), /10 bonus/);
});

test("President records only the player's trade for each title", () => {
  for (let i = 0; i < 4; i++) {
    const ranks = [0, 1, 2, 3].map((n) => seatAt(n + 4 - i));
    const s = startPresident(2, [0, 0, 0, 0], ranks);
    const trade = s.trade!;

    assert.equal(trade.partner, ranks[3 - i]);
    assert.equal(trade.received.length, i === 0 || i === 3 ? 2 : 1);
    assert.ok(trade.received.every((c) => s.hands[0]!.includes(c)));
    assert.ok(trade.gave.every((c) => s.hands[trade.partner]!.includes(c)));
  }
});

test("FreeCell excludes the destination itself when estimating move capacity", () => {
  const s = startPatience("freecell");
  s.columns[1] = [];

  assert.equal(runCapacity(s, 1), 5);
  assert.equal(runCapacity(s, 2), 10);
});

test("Line games explain the winning direction or the full board", () => {
  const line = (id: "tic" | "four", moves: number[]) => matchInfo(moves.reduce(playLine, startLines(id)), 2).message;
  assert.match(line("tic", [2, 1, 4, 0, 6]), /diagonally/);
  assert.match(line("four", [1, 0, 1, 0, 1, 0, 1]), /vertically/);
  assert.match(line("tic", [0, 1, 2, 4, 3, 5, 7, 6, 8]), /without a winning line/);
});

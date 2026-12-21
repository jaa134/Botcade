import test from "node:test";
import assert from "node:assert/strict";
import { botStep } from "../../lib/games/bots";
import { bots } from "../../lib/games/types";
import { ginLayout, ginDraw, ginDiscard, startGin, nextGin, type Gin } from "../../app/games/gin/rules";
import { exclude } from "../../lib/games/cards";

import {
  startBlackjack,
  blackjackChoice,
  playBlackjack,
  dealerStep,
  nextBlackjack,
  payout,
  handTotal,
  type Blackjack,
} from "../../app/games/blackjack/rules";

import {
  startPresident,
  presidentMoves,
  presidentPlay,
  nextPresident,
  type President,
} from "../../app/games/president/rules";

import {
  startTricks,
  trickMoves,
  playTrick,
  winningPlay,
  tally,
  predictTricks,
  legalPredictions,
  nextDeal,
  handSizes,
  type Tricks,
} from "../../app/games/tricks/rules";

test("gin melds use aces low, resolve overlapping sets and allow chained layoffs", () => {
  assert.equal(ginLayout([12, 0, 1]).deadwood, 0);
  assert.equal(ginLayout([10, 11, 12]).deadwood, 21);

  const layout = ginLayout([0, 1, 2, 3, 13, 26]);
  assert.equal(layout.deadwood, 0);
  assert.equal(new Set(layout.melds.flat()).size, 6);

  const lay = ginLayout([0, 1, 5, 6, 11], [[2, 3, 4]]);
  assert.equal(lay.deadwood, 10);
  assert.deepEqual(lay.laid.slice().sort(), [0, 1, 5, 6]);
});

test("Gin Rummy opening passes force a stock draw and a face-up draw cannot be returned", () => {
  const start = startGin();
  assert.equal(ginDraw(start, "stock"), start);

  const forced = ginDraw(ginDraw(start, "pass"), "pass");
  assert.equal(forced.turn, 1);
  assert.equal(ginDraw(forced, "discard"), forced);
  assert.equal(ginDraw(forced, "stock").hands[1].length, 11);

  const drawn = ginDraw(start, "discard");
  assert.equal(ginDiscard(drawn, drawn.picked!), drawn);

  const next = ginDiscard(drawn, start.hands[1][0]!);
  assert.equal(ginDraw(next, "discard").hands[2].length, 11);
});

test("knocks score the difference, with a 25 point bonus for gin or an undercut", () => {
  const s = startGin(1, { 1: 90, 2: 90 });
  s.phase = "discard";
  s.hands[1] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 16, 37];
  s.hands[2] = [26, 27, 28, 29, 30, 31, 32, 33, 34, 39];
  const under = ginDiscard(s, 37, true);

  assert.equal(under.end, "Undercut");
  assert.equal(under.points, 28);
  assert.equal(under.result, 2);

  s.hands[1][9] = 9;
  const won = ginDiscard(s, 37, true);
  assert.equal(won.points, 27);
  assert.equal(won.end, "Gin");
  assert.equal(won.result, 1);

  s.stock = [11, 25];

  assert.equal(ginDiscard(s, 37).end, "Stock exhausted");
});

test("blackjack counts multiple aces, naturals, pushes, busts and doubles", () => {
  assert.deepEqual(handTotal([12, 25, 7]), { total: 21, soft: true });
  assert.deepEqual(handTotal([12, 25, 7, 8]), { total: 21, soft: false });
  assert.equal(payout([12, 11], [8, 7, 0], false), 2);
  assert.equal(payout([12, 11], [25, 24], false), 0);
  assert.equal(payout([8, 9, 4], [22, 23, 14], true), -2);
  assert.equal(payout([8, 7, 0], [23, 24], true), 2);

  const s = startBlackjack();
  s.phase = "player";
  s.turn = 1;
  s.hands[1] = [2, 3];
  s.stock = [0];
  s.dealer = [12, 4];
  const doubled = playBlackjack(s, "double");

  assert.equal(doubled.phase, "rival");
  assert.equal(doubled.doubled[1], true);

  const hit = playBlackjack(s, "hit");
  assert.equal(playBlackjack(hit, "double"), hit);
  assert.equal(dealerStep({ ...s, phase: "dealer", turn: 2 }).phase, "round");
});

test("bot styles lead to different actions on exactly the same cards", () => {
  const hard16 = [8, 4];
  assert.equal(blackjackChoice(hard16, 9, 1), "stand");
  assert.equal(blackjackChoice(hard16, 9, 3), "hit");
  assert.equal(blackjackChoice([4, 3], 8, 3), "double");
  assert.equal(blackjackChoice([4, 3], 8, 2), "hit");
  assert.equal(blackjackChoice([8, 0], 0, 4), "stand");
  assert.equal(blackjackChoice([8, 0], 0, 5), "hit");
  assert.equal(blackjackChoice([8, 0], 4, 5), "stand");
});

test("Oh Hell enforces dealer bids, does not borrow Euchre bowers and rewards an exact zero", () => {
  let s = startTricks("ohhell");
  for (let i = 0; i < 3; i++) s = predictTricks(s, 0);

  assert.deepEqual(legalPredictions(s), [0]);
  assert.equal(predictTricks(s, 1), s);

  s = predictTricks(s, 0);
  s.trump = 0;
  s.hands = [[35, 0], [38], [22], [10]];
  s.trick = [{ seat: 3, card: 36 }];

  assert.deepEqual(trickMoves(s), [35]);
  assert.equal(winningPlay(playTrick(s, 35)).seat, 3);

  s.trick = [
    { seat: 1, card: 9 },
    { seat: 2, card: 12 },
  ];

  assert.equal(winningPlay(s).seat, 2);

  s.taken = [1, 0, 0, 0];

  assert.deepEqual(tally(s).points, [1, 10, 10, 10]);
});

test("President requires the three of clubs and higher equal-size groups, then resets passes", () => {
  const s = startPresident();
  s.seat = 0;
  s.turn = 1;

  s.hands = [
    [1, 14, 6],
    [2, 15, 7],
    [3, 16, 8],
    [0, 13, 9],
  ];

  assert.equal(presidentPlay(s, [14]), s);
  assert.equal(presidentPlay(s, [1, 1]), s);
  assert.equal(presidentPlay(s, []), s);

  const first = presidentPlay(s, [1, 14]);
  assert.equal(presidentPlay(first, [2]), first);

  const second = presidentPlay(first, [2, 15]);
  const third = presidentPlay(presidentPlay(second, []), [0, 13]);
  assert.equal(third.seat, 0);

  const reset = presidentPlay(presidentPlay(third, []), []);
  assert.equal(reset.seat, 3);
  assert.deepEqual(reset.pile, []);
  assert.deepEqual(reset.passed, []);
});

function playGin(s: Gin) {
  if (s.phase === "round") return nextGin(s);
  if (s.phase === "offer") return ginDraw(s, "pass");
  if (s.phase !== "discard") return ginDraw(s, "stock");

  const opts = s.hands[1]
    .map((c) => ({ c, cost: ginLayout(exclude(s.hands[1], c)).deadwood }))
    .sort((a, b) => a.cost - b.cost);

  return ginDiscard(s, opts[0]!.c, opts[0]!.cost <= 10);
}

test("every bot can finish all four new card games without stalling or losing cards", async () => {
  for (const bot of bots) {
    let gin = startGin(),
      jack = startBlackjack(),
      tricks = startTricks("ohhell"),
      pres = startPresident();

    let steps = 0;

    while (!gin.result) {
      const prev = gin;
      gin = gin.turn === 2 ? ((await botStep(gin, bot.skill)) as Gin) : playGin(gin);

      assert.notEqual(gin, prev);
      assert.equal(new Set([...gin.stock, ...gin.discard, ...gin.hands[1], ...gin.hands[2]]).size, 52);
      assert.ok(++steps < 5000);
    }

    assert.ok(Math.max(gin.scores[1], gin.scores[2]) >= 100);

    while (!jack.result) {
      const prev = jack;

      jack =
        jack.turn === 2
          ? ((await botStep(jack, bot.skill)) as Blackjack)
          : jack.phase === "round"
            ? nextBlackjack(jack)
            : playBlackjack(jack, "stand");

      assert.notEqual(jack, prev);
      assert.equal(new Set([...jack.stock, ...jack.dealer, ...jack.hands[1], ...jack.hands[2]]).size, 52);
    }

    assert.equal(jack.deal, 5);

    while (!tricks.result) {
      const prev = tricks;

      tricks =
        tricks.turn === 2
          ? ((await botStep(tricks, bot.skill)) as Tricks)
          : tricks.phase === "predict"
            ? predictTricks(tricks, legalPredictions(tricks)[0]!)
            : tricks.phase === "round"
              ? nextDeal(tricks)
              : playTrick(tricks, trickMoves(tricks)[0]!);

      assert.notEqual(tricks, prev);

      if (tricks.phase === "round")
        assert.equal(
          tricks.taken.reduce((a, b) => a + b),
          handSizes[tricks.deal],
        );
    }

    assert.equal(tricks.deal, 8);

    while (!pres.result) {
      const prev = pres;

      pres =
        pres.turn === 2
          ? ((await botStep(pres, bot.skill)) as President)
          : pres.phase === "round"
            ? nextPresident(pres)
            : presidentPlay(pres, presidentMoves(pres)[0] ?? []);

      assert.notEqual(pres, prev);

      if (!pres.last) {
        assert.equal(new Set(pres.hands.flat()).size, 52);
        assert.equal(pres.seat, prev.order[3]);
      }

      if (pres.phase === "round") assert.equal(new Set(pres.order).size, 4);

      assert.ok(++steps < 7000);
    }

    assert.equal(
      pres.scores.reduce((a, b) => a + b),
      24,
    );
  }
});

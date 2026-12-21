import test from "node:test";
import assert from "node:assert/strict";
import { bots } from "../../lib/games/types";
import { botStep } from "../../lib/games/bots";
import { suit } from "../../lib/games/cards";
import { playEight, drawEight, eightsMoves, startEights, type Eights } from "../../app/games/eights/rules";
import { placeTile, drawTiles, dominoMoves, startDominoes, type Dominoes } from "../../app/games/dominoes/rules";
import { startRps, throwSign, resolveThrow, predict } from "../../app/games/rps/rules";
import { startFleet, fleetReady, fire, layout, setShip, sunk, ocean, type Fleet } from "../../app/games/fleet/rules";

import {
  startTricks,
  bid,
  discard,
  effective,
  nextDeal,
  passHearts,
  playTrick,
  strength,
  tally,
  trickMoves,
  winningPlay,
  type Tricks,
} from "../../app/games/tricks/rules";

test("Fleet Hunt rejects overlaps, edge wraps and duplicate shots, sonar costs a turn", () => {
  const s = startFleet();
  assert.equal(fire(s, 0), s);
  assert.equal(layout(s.waters[1].ships, 0, 6, false), null);
  assert.equal(setShip(s, 0, s.waters[1].ships[1]![0]!, false), s);

  const r = fleetReady(s);
  const ping = fire(r, 24, true);
  assert.equal(ping.turn, 2);
  assert.ok(ping.waters[2].scan);

  const reset = fire(ping, 0);
  assert.equal(fire(reset, 8, true), reset);

  const next = fire(fire(reset, 2), 3);
  assert.equal(fire(next, 2), next);
});

test("Rock Paper Scissors settles ties, all nine pairings and first to three", () => {
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const s = resolveThrow(throwSign(startRps(), i), j);
      assert.equal(s.rounds[0]!.result, i === j ? "draw" : [1, 12, 20].includes(10 * j + i) ? 1 : 2);
    }

  let s = startRps();
  for (let i = 0; i < 3; i++) s = resolveThrow(throwSign(s, 0), 2);

  assert.equal(s.result, 1);
  assert.equal(throwSign(s, 1), s);
  assert.ok([0, 1, 2].includes(predict(s.rounds, 5)));
});

test("Dominoes orients both ends, blocked games go by remaining pips", () => {
  let s = startDominoes();
  s.line = [[1, 4]];

  s.hands = {
    1: [
      [1, 2],
      [6, 5],
    ],
    2: [
      [3, 4],
      [6, 6],
    ],
  };

  s.stock = [];
  s = placeTile(s, { index: 0, end: "left" });
  s = placeTile(s, { index: 0, end: "right" });

  assert.deepEqual(s.line, [
    [2, 1],
    [1, 4],
    [4, 3],
  ]);

  assert.equal(drawTiles(drawTiles(s)).result, 1);
});

test("Crazy Eights enforces suit calls and recycles only covered discards", () => {
  const s = startEights();
  s.hands = { 1: [6, 18], 2: [13, 28] };
  s.discard = [0];
  s.active = suit(0);

  assert.equal(playEight(s, 6), s);

  const next = playEight(s, 6, 1);
  assert.deepEqual(eightsMoves(next), [13]);

  s.hands[1] = [40];
  s.stock = [];
  s.discard = [2, 0];
  const drawn = drawEight(s);

  assert.deepEqual(drawn.discard, [0]);
  assert.deepEqual(drawn.hands[1], [2, 40]);
  assert.equal(drawn.turn, 1);
});

test("Hearts passes simultaneously, leads with 2♣ and enforces point restrictions", () => {
  const s = startTricks("hearts");
  const give = s.hands[0]!.slice(0, 3);
  const after = passHearts(s, give, 3);

  assert.equal(new Set(after.hands.flat()).size, 52);
  assert.ok(give.every((c) => after.hands[1]!.includes(c)));
  assert.deepEqual(trickMoves(after), [0]);

  const next = playTrick(after, 0);
  next.hands[next.seat] = [36, 13, ...Array.from({ length: 11 }, (_, i) => i + 39)];

  assert.deepEqual(trickMoves(next), [13]);

  next.trick = [];
  next.hands[next.seat] = [37, 39];

  assert.deepEqual(trickMoves(next), [37]);

  next.taken = [26, 0, 0, 0];

  assert.deepEqual(tally(next).scores, [0, 26, 26, 26]);
});

test("Euchre treats the left bower as trump and ranks both jacks correctly", () => {
  const s = startTricks("euchre");
  s.trump = 3;
  s.phase = "play";
  s.seat = 0;
  s.trick = [{ seat: 3, card: 40 }];
  s.hands[0] = [22, 25];

  assert.equal(effective(22, 3), 3);
  assert.deepEqual(trickMoves(s), [22]);
  assert.ok(strength(48, 3, 3) > strength(22, 3, 3));
  assert.ok(strength(22, 3, 3) > strength(51, 3, 3));

  s.trick = [
    { seat: 2, card: 22 },
    { seat: 3, card: 51 },
  ];

  assert.equal(winningPlay(s).seat, 2);
});

test("Euchre forces the dealer, skips a lone caller’s partner, and awards sweeps and euchres", () => {
  let s = startTricks("euchre");
  for (let i = 0; i < 7; i++) s = bid(s, null);

  assert.equal(s.phase, "call");
  assert.equal(s.seat, s.dealer);
  assert.equal(bid(s, null), s);
  assert.equal(bid(s, suit(s.up)), s);

  s = bid(s, (suit(s.up) + 1) % 4, true);

  assert.equal(s.seat, 0);

  s = playTrick(s, trickMoves(s)[0]!);

  assert.equal(s.seat, 2);

  s.taken = [0, 0, 0, 5];

  assert.deepEqual(tally(s).scores, [0, 4, 0, 4]);

  s.taken = [2, 0, 1, 2];

  assert.deepEqual(tally(s).scores, [2, 0, 2, 0]);
});

function playHuman(s: Tricks, skill: number) {
  switch (s.phase) {
    case "order":
      return bid(s, null);
    case "call":
      return bid(s, (suit(s.up) + 1) % 4, s.deal % 3 === 0);
    case "discard":
      return discard(s, s.hands[0]![0]!);
    case "pass":
      return passHearts(s, s.hands[0]!.slice(0, 3), skill);
    case "play":
      return playTrick(s, trickMoves(s)[0]!);
    case "round":
      return nextDeal(s);
    default:
      throw new Error("Unexpected human phase");
  }
}

for (const id of ["hearts", "euchre"] as const) {
  test(id + " finishes full matches with each bot lineup", async () => {
    for (const bot of bots) {
      let s = startTricks(id),
        steps = 0;

      while (!s.result) {
        const prev = s;
        s = s.turn === 1 ? playHuman(s, bot.skill) : ((await botStep(s, bot.skill)) as Tricks);

        assert.notEqual(s, prev);

        if (s.phase === "collect") assert.equal(s.seat, winningPlay(s).seat);
        if (s.phase === "round")
          assert.equal(
            s.taken.reduce((a, b) => a + b),
            id === "hearts" ? 26 : 5,
          );
        if (s.phase === "play") assert.ok(trickMoves(s).length);

        assert.ok(++steps < 3000);
      }

      assert.ok(Math.max(...s.scores) >= (id === "hearts" ? 100 : 10));
    }
  });
}

test("All six bots finish legal fleet, domino, hand sign and shedding games", async () => {
  for (const bot of bots) {
    const run = async <T extends Fleet | Dominoes | Eights>(s: T, step: (s: T) => T) => {
      let n = 0;

      while (!s.result) {
        s = s.turn === 1 ? step(s) : ((await botStep(s, bot.skill)) as T);
        if (s.id === "eights") assert.equal(new Set([...s.hands[1], ...s.hands[2], ...s.stock, ...s.discard]).size, 52);

        if (s.id === "dominoes") {
          assert.equal(s.stock.length + s.line.length + s.hands[1].length + s.hands[2].length, 28);

          s.line.forEach((tile, i, line) => {
            if (i) assert.equal(tile[0], line[i - 1]![1]);
          });
        }

        assert.ok(++n < 500);
      }

      return s;
    };

    const fleet = await run(fleetReady(startFleet()), (s) =>
      fire(
        s,
        ocean.find((p) => !s.waters[2].shots.includes(p))!,
      ),
    );

    assert.ok(sunk(fleet.waters[1]).length === 3 || sunk(fleet.waters[2]).length === 3);

    await run(startDominoes(), (s) => (dominoMoves(s).length ? placeTile(s, dominoMoves(s)[0]!) : drawTiles(s)));
    await run(startEights(), (s) => (eightsMoves(s).length ? playEight(s, eightsMoves(s)[0]!, 0) : drawEight(s)));
    let r = startRps();
    for (let i = 0; i < 60 && !r.result; i++) r = (await botStep(throwSign(r, i % 3), bot.skill)) as typeof r;

    assert.ok(r.score.includes(3));
  }
});

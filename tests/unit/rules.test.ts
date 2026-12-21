import assert from "node:assert/strict";
import test from "node:test";
import { Chess } from "chess.js";
import { playChess, startChess } from "../../app/games/chess/rules";
import { startCheckers, playCheckers } from "../../app/games/checkers/rules";
import { bank, startDice } from "../../app/games/dice/rules";
import { drawTiles, startDominoes } from "../../app/games/dominoes/rules";
import { drawEight, playEight, startEights } from "../../app/games/eights/rules";
import { fire, fleetReady, startFleet } from "../../app/games/fleet/rules";
import {
  bid,
  collectTrick,
  discard,
  nextDeal,
  passHearts,
  playTrick,
  startTricks,
  tally,
} from "../../app/games/tricks/rules";
import { suit } from "../../lib/games/cards";

test("Chess allows all four promotion choices after reloading move history", () => {
  const state = ["a4", "h5", "a5", "h4", "a6", "h3", "axb7", "hxg2"].reduce(playChess, startChess());

  for (const choice of ["N", "B", "R", "Q"]) {
    const promoted = playChess(structuredClone(state), "bxa8=" + choice);
    assert.equal(new Chess(promoted.fen).get("a8")?.type, choice.toLowerCase());
    assert.equal(promoted.turn, 2);
    assert.deepEqual(promoted.last, ["b7", "a8"]);
  }

  assert.equal(playChess(state, "bxa8=K"), state);
});

test("Checkers draws only on the third occurrence of the same position and turn", () => {
  let state = startCheckers();
  state.cells.fill(0);
  state.cells[56] = 2;
  state.cells[7] = -2;
  state.positions = [state.cells.join(",") + "w"];

  for (let cycle = 1; cycle <= 2; cycle++) {
    for (const [from, to] of [
      [56, 49],
      [7, 14],
      [49, 56],
      [14, 7],
    ] as const)
      state = playCheckers(state, { from, to, capture: null });
    assert.equal(state.result, cycle === 2 ? "draw" : null);
  }
});

test("Five Dice counts a final zero as a filled score and can end in a draw", () => {
  const s = startDice();
  s.scores[1].fill(0);
  s.scores[2].fill(0);
  s.scores[2][10] = null;
  s.turn = 2;
  s.rolls = 3;
  s.dice = [1, 2, 3, 4, 5];
  const done = bank(s, 10);

  assert.equal(done.result, "draw");
  assert.equal(done.scores[2][10], 0);
  assert.equal(s.scores[2][10], null);
  assert.equal(bank(done, 10), done);
});

test("Dominoes draws only through the first match and never forces a playable hand to pass", () => {
  const state = startDominoes();
  state.line = [[2, 4]];
  state.hands[1] = [[1, 1]];

  state.stock = [
    [3, 6],
    [2, 6],
    [5, 6],
  ];

  const drawn = drawTiles(state);
  assert.equal(drawn.drawn, 2);
  assert.equal(drawn.turn, 1);
  assert.deepEqual(drawn.stock, [[3, 6]]);

  assert.deepEqual(drawn.hands[1], [
    [1, 1],
    [5, 6],
    [2, 6],
  ]);

  assert.equal(drawTiles(drawn), drawn);
  assert.equal(state.stock.length, 3);
});

test("Crazy Eights allows a playable draw immediately and resolves two blocked hands by value", () => {
  const state = startEights();
  state.discard = [0];
  state.active = 0;
  state.stock = [1];
  state.hands = { 1: [25], 2: [36] };
  const drawn = drawEight(state);

  assert.equal(drawn.last, "draw");
  assert.equal(drawn.turn, 1);
  assert.equal(playEight(drawn, 1).turn, 2);

  state.stock = [];
  const first = drawEight(state);
  assert.equal(first.result, null);
  assert.equal(first.turn, 2);
  assert.equal(drawEight(first).result, 1);
});

test("Fleet Hunt clips a corner scan, counts hits and ends with the last ship sunk", () => {
  const s = fleetReady(startFleet());

  s.waters[2] = {
    ships: [
      [0, 1],
      [7, 8, 9],
      [45, 46, 47, 48],
    ],
    shots: [0, 1, 7, 8, 9, 45, 46, 47],
    scan: null,
  };

  const scan = fire(s, 0, true);
  assert.deepEqual(scan.waters[2].scan, { at: 0, count: 4 });
  assert.equal(scan.waters[2].shots.length, 8);

  const end = fire(fire(scan, 24), 48);
  assert.equal(end.result, 1);
  assert.equal(end.last?.what, "sunk");
  assert.equal(fire(end, 10), end);
});

test("Hearts rotates the passing direction and holds on every fourth deal", () => {
  for (const [deal, destination] of [1, 3, 2].entries()) {
    const s = startTricks("hearts", deal);
    const sent = s.hands[0]!.slice(0, 3);

    assert.equal(passHearts(s, [sent[0]!, sent[0]!, sent[1]!], 2), s);

    const played = passHearts(s, sent, 2);
    assert.ok(sent.every((c) => played.hands[destination]!.includes(c)));
  }

  const hold = startTricks("hearts", 3);
  assert.equal(hold.phase, "play");
  assert.ok(hold.hands[hold.seat]!.includes(0));
  assert.equal(passHearts(hold, hold.hands[0]!.slice(0, 3), 2), hold);
});

test("Hearts awards the final trick, detects a tie for lowest and blocks another deal", () => {
  const s = startTricks("hearts", 0, [10, 10, 80, 90]);
  s.phase = "play";
  s.hands = [[2], [5], [6], [36]];
  s.taken = [0, 0, 7, 6];
  const full = [2, 5, 6, 36].reduce(playTrick, s);

  assert.equal(full.phase, "collect");
  assert.equal(full.seat, 2);

  const final = collectTrick(full);
  assert.deepEqual(final.scores, [10, 10, 100, 96]);
  assert.equal(final.result, "draw");
  assert.equal(nextDeal(final), final);
});

test("Euchre makes the dealer discard after an order and counts a lone sweep for four", () => {
  const s = startTricks("euchre", 0, [6, 5, 6, 5]);
  const ordered = bid(s, suit(s.up), true);

  assert.equal(ordered.phase, "discard");
  assert.equal(ordered.hands[s.dealer]!.length, 6);
  assert.equal(discard(ordered, -1), ordered);

  const ready = discard(ordered, s.up);
  assert.equal(ready.seat, 0);
  assert.equal(ready.phase, "play");
  assert.deepEqual(ready.hands[s.dealer], s.hands[s.dealer]);

  const end = tally({ ...ready, taken: [5, 0, 0, 0] });
  assert.deepEqual(end.scores, [10, 5, 10, 5]);
  assert.equal(end.result, 1);
  assert.equal(nextDeal(end), end);
});

import { registry } from "../../lib/games";
import assert from "node:assert/strict";
import test from "node:test";
import { useMatch } from "../../app/composables/useMatch";
import { newProfile, readProfile, soloSeat, summarize } from "../../lib/profile";
import { startMinesweeper, neighbors, nearby, sweep } from "../../app/games/minesweeper/rules";
import { blockedMove, column, reservePiles } from "../../app/games/patience/piles";
import {
  startPatience,
  turnStock,
  moveCards,
  canPlace,
  finishPatience,
  type Source,
} from "../../app/games/patience/rules";

test("all first reveals clear a safe opening and keep flags covered", () => {
  for (let i = 0; i < 81; i++) {
    const start = startMinesweeper();
    const flagged = neighbors(i)[0]!;
    const marked = sweep(start, flagged, true);

    assert.equal(sweep(marked, flagged), marked);

    const next = sweep(marked, i);
    assert.equal(next.open[i], true);
    assert.equal(next.open[flagged], false);
    assert.equal(nearby(i, next.mines), 0);
    assert.equal(new Set(next.mines).size, 10);
    assert.equal(next.result, null);
    assert.deepEqual(start.mines, []);
  }
});

test("chording needs the right number of flags and an incorrect flag can expose a mine", () => {
  const s = startMinesweeper();
  s.mines = [1, 38, 39, 40, 41, 42, 43, 44, 45, 46];
  const a = sweep(s, 0);

  assert.equal(sweep(a, 0), a);

  const b = sweep(sweep(a, 9, true), 0);
  assert.equal(b.result, 2);
  assert.equal(b.exploded, 1);

  const c = sweep(sweep(a, 1, true), 0);
  assert.ok(c.open[9] && c.open[10]);
  assert.notEqual(c.result, 2);
});

test("solo saves and wins belong to the player and survive a profile round trip", async () => {
  const profile = newProfile();
  const session = useMatch(profile);

  session.open("minesweeper", soloSeat, await registry.minesweeper.load());
  let field = sweep(startMinesweeper(), 0);
  session.commit(field);

  assert.equal(readProfile(JSON.stringify(profile)).saves.minesweeper?.bot, soloSeat);

  for (let i = 0; i < field.open.length; i++) {
    if (!field.mines.includes(i) && !field.open[i]) {
      field = sweep(field, i);
      session.commit(field);
    }
  }

  assert.equal(field.result, 1);
  assert.equal(session.commit(field), false);
  assert.equal(profile.saves.minesweeper, undefined);

  const history = readProfile(JSON.stringify(profile)).history;
  assert.equal(summarize(history, soloSeat).totals.wins, 1);
  assert.equal(summarize(history, 0).totals.played, 0);
  assert.equal(summarize(history, -1).totals.played, 1);
});

const source = (index: number, count = 1): Source => ({ kind: "column", index, count });

test("the reserve shows waste in Klondike and four cells in FreeCell", () => {
  const drawn = turnStock(startPatience("solitaire"));
  const piles = reservePiles(drawn);
  assert.equal(piles.length, 5);
  assert.equal(piles[0]?.pile.kind, "waste");
  assert.equal(piles[0]?.card, drawn.waste.at(-1));
  assert.equal(piles[1]?.title, "Clubs foundation");

  const free = startPatience("freecell");
  free.cells[2] = 4;
  const reserve = reservePiles(free);
  assert.equal(reserve.length, 8);
  assert.equal(reserve[2]?.title, "Free cell 3");
  assert.equal(reserve[2]?.card, 4);
  assert.equal(reserve[4]?.title, "Clubs foundation");
});

test("blocked moves explain the relevant foundation, column or capacity rule", () => {
  const state = startPatience("solitaire");
  const diamonds = { kind: "foundation", index: 1 } as const;
  assert.match(blockedMove(state, diamonds, 2), /one card at a time/);
  assert.match(blockedMove(state, diamonds, 1), /ace of diamonds/);
  state.foundations[1] = [25];
  assert.match(blockedMove(state, diamonds, 1), /by suit/);

  state.columns[1] = [];
  assert.match(blockedMove(state, column(1), 1), /king/);

  const free = startPatience("freecell");
  assert.match(blockedMove(free, column(0), 6), /Room to move 5 cards/);
});

test("Klondike stock recycles in the same order and table cards turn over after a legal move", () => {
  let s = startPatience("solitaire");
  assert.equal(s.stock.length, 24);

  const stock = s.stock;
  for (let n = 0; n < 25; n++) s = turnStock(s);

  assert.deepEqual(s.stock, stock);
  assert.deepEqual(s.waste, []);

  s.columns = [[24], [5, 10], [], [11], [3, 2]];
  s.hidden = [0, 1, 0, 0, 0];

  assert.equal(canPlace(s, source(1), source(2)), false);
  assert.equal(canPlace(s, source(1, 2), source(0)), false);
  assert.equal(canPlace(s, source(4, 2), source(0)), false);

  const moved = moveCards(s, source(1), source(0));
  assert.deepEqual(moved.columns[0], [24, 10]);
  assert.equal(moved.hidden[1], 0);
  assert.equal(s.hidden[1], 1);
  assert.equal(canPlace(s, source(3), source(2)), true);
});

test("FreeCell counts vacancies without using the destination twice", () => {
  const s = startPatience("freecell");
  assert.equal(new Set(s.columns.flat()).size, 52);

  s.columns = [[5, 17, 3], [19], [], [23], [24], [25], [26], [27]];
  s.cells = [null, 35, 36, 37];

  assert.equal(canPlace(s, source(0, 3), source(1)), true);
  assert.equal(canPlace(s, source(0, 3), source(2)), false);
  assert.equal(canPlace(s, source(0, 2), source(2)), true);

  const a = moveCards(s, source(0), { kind: "cell", index: 0 });
  assert.equal(a.cells[0], 3);
  assert.equal(canPlace(a, source(0), { kind: "cell", index: 0 }), false);
  assert.equal(canPlace(a, source(0, 2), source(2)), false);
  assert.equal(canPlace(a, source(0, 2), source(1)), true);
});

test("foundations require aces, matching suits and exact order, and Finish must clear every card", () => {
  const s = startPatience("freecell");
  s.columns = [[12, 0], [25], [38], [51]];

  assert.equal(moveCards(s, source(0), { kind: "foundation", index: 0 }), s);
  assert.equal(moveCards(s, source(1), { kind: "foundation", index: 0 }), s);
  assert.equal(finishPatience(s), s);

  s.columns = Array.from({ length: 4 }, (_, i) => [
    ...Array.from({ length: 12 }, (_, r) => i * 13 + 11 - r),
    i * 13 + 12,
  ]);

  const done = finishPatience(s);
  assert.equal(done.result, 1);
  assert.equal(done.moves, 52);
  assert.equal(new Set(done.foundations.flat()).size, 52);
  assert.equal(s.moves, 0);
});

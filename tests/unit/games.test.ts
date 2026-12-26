import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { botStep } from "../../lib/games/bots";
import { playLine, startLines, landing, choices, type Lines } from "../../app/games/lines/rules";
import { playChess, startChess } from "../../app/games/chess/rules";
import { playCheckers, startCheckers, movesFor } from "../../app/games/checkers/rules";
import { startDice, bank, roll, points, total } from "../../app/games/dice/rules";

test("Tic-Tac-Toe wins, draws and occupied squares", () => {
  const start = startLines("tic");
  const win = [0, 1, 4, 3, 8].reduce(playLine, start);

  assert.equal(win.result, 1);
  assert.deepEqual(win.line, [0, 4, 8]);
  assert.equal(playLine(win, 5), win);
  assert.equal([0, 1, 2, 4, 3, 5, 7, 6, 8].reduce(playLine, start).result, "draw");
  assert.equal(landing(playLine(start, 1), 1), -1);
});

test("Ace can hold a draw against every legal human Tic-Tac-Toe strategy", async () => {
  const visit = async (state: Lines) => {
    if (state.result) {
      assert.notEqual(state.result, 1);

      return;
    }

    if (state.turn === 2) {
      const next = await botStep(state, 5);
      assert.equal(next.turn, 1);

      await visit(next as Lines);
    } else for (const index of choices(state)) await visit(playLine(state, index));
  };

  await visit(startLines("tic"));
});

test("gravity, full column, diagonal, and the bot blocking a threat", async () => {
  const start = startLines("four");
  const full = [6, 6, 6, 6, 6, 6].reduce(playLine, start);

  assert.equal(landing(full, 6), -1);

  const diagonal = [0, 1, 1, 2, 3, 2, 2, 3, 4, 3, 3].reduce(playLine, start);
  assert.equal(diagonal.result, 1);

  assert.deepEqual(
    diagonal.line.sort((a, b) => a - b),
    [17, 23, 29, 35],
  );

  const threat = [0, 3, 0, 4, 0].reduce(playLine, start);
  const response = (await botStep(threat, 5)) as Lines;
  assert.equal(response.last, 14);
});

test("checkers requires captures, keeps jumping, then crowns and ends the turn", () => {
  const s = startCheckers();
  s.cells.fill(0);
  s.cells[40] = 1;
  s.cells[44] = 1;
  s.cells[33] = -1;
  s.cells[19] = -1;
  s.cells[21] = -1;
  const only = movesFor(s);

  assert.deepEqual(only, [{ from: 40, to: 26, capture: 33 }]);

  const next = playCheckers(s, only[0]!);
  assert.equal(next.turn, 1);
  assert.equal(next.forced, 26);

  const finished = playCheckers(next, movesFor(next)[0]!);
  assert.equal(finished.turn, 2);
  assert.equal(finished.cells[12], 1);

  const crown = startCheckers();
  crown.cells.fill(0);
  crown.cells[17] = 1;
  crown.cells[10] = -1;
  crown.cells[12] = -1;
  const crowned = playCheckers(crown, movesFor(crown)[0]!);

  assert.equal(crowned.turn, 2);
  assert.equal(crowned.cells[3], 2);
  assert.equal(crowned.cells[12], -1);
});

test("checkers computer completes a double jump", async () => {
  const s = startCheckers();
  s.turn = 2;
  s.cells.fill(0);
  s.cells[17] = -1;
  s.cells[26] = 1;
  s.cells[44] = 1;
  const next = await botStep(s, 4);

  assert.equal(next.result, 2);
  assert.equal(next.turn, 1);
});

test("chess rejects illegal moves and detects mate, castling, en passant and repetition", () => {
  const initial = startChess();
  assert.equal(playChess(initial, "e5"), initial);
  assert.equal(["f3", "e5", "g4", "Qh4#"].reduce(playChess, initial).result, 2);

  const castle = ["e4", "e5", "Nf3", "Nc6", "Bc4", "Nf6", "O-O"].reduce(playChess, initial);
  assert.equal(new Chess(castle.fen).get("g1")?.type, "k");

  const pass = ["e4", "a6", "e5", "d5", "exd6"].reduce(playChess, initial);
  assert.equal(new Chess(pass.fen).get("d5"), undefined);

  const cycle = ["Nf3", "Nf6", "Ng1", "Ng8"];
  assert.equal([...cycle, ...cycle].reduce(playChess, initial).result, "draw");
});

test("shortened chess and checkers searches still produce legal moves", async () => {
  const initial = startCheckers();
  const checkers = playCheckers(initial, movesFor(initial)[0]!);
  const response = await botStep(checkers, 5, 2);
  assert.ok(response.id === "checkers");
  const legal = movesFor(checkers).map((move) => playCheckers(checkers, move));
  assert.ok(legal.some((next) => next.positions.at(-1) === response.positions.at(-1)));

  const chess = playChess(startChess(), "e4");
  const reply = await botStep(chess, 5, 2);
  assert.ok(reply.id === "chess");
  assert.equal(reply.moves.length, 2);
  assert.deepEqual(playChess(chess, reply.moves[1]!), reply);
});

test("each bot plays a legal chess and checkers reply", async () => {
  const initial = startCheckers();

  for (let i = 0; i < 6; i++) {
    const a = await botStep(playCheckers(initial, movesFor(initial)[0]!), i);
    assert.equal(a.turn, 1);

    const b = await botStep(playChess(startChess(), "e4"), i);
    assert.equal(b.turn, 1);
  }
});

test("dice combinations, holds, three-roll limit and scoring once", () => {
  assert.equal(points([1, 1, 1, 2, 2])[8], 25);
  assert.equal(points([3, 3, 3, 3, 3])[10], 50);
  assert.equal(points([1, 2, 3, 4, 4])[9], 30);
  assert.equal(points([6, 5, 4, 3, 2])[9], 40);

  const s = roll(startDice());
  const next = roll(s, [true, false, false, false, false]);
  assert.equal(s.dice[0], next.dice[0]);

  const last = roll(next);
  assert.equal(roll(last), last);

  const one = bank(last, 11);
  assert.equal(total(one.scores[1]), total(last.dice));

  const two = roll(bank(roll(one), 11));
  assert.equal(bank(two, 11), two);
});

test("all six dice bots finish all 12 rounds", async () => {
  for (let i = 0; i < 6; i++) {
    let s = startDice();

    for (let row = 0; row < 12; row++) {
      s = bank(roll(s), row);
      let n = 0;

      while (s.turn === 2 && !s.result) {
        assert.ok(n++ < 4);

        const next = await botStep(s, i);
        assert.equal(next.id, "dice");

        s = next;
      }
    }

    assert.ok(s.result);
    assert.equal(s.scores[2].includes(null), false);
  }
});

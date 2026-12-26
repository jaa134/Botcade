import test from "node:test";
import assert from "node:assert/strict";
import { startReversi, reversiMoves, playReversi } from "../../app/games/reversi/rules";
import { startBoxes, boxMoves, playBoxes, sides } from "../../app/games/boxes/rules";
import { startMancala, mancalaMoves, playMancala, sowingPath } from "../../app/games/mancala/rules";
import { search } from "../../lib/games/search";
import { botStep } from "../../lib/games/bots";
import { bots, type Player } from "../../lib/games/types";
import { registry, type Match } from "../../lib/games";

test("the fallback caps lookahead without raising an easier bot's search depth", () => {
  function searchedDepth(depth: number, cap?: number) {
    let deepest = 0;

    search(
      startBoxes(),
      5,
      {
        moves: (state) => boxMoves(state).slice(0, 2),
        play: (state, edge) => {
          const next = playBoxes(state, edge);
          deepest = Math.max(deepest, next.edges.filter(Boolean).length);
          return next;
        },
        evaluate: () => 0,
        depth: () => depth,
      },
      cap,
    );

    return deepest;
  }

  assert.equal(searchedDepth(4), 4);
  assert.equal(searchedDepth(4, 2), 2);
  assert.equal(searchedDepth(1, 2), 1);
});

test("Reversi opens with four options and rejects moves across a row boundary", () => {
  const s = startReversi();
  assert.deepEqual(reversiMoves(s), [19, 26, 37, 44]);

  const next = playReversi(s, 19);
  assert.equal(next.cells[27], 1);
  assert.equal(s.cells[27], 2);
  assert.equal(playReversi(s, 27), s);

  s.cells.fill(0);
  s.cells[8] = 2;
  s.cells[9] = 1;

  assert.equal(playReversi(s, 7), s);
});

test("Reversi flips a ring of eight discs in one move", () => {
  const s = startReversi();
  s.cells.fill(0);

  for (const offset of [-9, -8, -7, -1, 1, 7, 8, 9]) {
    s.cells[27 + offset] = 2;
    s.cells[27 + 2 * offset] = 1;
  }

  const next = playReversi(s, 27);
  assert.equal(next.flipped.length, 8);
  assert.equal(next.result, 1);
});

test("Reversi passes automatically and finishes when neither player can move", () => {
  const s = startReversi();
  s.cells.fill(1);
  s.cells[1] = s.cells[6] = 2;
  s.cells[0] = s.cells[7] = s.cells[63] = 0;
  const first = playReversi(s, 0);

  assert.equal(first.passed, 2);
  assert.equal(first.turn, 1);
  assert.equal(first.result, null);

  const last = playReversi(first, 7);
  assert.equal(last.result, 1);
  assert.equal(last.cells[63], 0);
  assert.deepEqual(reversiMoves(last), []);
});

test("Kalah bonus turns and long sows skip the opposing store", () => {
  const s = startMancala();
  const next = playMancala(s, 2);

  assert.equal(next.turn, 1);
  assert.deepEqual(next.pits, [4, 4, 0, 5, 5, 5, 1, 4, 4, 4, 4, 4, 4, 0]);
  assert.equal(playMancala(next, 2), next);
  assert.equal(playMancala(next, 7), next);

  s.pits[5] = 15;

  assert.deepEqual(sowingPath(s, 5), [6, 7, 8, 9, 10, 11, 12, 0, 1, 2, 3, 4, 5, 6, 7]);

  s.turn = 2;
  s.pits[12] = 8;

  assert.deepEqual(sowingPath(s, 12), [13, 0, 1, 2, 3, 4, 5, 7]);
});

test("Kalah captures only opposite a nonempty pit and sweeps on the final move", () => {
  const s = startMancala();
  s.pits[4] = 0;
  const next = playMancala(s, 0);

  assert.equal(next.last?.captured, 5);
  assert.equal(next.pits[6], 5);
  assert.equal(next.pits[8], 0);
  assert.equal(next.pits[4], 0);

  s.pits[8] = 0;

  assert.equal(playMancala(s, 0).pits[4], 1);

  s.pits = [0, 0, 0, 0, 0, 1, 23, 1, 2, 0, 3, 4, 0, 14];
  const final = playMancala(s, 5);
  assert.equal(final.result, "draw");
  assert.deepEqual(final.pits, [0, 0, 0, 0, 0, 0, 24, 0, 0, 0, 0, 0, 0, 24]);
});

test("Dots and Boxes gives the same player both boxes on a shared edge and another turn", () => {
  const s = [0, 1, 4, 5, 20, 22].reduce(playBoxes, startBoxes());
  const next = playBoxes(s, 21);

  assert.deepEqual(next.completed, [0, 1]);
  assert.equal(next.turn, 1);
  assert.equal(next.owners[0], 1);
  assert.equal(next.owners[1], 1);
  assert.equal(playBoxes(next, 21), next);
  assert.equal(playBoxes(next, 40), next);
});

test("Ace takes an available corner, a bonus move and two linked boxes", async () => {
  const r = startReversi();
  r.turn = 2;
  r.cells[1] = 1;
  r.cells[2] = 2;
  const next = await botStep(r, 5);

  assert.ok(next.id === "reversi" && next.last === 0);

  const s = startMancala();
  s.turn = 2;

  // Going from pit 12 gives a second move from 11, capturing the six opposite stones to win.
  s.pits = [6, 0, 0, 0, 0, 0, 20, 0, 0, 0, 0, 1, 1, 20];
  const m = await botStep(s, 5);

  assert.ok(m.id === "mancala" && m.turn === 2);
  assert.equal((await botStep(m, 5)).result, 2);

  const b = [0, 1, 4, 5, 20, 22, 39].reduce(playBoxes, startBoxes());
  const reply = await botStep(b, 5);
  assert.ok(reply.id === "boxes" && reply.completed.length === 2);
});

function successors(s: Match) {
  switch (s.id) {
    case "reversi":
      return reversiMoves(s).map((m) => playReversi(s, m));
    case "mancala":
      return mancalaMoves(s).map((m) => playMancala(s, m));
    case "boxes":
      return boxMoves(s).map((m) => playBoxes(s, m));
    default:
      throw new Error("Unexpected game");
  }
}

for (const id of ["reversi", "mancala", "boxes"] as const) {
  test(id + " plays complete legal games with all six bots", async () => {
    for (const b of bots) {
      let s: Match = (await registry[id].load()).start();
      let n = 0;

      while (!s.result) {
        const legal: Match[] = successors(s);
        assert.ok(legal.length > 0);

        const reply: Match = s.turn === 2 ? await botStep(s, b.skill) : legal[(n * 7 + 3) % legal.length]!;
        assert.ok(legal.some((move) => JSON.stringify(move) === JSON.stringify(reply)));

        if (reply.id === "mancala")
          assert.equal(
            reply.pits.reduce((a, b) => a + b, 0),
            48,
          );

        if (reply.id === "boxes") {
          sides.forEach((box, i) =>
            assert.equal(
              !!reply.owners[i],
              box.every((e) => reply.edges[e]),
            ),
          );
        }

        s = reply;

        assert.ok(++n < 200);
      }

      const scores: number[] = [];

      for (const p of [1, 2] as Player[]) {
        if (s.id === "mancala") scores.push(s.pits[p === 1 ? 6 : 13]!);
        if (s.id === "boxes") scores.push(s.owners.filter((o) => o === p).length);
        if (s.id === "reversi") scores.push(s.cells.filter((c) => c === p).length);
      }

      assert.equal(s.result, scores[0] === scores[1] ? "draw" : scores[0]! > scores[1]! ? 1 : 2);

      if (s.id === "boxes") assert.equal(n, 40);
      if (s.id === "mancala") assert.equal(scores[0]! + scores[1]!, 48);
    }
  });
}

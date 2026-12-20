import assert from "node:assert/strict";
import test from "node:test";
import { competitiveGames } from "../../lib/catalog";
import { newProfile, readProfile, savedBot, summarize, toggleFavorite, type RecordEntry } from "../../lib/profile";
import { startLines } from "../../lib/games/lines";

test("two players never share default saves, favorites or history", () => {
  const first = newProfile();
  const second = newProfile();
  toggleFavorite(first, "chess");
  first.saves["tic-0"] = { state: startLines("tic"), bot: 0 };
  first.history.push({ id: "tic", bot: 0, result: 1 });
  assert.deepEqual(first.favorites, ["chess"]);
  assert.equal(savedBot(first, "tic"), 0);
  assert.deepEqual(second.favorites, []);
  assert.deepEqual(second.saves, {});
  assert.deepEqual(second.history, []);
  toggleFavorite(first, "chess");
  assert.deepEqual(first.favorites, []);
});

test("restoring an older profile fills missing preferences and retains false settings", () => {
  const restored = readProfile(JSON.stringify({ name: "  Sky ", sound: false, favorites: ["tic", "tic", "retired"] }));
  assert.deepEqual(restored, { ...newProfile(), name: "Sky", sound: false, favorites: ["tic"] });
});

test("unknown games, completed saves and mismatched opponents do not hide valid saves", () => {
  const state = startLines("tic");
  const valid = { state, bot: 0 };
  const restored = readProfile(
    JSON.stringify({
      history: [
        null,
        { id: "old", bot: 0, result: 1 },
        { id: "tic", bot: 10, result: 1 },
        { id: "tic", bot: 0, result: "draw" },
      ],
      saves: {
        "tic-0": valid,
        "four-0": valid,
        "tic-1": valid,
        "tic-2": { bot: 2, state: { ...state, result: 1 } },
        nothing: null,
      },
    }),
  );
  assert.deepEqual(restored.saves, { "tic-0": valid });
  assert.deepEqual(restored.history, [{ id: "tic", bot: 0, result: "draw" }]);
});

test("stats count results per game and filter by a bot whose index may be zero", () => {
  const records: RecordEntry[] = [
    { id: "tic", bot: 0, result: 1 },
    { id: "tic", bot: 0, result: 2 },
    { id: "tic", bot: 1, result: 1 },
    { id: "four", bot: 0, result: "draw" },
  ];
  const all = summarize(records, -1);
  assert.deepEqual(all.totals, { played: 4, wins: 2, losses: 1, draws: 1 });
  const pip = summarize(records, 0);
  assert.deepEqual(pip.totals, { played: 3, wins: 1, losses: 1, draws: 1 });
  assert.deepEqual(
    pip.rows.map((g) => g.id),
    competitiveGames.map((g) => g.id),
  );
  assert.equal(pip.rows.find((g) => g.id === "four")?.draws, 1);
  assert.equal(pip.rows.find((g) => g.id === "tic")?.played, 2);
  assert.equal(summarize(records, 5).totals.played, 0);
});

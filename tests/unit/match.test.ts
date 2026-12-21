import assert from "node:assert/strict";
import test from "node:test";
import { reactive } from "vue";
import { useMatch } from "../../app/composables/useMatch";
import { games, isSolo } from "../../lib/catalog";
import { newProfile, readProfile, isSave, soloSeat, pairing } from "../../lib/profile";
import { registry } from "../../lib/games";
import { playLine, startLines } from "../../app/games/lines/rules";
import { movesFor, playCheckers, startCheckers } from "../../app/games/checkers/rules";
import { playBoxes, startBoxes } from "../../app/games/boxes/rules";
import { startMancala, playMancala } from "../../app/games/mancala/rules";
import { matchInfo } from "../../lib/matchInfo";

test("every catalog entry starts the right game with a status and an instruction", async () => {
  assert.equal(new Set(games.map((g) => g.id)).size, games.length);

  for (const game of games) {
    const rules = await registry[game.id].load();
    const state = rules.start();

    assert.equal(state.id, game.id);

    const bot = isSolo(game.id) ? soloSeat : 2;
    const key = pairing(game.id, bot);
    assert.ok(isSave(key, { bot, state }), game.id + " can be restored");

    assert.equal(
      isSave(key, { bot, state: { id: game.id, turn: 1, result: null } }),
      false,
      game.id + " needs its own board or hand",
    );

    const info = matchInfo(state, 0, rules.prompt(state, 0));
    assert.ok(info.status && info.message, game.id);
    assert.equal(state.result, null);
  }
});

test("random starting layouts are saved before any move and survive a JSON round trip", async () => {
  const profile = newProfile();
  const session = useMatch(profile);

  for (const game of games) session.open(game.id, 2, await registry[game.id].load());
  const restored = reactive(readProfile(JSON.stringify(profile)));
  const loaded = useMatch(restored);

  assert.deepEqual(Object.keys(restored.saves).sort(), [
    "blackjack-2",
    "dominoes-2",
    "eights-2",
    "euchre-2",
    "fleet-2",
    "freecell",
    "gin-2",
    "hearts-2",
    "ohhell-2",
    "president-2",
    "solitaire",
  ]);

  for (const [key, save] of Object.entries(profile.saves)) {
    loaded.open(save.state.id, 2, await registry[save.state.id].load());
    assert.equal(loaded.key.value, key);
    assert.notEqual(loaded.match.value, restored.saves[key]?.state);
    assert.deepEqual(structuredClone(loaded.match.value), save.state);
    assert.equal(loaded.undoAvailable.value, false);
  }
});

test("an illegal, duplicate or unrelated move cannot create a save or an undo", async () => {
  const profile = newProfile();
  const game = useMatch(profile);

  game.open("tic", 0, await registry["tic"].load());

  assert.equal(game.commit(game.match.value!), false);
  assert.equal(game.commit(startLines("four")), false);
  assert.equal(game.undoAvailable.value, false);
  assert.deepEqual(profile.saves, {});
});

test("undo rewinds a whole forced jump chain to the human decision", async () => {
  const state = startCheckers();
  state.cells.fill(0);
  state.cells[40] = 1;
  for (const index of [33, 19, 21]) state.cells[index] = -1;
  const profile = newProfile();
  profile.saves["checkers-2"] = { state, bot: 2 };
  const game = useMatch(profile);
  game.open("checkers", 2, await registry["checkers"].load());
  const halfway = playCheckers(state, movesFor(state)[0]!);
  const end = playCheckers(halfway, movesFor(halfway)[0]!);

  assert.equal(matchInfo(halfway, 2).status, "Jump again");

  game.commit(halfway);
  game.commit(end);
  game.undo();

  assert.deepEqual(game.match.value, state);
  assert.deepEqual(profile.saves["checkers-2"].state, state);
  assert.equal(game.undoAvailable.value, false);
});

test("Mancala bonus turns are separate decisions and the marker counts the store", async () => {
  const game = useMatch(newProfile());
  game.open("mancala", 1, await registry["mancala"].load());
  const bonus = playMancala(startMancala(), 2);
  const info = matchInfo(bonus, 1);

  assert.equal(info.status, "Bonus turn");
  assert.deepEqual(info.score?.labels, ["1 stone", "0 stones"]);

  game.commit(bonus);
  game.commit(playMancala(bonus, 0));
  game.undo();

  assert.deepEqual(game.match.value, bonus);

  game.undo();

  assert.deepEqual(game.match.value, startMancala());
});

test("closing both adjacent boxes credits the same player and prompts an extra move", () => {
  const state = startBoxes();
  for (const edge of [0, 1, 4, 5, 20, 22]) state.edges[edge] = 2;
  const next = playBoxes(state, 21);
  const info = matchInfo(next, 0);

  assert.deepEqual(info.score?.labels, ["2 boxes", "0 boxes"]);
  assert.equal(info.status, "Draw again");
  assert.equal(info.message, "You claimed two boxes!");
});

test("finishing, duplicate callbacks and restart record only one result and protect the other save", async () => {
  const profile = newProfile();
  const session = useMatch(profile);

  session.open("tic", 0, await registry["tic"].load());
  const pip = playLine(startLines("tic"), 1);
  session.commit(pip);
  session.open("tic", 1, await registry["tic"].load());
  let state = startLines("tic");

  for (const index of [0, 1, 4, 3, 8]) {
    state = playLine(state, index);
    assert.equal(session.commit(state), true);
  }

  assert.equal(session.commit({ ...state }), false);

  session.undo();

  assert.equal(session.match.value?.result, 1);
  assert.deepEqual(profile.history, [{ id: "tic", bot: 1, result: 1 }]);
  assert.equal(profile.saves["tic-1"], undefined);

  session.restart();

  assert.deepEqual(session.match.value, startLines("tic"));
  assert.equal(profile.history.length, 1);

  session.open("tic", 0, await registry["tic"].load());

  assert.deepEqual(session.match.value, pip);
  assert.equal(session.undoAvailable.value, false);
});

test("opening Chess discards an impossible move history without changing the other opponent", async () => {
  const profile = newProfile();
  const rules = await registry.chess.load();
  const opening = rules.start();

  profile.saves["chess-0"] = { bot: 0, state: opening };
  profile.saves["chess-1"] = { bot: 1, state: { ...opening, moves: ["Qh8"] } };
  const session = useMatch(profile);
  session.open("chess", 1, rules);

  assert.deepEqual(session.match.value, opening);
  assert.equal(profile.saves["chess-1"], undefined);
  assert.deepEqual(profile.saves["chess-0"].state, opening);
});

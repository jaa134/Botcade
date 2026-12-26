import assert from "node:assert/strict";
import test from "node:test";
import { reactive } from "vue";
import { useMatch } from "../../app/composables/useMatch";
import { playLine, startLines } from "../../app/games/lines/rules";
import { presidentPlay, startPresident } from "../../app/games/president/rules";
import { competitiveGames } from "../../lib/catalog";
import { gameplaySpeeds, turnDelay } from "../../lib/gameplay";
import { registry } from "../../lib/games";
import { botStep } from "../../lib/games/bots";
import { newProfile, readProfile } from "../../lib/profile";

test("existing and malformed preferences default to normal speed", () => {
  for (const gameplaySpeed of [undefined, null, 0, "turbo", ["fast"]]) {
    assert.equal(readProfile(JSON.stringify({ gameplaySpeed })).gameplaySpeed, "normal");
  }

  for (const gameplaySpeed of gameplaySpeeds) {
    assert.equal(readProfile(JSON.stringify({ gameplaySpeed })).gameplaySpeed, gameplaySpeed);
  }
});

for (const game of competitiveGames) {
  test(game.title + " respects all three gameplay speeds", async () => {
    const state = (await registry[game.id].load()).start();
    assert.ok(turnDelay(state, "fast") > 0);
    assert.ok(turnDelay(state, "fast") < turnDelay(state, "normal"));
    assert.ok(turnDelay(state, "normal") < turnDelay(state, "slow"));

    for (const speed of gameplaySpeeds) {
      if (game.category === "Cards") assert.ok(turnDelay(state, speed) > turnDelay(startLines("tic"), speed));

      if (state.id === "ohhell" || state.id === "hearts" || state.id === "euchre") {
        assert.ok(turnDelay({ ...state, turn: 2, phase: "collect" }, speed) > turnDelay(state, speed));
      }
    }
  });
}

test("President keeps a worker-safe pile and history when the table clears a reactive selection", () => {
  const state = startPresident();
  const selection = reactive([1]);
  const opening = presidentPlay(state, selection);

  selection.length = 0;

  assert.deepEqual(opening.pile, [1]);
  assert.deepEqual(opening.last?.cards, [1]);
  assert.deepEqual(structuredClone(opening), opening);
});

test("a nested reactive move can be sent to the bot and reopened without a reload", async () => {
  const session = useMatch(reactive(newProfile()));
  const rules = await registry.tic.load();
  session.open("tic", 2, rules);

  const move = playLine(startLines("tic"), 4);
  const selection = reactive(move.cells.slice());
  session.commit({ ...move, cells: selection });
  selection[4] = 0;

  const sent = structuredClone(session.match.value!);
  assert.deepEqual(sent, move);

  session.open("tic", 2, rules);
  assert.deepEqual(session.match.value, move);
  assert.equal(session.commit(await botStep(sent, 2)), true);
  assert.equal(session.match.value?.turn, 1);
});

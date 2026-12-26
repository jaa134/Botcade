import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { setImmediate } from "node:timers/promises";
import { scheduleBotTurn } from "../../app/bots/turn";
import { playLine, startLines } from "../../app/games/lines/rules";
import { registry, type Match } from "../../lib/games";

const opening = playLine(startLines("tic"), 4);
const reply = playLine(opening, 0);

function startTurn(t: TestContext, recover = async () => reply) {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let elapsed = 0;
  t.mock.method(performance, "now", () => elapsed);

  function advance(ms: number) {
    elapsed += ms;
    t.mock.timers.tick(ms);
  }

  const terminated = t.mock.fn();
  const posted = t.mock.fn();
  let respond: (data: Match | null) => void;

  class TestWorker {
    onmessage?: (event: { data: Match | null }) => void;
    terminate = terminated;

    postMessage(request: unknown) {
      posted(request);
      respond = (data) => this.onmessage?.({ data });
    }
  }

  const originalWorker = Object.getOwnPropertyDescriptor(globalThis, "Worker");
  const originalBot = registry.tic.bot;
  const fallback = t.mock.fn(recover);

  Object.defineProperty(globalThis, "Worker", { value: TestWorker, configurable: true });
  registry.tic.bot = fallback;

  t.after(() => {
    if (originalWorker) Object.defineProperty(globalThis, "Worker", originalWorker);
    else Reflect.deleteProperty(globalThis, "Worker");
    registry.tic.bot = originalBot;
  });

  const commit = t.mock.fn();
  const fail = t.mock.fn();
  const cancel = scheduleBotTurn(opening, 5, "normal", commit, fail);

  return { advance, cancel, commit, fail, fallback, posted, terminated, send: (data: Match | null) => respond(data) };
}

test("a worker gets the full skill and its calculation counts toward the thinking delay", async (t) => {
  const turn = startTurn(t);
  assert.deepEqual(turn.posted.mock.calls[0]?.arguments, [{ state: opening, skill: 5 }]);

  turn.advance(600);
  turn.send(reply);
  await setImmediate();
  assert.equal(turn.terminated.mock.callCount(), 1);

  turn.advance(399);
  assert.equal(turn.commit.mock.callCount(), 0);
  turn.advance(1);
  assert.deepEqual(turn.commit.mock.calls[0]?.arguments, [reply]);
  assert.equal(turn.fallback.mock.callCount(), 0);
  assert.equal(turn.fail.mock.callCount(), 0);
});

test("cancelling an active worker discards even a late reply without starting recovery", async (t) => {
  const turn = startTurn(t);
  turn.cancel();
  turn.send(reply);
  await setImmediate();
  turn.advance(30_000);

  assert.equal(turn.terminated.mock.callCount(), 1);
  assert.equal(turn.fallback.mock.callCount(), 0);
  assert.equal(turn.commit.mock.callCount(), 0);
  assert.equal(turn.fail.mock.callCount(), 0);
});

test("cancelling during the remaining delay discards a completed move", async (t) => {
  const turn = startTurn(t);
  turn.send(reply);
  await setImmediate();
  turn.advance(500);
  turn.cancel();
  turn.advance(1000);

  assert.equal(turn.commit.mock.callCount(), 0);
  assert.equal(turn.fail.mock.callCount(), 0);
});

test("a silent worker recovers once with limited search and ignores the late worker answer", async (t) => {
  const turn = startTurn(t);
  turn.advance(15_000);
  await setImmediate();
  assert.equal(turn.terminated.mock.callCount(), 1);
  assert.deepEqual(turn.fallback.mock.calls[0]?.arguments, [opening, 5, 2]);

  turn.advance(1);
  assert.deepEqual(turn.commit.mock.calls[0]?.arguments, [reply]);
  turn.send(playLine(opening, 1));
  await setImmediate();
  turn.advance(30_000);

  assert.equal(turn.fallback.mock.callCount(), 1);
  assert.equal(turn.commit.mock.callCount(), 1);
  assert.equal(turn.fail.mock.callCount(), 0);
});

test("an answer from the wrong game triggers recovery at the original pace", async (t) => {
  const turn = startTurn(t);
  turn.send(startLines("four"));
  await setImmediate();
  turn.advance(999);
  assert.equal(turn.commit.mock.callCount(), 0);

  turn.advance(1);
  assert.deepEqual(turn.commit.mock.calls[0]?.arguments, [reply]);
  assert.equal(turn.fallback.mock.callCount(), 1);
});

test("a recovery that cannot advance the position pauses the bot once", async (t) => {
  const turn = startTurn(t, async () => opening);
  turn.send(null);
  await setImmediate();
  turn.advance(30_000);

  assert.equal(turn.fallback.mock.callCount(), 1);
  assert.equal(turn.commit.mock.callCount(), 0);
  assert.equal(turn.fail.mock.callCount(), 1);
});

test("cancelling while the fallback is loading prevents a stale move or error", async (t) => {
  const recovery = Promise.withResolvers<typeof reply>();
  const turn = startTurn(t, () => recovery.promise);
  turn.send(null);
  await setImmediate();
  assert.equal(turn.fallback.mock.callCount(), 1);

  turn.cancel();
  recovery.resolve(reply);
  await setImmediate();
  turn.advance(30_000);

  assert.equal(turn.commit.mock.callCount(), 0);
  assert.equal(turn.fail.mock.callCount(), 0);
});

test("a stalled fallback times out and cannot commit when it eventually resolves", async (t) => {
  const recovery = Promise.withResolvers<typeof reply>();
  const turn = startTurn(t, () => recovery.promise);
  turn.send(null);
  await setImmediate();
  turn.advance(15_000);
  await setImmediate();
  assert.equal(turn.fail.mock.callCount(), 1);

  recovery.resolve(reply);
  await setImmediate();
  turn.advance(1000);
  assert.equal(turn.commit.mock.callCount(), 0);
});

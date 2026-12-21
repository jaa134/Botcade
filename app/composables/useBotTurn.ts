import type { Opponent } from "../../lib/profile";
import type { Match } from "../../lib/games";

const workerTimeout = 15_000;

function thinkingTime(state: Match) {
  switch (state.id) {
    case "blackjack":
      return 750;
    case "president":
      return 720;
    case "ohhell":
    case "hearts":
    case "euchre":
      if (state.phase === "collect") return 1350;
      return state.phase === "play" ? 540 : 840;
    case "dice":
      return 650;
    case "mancala":
      return 880;
    case "reversi":
      return 630;
    default:
      return 470;
  }
}

export function useBotTurn(
  match: Ref<Match | undefined>,
  skill: Ref<Opponent>,
  paused: () => boolean,
  commit: (state: Match) => void,
) {
  const failed = ref(false);
  const retries = ref(0);

  watch([match, skill, paused, retries], ([state, opponent, stopped], _, cleanup) => {
    failed.value = false;
    if (stopped || !state || state.turn !== 2 || state.result) return;

    let worker: Worker | undefined;
    let timer: number | undefined;

    function stop() {
      clearTimeout(timer);
      worker?.terminate();
    }

    function fail() {
      stop();
      failed.value = true;
    }

    // A navigation, undo or modal cancels both computation and a queued reply.
    cleanup(stop);

    try {
      worker = new Worker(new URL("../bot.worker.ts", import.meta.url), { type: "module" });
      timer = window.setTimeout(fail, workerTimeout);
      worker.onerror = fail;

      worker.onmessage = ({ data }: MessageEvent<Match | null>) => {
        stop();

        if (!data || data.id !== state.id) {
          failed.value = true;
          return;
        }

        timer = window.setTimeout(() => commit(data), thinkingTime(state));
      };

      worker.postMessage({ state: toRaw(state), skill: opponent });
    } catch {
      fail();
    }
  });

  return { botError: failed, retry: () => retries.value++ };
}

import type { Opponent } from "../../lib/profile";
import type { Match } from "../../lib/games";
import type { GameplaySpeed } from "../../lib/gameplay";
import { scheduleBotTurn } from "../bots/turn";

export function useBotTurn(
  match: Ref<Match | undefined>,
  skill: Ref<Opponent>,
  speed: () => GameplaySpeed,
  paused: () => boolean,
  commit: (state: Match) => void,
) {
  const botError = ref(false);
  const botActive = ref(false);
  const retries = ref(0);

  function fail() {
    botActive.value = false;
    botError.value = true;
  }

  watch([match, skill, speed, paused, retries], ([state, opponent, pace, stopped], _, cleanup) => {
    botError.value = false;
    if (stopped || !state || state.turn !== 2 || state.result) return;

    botActive.value = true;
    const cancel = scheduleBotTurn(state, opponent, pace, commit, fail);

    cleanup(() => {
      cancel();
      botActive.value = false;
    });
  });

  return { botError, botActive, retry: () => retries.value++ };
}

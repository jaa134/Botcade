import { computed, ref, shallowRef, toRaw } from "vue";
import { start, type Match } from "../../lib/games";
import { gameById, isSolo } from "../../lib/catalog";
import type { GameId } from "../../lib/games/types";
import { pairing, soloSeat, type Profile } from "../../lib/profile";

const undoLimit = 30;

export function useMatch(profile: Profile) {
  const match = shallowRef<Match>(start("checkers"));
  const skill = ref(2);
  const previous = shallowRef<Match[]>([]);
  const key = computed(() => pairing(match.value.id, skill.value));
  const undoAvailable = computed(() => previous.value.length > 0 && !match.value.result);

  function save() {
    profile.saves[key.value] = { state: match.value, bot: skill.value };
  }

  function clearSave() {
    const { [key.value]: _current, ...otherSaves } = profile.saves;
    profile.saves = otherSaves;
  }

  function open(id: GameId, opponent: number) {
    skill.value = isSolo(id) ? soloSeat : opponent;
    previous.value = [];
    const saved = profile.saves[pairing(id, skill.value)];
    // The worker needs a plain structured-cloneable state, including after a reload.
    match.value = saved ? structuredClone(toRaw(saved.state)) : start(id);
    if (!saved && gameById(id).saveOpening) save();
  }

  function restart() {
    clearSave();
    open(match.value.id, skill.value);
  }

  function commit(state: Match) {
    const old = match.value;
    if (old.result || state === old || state.id !== old.id) return false;
    // A forced sequence of jumps is one decision for Undo.
    const continuingJump = old.id === "checkers" && old.forced !== null;
    if (old.turn === 1 && gameById(old.id).canUndo && !continuingJump) {
      previous.value = [...previous.value, old].slice(-undoLimit);
    }
    match.value = state;
    if (state.result) {
      clearSave();
      profile.history.push({ id: state.id, bot: skill.value, result: state.result });
    } else save();
    return true;
  }

  function undo() {
    if (!undoAvailable.value) return;
    match.value = previous.value.at(-1)!;
    previous.value = previous.value.slice(0, -1);
    save();
  }

  return { match, skill, key, undoAvailable, open, restart, commit, undo };
}

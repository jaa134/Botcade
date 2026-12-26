import { matchInfo } from "../../lib/matchInfo";
import { computed, ref, shallowRef } from "vue";
import type { GameRules, Match } from "../../lib/games";
import { gameById, isSolo } from "../../lib/catalog";
import type { GameId } from "../../lib/games/types";
import { pairing, removeSave, soloSeat, type Profile, type Opponent } from "../../lib/profile";

const undoLimit = 30;

// Match saves are JSON data. A shallow Vue unwrap leaves nested selections
// reactive, which prevents the browser from sending the move to a worker.
function snapshot(state: Match): Match {
  return JSON.parse(JSON.stringify(state));
}

export function useMatch(profile: Profile) {
  const match = shallowRef<Match>();
  let activeRules: GameRules | undefined;
  const skill = ref<Opponent>(2);

  const info = computed(() => {
    const state = match.value;
    return state && matchInfo(state, skill.value, activeRules?.prompt(state, skill.value));
  });

  const previous = shallowRef<Match[]>([]);
  const key = computed(() => (match.value ? pairing(match.value.id, skill.value) : ""));
  const undoAvailable = computed(() => previous.value.length > 0 && !match.value?.result);

  function save() {
    if (match.value) profile.saves[key.value] = { state: match.value, bot: skill.value };
  }

  function clearSave() {
    removeSave(profile, key.value);
  }

  function open(id: GameId, opponent: Opponent, rules: GameRules) {
    activeRules = rules;
    skill.value = isSolo(id) ? soloSeat : opponent;
    previous.value = [];

    const pair = pairing(id, skill.value);
    const saved = profile.saves[pair];

    if (saved && !rules.canResume(saved.state)) removeSave(profile, pair);
    const resume = profile.saves[pair];

    match.value = resume ? snapshot(resume.state) : rules.start();
    if (!resume && gameById(id).saveOpening) save();
  }

  function restart() {
    if (!match.value || !activeRules) return;

    clearSave();
    open(match.value.id, skill.value, activeRules);
  }

  function commit(state: Match) {
    const old = match.value;
    if (!old || old.result || state === old || state.id !== old.id) return false;

    // A forced sequence of jumps is one decision for Undo.
    const continuingJump = old.id === "checkers" && old.forced !== null;

    if (old.turn === 1 && gameById(old.id).canUndo && !continuingJump) {
      previous.value = [...previous.value, old].slice(-undoLimit);
    }

    match.value = old.turn === 1 && state.turn === 2 ? snapshot(state) : state;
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

  return { match, info, skill, key, undoAvailable, open, restart, commit, undo };
}

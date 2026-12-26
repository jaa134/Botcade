<script setup lang="ts">
  import { Dices, LockKeyhole } from "@lucide/vue";
  import { bank, combos, descriptions, points, roll, total, type Dice } from "./rules";

  const props = defineProps<{ state: Dice; name: string }>();
  const emit = defineEmits<{ change: [state: Dice] }>();

  const human = computed(() => props.state.turn === 1 && !props.state.result);
  const held = computed(() => props.state.kept.filter(Boolean).length);
  const scores = computed(() => points(props.state.dice));

  const pips = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

  const shownDice = computed(() => {
    const { dice, result, last } = props.state;
    if (dice.length) return dice;
    if (result && last) return last.dice;
    return [0, 0, 0, 0, 0];
  });

  const instruction = computed(() => {
    const { rolls, result } = props.state;
    if (result) return "Final scores";
    if (!human.value) return props.name + (rolls === 3 ? " is choosing a score." : " is rolling.");

    if (!rolls) return "Roll up to three times. Each row can score once.";
    if (rolls === 3) return "Choose a row. Even a zero fills it for the game.";
    if (held.value === 5) return "All held. Release a die or choose a score.";

    return held.value + " held · Tap dice to keep them or a row to bank its score.";
  });

  function hold(index: number) {
    const kept = props.state.kept.slice();
    kept[index] = !kept[index];
    emit("change", { ...props.state, kept });
  }
</script>

<template>
  <div class="surface dice-table">
    <div class="roll-bar">
      <div class="hand">
        <button
          v-for="(n, i) in shownDice"
          :key="i + '-' + state.rolls"
          class="die"
          :aria-label="'Die ' + (i + 1) + ', ' + n"
          :aria-pressed="state.kept[i]"
          :disabled="!human || !n || state.rolls === 3"
          @click="hold(i)"
        >
          <i
            v-for="(_, j) in 9"
            :key="j"
            :class="{ pip: pips[n]?.includes(j) }"
          />
          <LockKeyhole v-if="state.kept[i]" />
        </button>
      </div>

      <button
        v-if="!state.result"
        class="primary"
        :disabled="!human || state.rolls === 3 || state.kept.every(Boolean)"
        @click="emit('change', roll(state))"
      >
        <Dices />{{ state.rolls ? "Roll again" : "Roll dice" }} · {{ 3 - state.rolls }}
      </button>
    </div>

    <p>{{ instruction }}</p>

    <div
      class="score-rows"
      data-play-controls
    >
      <div>
        <strong>Scorecard</strong>
        <b>You</b>
        <b>{{ name }}</b>
      </div>

      <button
        v-for="(combo, i) in combos"
        :key="combo"
        :disabled="!human || !state.rolls || state.scores[1][i] !== null"
        :class="{ offered: human && state.rolls && state.scores[1][i] === null }"
        @click="emit('change', bank(state, i))"
      >
        <span>
          {{ combo }} <small v-if="i > 5">{{ descriptions[i] }}</small>
        </span>

        <b :class="{ banked: state.last?.player === 1 && state.last.combo === i }">
          {{ state.scores[1][i] ?? (human && state.rolls ? scores[i] : "—") }}
        </b>

        <b :class="{ banked: state.last?.player === 2 && state.last.combo === i }">
          {{ state.scores[2][i] ?? "—" }}
        </b>
      </button>

      <div>
        <strong>Total</strong>
        <b>{{ total(state.scores[1]) }}</b>
        <b>{{ total(state.scores[2]) }}</b>
      </div>
    </div>
  </div>
</template>

<style scoped>
  .score-rows button b.banked {
    background: #ffefb9;
    color: #624016;
    border-radius: 7px;
  }
</style>

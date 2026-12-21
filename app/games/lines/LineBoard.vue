<script setup lang="ts">
  import { vBoardNavigation } from "~/directives/boardNavigation";
  import { Circle, X } from "@lucide/vue";
  import { landing, playLine, type Lines } from "./rules";

  const props = defineProps<{ state: Lines; name: string }>();
  const emit = defineEmits<{ change: [state: Lines] }>();

  const hover = ref(-1);

  const human = computed(() => !props.state.result && props.state.turn === 1);

  watch(
    () => props.state,
    () => {
      hover.value = -1;
    },
  );

  const note = computed(() => {
    const s = props.state;
    if (s.result) return s.line.length ? "The highlighted spaces form the winning line." : "Every space is filled.";

    if (s.last < 0)
      return s.id === "tic"
        ? "Three across, down or diagonally wins."
        : "Pick anywhere in a column. Discs fall to the lowest open space.";

    const last = s.turn === 1 ? props.name : "You";
    if (s.id === "four")
      return last + " dropped " + (s.turn === 1 ? "yellow" : "coral") + " in column " + ((s.last % 7) + 1) + ".";

    const square = [
      "top left",
      "top center",
      "top right",
      "middle left",
      "center",
      "middle right",
      "bottom left",
      "bottom center",
      "bottom right",
    ][s.last];

    return last + " played " + (s.turn === 1 ? "O" : "X") + " · " + square;
  });

  function select(index: number) {
    if (human.value && landing(props.state, index) >= 0) {
      emit("change", playLine(props.state, index));
    }
  }
</script>

<template>
  <div
    v-board-navigation
    class="board"
    role="group"
    :aria-label="state.id === 'tic' ? 'Tic-Tac-Toe board' : 'Four in a Row board'"
    :class="state.id"
    @mouseleave="hover = -1"
  >
    <button
      v-for="(v, i) in state.cells"
      :key="i"
      :aria-label="
        state.id === 'tic'
          ? 'Square ' + (i + 1) + ' ' + ['empty', 'X', 'O'][v]
          : 'Column ' + ((i % 7) + 1) + ' row ' + (Math.floor(i / 7) + 1) + ' ' + ['empty', 'coral', 'yellow'][v]
      "
      :disabled="!human || landing(state, i) === -1"
      :class="{ winner: state.line.includes(i), recent: state.last === i, preview: hover === i }"
      @click="select(i)"
      @focus="hover = landing(state, i)"
      @blur="hover = -1"
      @mouseenter="hover = landing(state, i)"
    >
      <template v-if="state.id === 'tic'"><X v-if="v === 1" /><Circle v-else-if="v === 2" /></template>
      <span
        v-else
        :class="['disc', 'p' + v]"
      />
    </button>
  </div>

  <p class="board-note">{{ note }}</p>
</template>

<style scoped>
  .four .recent:not(.winner) .disc {
    box-shadow: inset 0 0 0 3px #ffffffc9;
  }

  .tic .recent:not(.winner) {
    background: #fff5c9;
  }
</style>

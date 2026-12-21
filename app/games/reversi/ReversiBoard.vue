<script setup lang="ts">
  import { vBoardNavigation } from "~/directives/boardNavigation";
  import { playReversi, reversiMoves, type Reversi } from "./rules";

  const props = defineProps<{ state: Reversi; hints: boolean }>();
  const emit = defineEmits<{ change: [state: Reversi] }>();

  const legal = computed(() => new Set(props.state.turn === 1 ? reversiMoves(props.state) : []));
  const hover = ref(-1);

  const preview = computed(() =>
    props.hints && legal.value.has(hover.value) ? playReversi(props.state, hover.value).flipped : [],
  );

  const note = computed(() => {
    if (preview.value.length)
      return "This move flips " + preview.value.length + (preview.value.length === 1 ? " disc." : " discs.");
    if (props.state.turn !== 1) return "White is choosing a move.";

    const n = legal.value.size;

    return (
      n +
      (n === 1 ? " legal move" : " legal moves") +
      (props.hints ? " · Dots mark playable squares." : " · Trap white discs in a line.")
    );
  });

  function label(i: number) {
    const sq = "abcdefgh"[i % 8]! + (Math.floor(i / 8) + 1);
    const color = ["Empty", "Black", "White"][props.state.cells[i]!];
    return legal.value.has(i) ? "Place black disc on " + sq : color + " " + sq;
  }

  watch(
    () => props.state,
    () => {
      hover.value = -1;
    },
  );
</script>

<template>
  <div
    v-board-navigation
    class="board reversi"
    role="group"
    aria-label="Reversi board"
  >
    <button
      v-for="(p, i) in state.cells"
      :key="i"
      :aria-label="label(i)"
      :disabled="!legal.has(i)"
      :class="{ target: hints && legal.has(i), recent: state.last === i, preview: preview.includes(i) }"
      @mouseenter="hover = i"
      @mouseleave="hover = -1"
      @focus="hover = i"
      @blur="hover = -1"
      @click="emit('change', playReversi(state, i))"
    >
      <span
        v-if="p"
        :key="p"
        class="counter"
        :class="{ white: p === 2, flipped: state.flipped.includes(i) }"
      />
    </button>
  </div>

  <p
    v-if="!state.result"
    class="board-note"
  >
    {{ note }}
  </p>
</template>

<style scoped>
  .reversi {
    max-width: min(70vh, 560px);
    grid-template: repeat(8, 1fr) / repeat(8, 1fr);
    background: #1c514e;
    gap: 1.5px;
    padding: clamp(7px, 1.1vw, 14px);
    border-radius: 18px;
    box-shadow:
      0 5px #173e40,
      0 10px 23px #22264023;
  }

  .reversi button {
    background: #51c692;
  }

  .reversi button:nth-child(1) {
    border-top-left-radius: 6px;
  }

  .reversi button:nth-child(8) {
    border-top-right-radius: 6px;
  }

  .reversi button:nth-child(57) {
    border-bottom-left-radius: 6px;
  }

  .reversi button:nth-child(64) {
    border-bottom-right-radius: 6px;
  }

  .reversi button:enabled:hover,
  .reversi button:focus-visible {
    background: #83e1b1;
  }

  .target:after {
    content: "";
    width: 29%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: #14635180;
    border: 2px solid #14635155;
  }

  .target:hover:after,
  .target:focus-visible:after {
    transform: scale(2.5);
    background: #211f3580;
  }

  .counter {
    width: 78%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: radial-gradient(circle at 32% 23%, #555570, #252438 64%);
    border: 1.5px solid #201e33;
    box-shadow:
      0 3px #18172b,
      0 5px 6px #13413366,
      inset 0 2px #ffffff44;
    position: relative;
  }

  .counter.white {
    background: radial-gradient(circle at 34% 28%, white, #f5f2ff 68%, #dbd9ed);
    border-color: #f7f5ff;
    box-shadow:
      0 3px #b3accd,
      0 5px 6px #13413366;
  }

  .flipped {
    animation: flip 0.37s ease-out;
  }

  .recent .counter {
    animation: pop 0.2s ease-out;
  }

  .recent .counter:after {
    content: "";
    position: absolute;
    inset: 39%;
    border-radius: 50%;
    background: #ffcb44;
    box-shadow: 0 0 0 1.5px #43384788;
  }

  .preview .counter {
    outline: 3px solid #ffe171;
    outline-offset: 1px;
  }

  @keyframes flip {
    from {
      transform: rotateY(-180deg);
      filter: invert(1);
    }

    49% {
      filter: invert(1);
    }

    50% {
      filter: invert(0);
    }

    to {
      transform: rotateY(0deg);
    }
  }
</style>

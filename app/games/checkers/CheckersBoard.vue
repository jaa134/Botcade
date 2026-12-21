<script setup lang="ts">
  import { coord } from "~~/lib/games/coordinates";
  import { movesFor, playCheckers, type Checkers } from "./rules";

  const props = defineProps<{ state: Checkers; hints: boolean }>();
  const emit = defineEmits<{ change: [state: Checkers] }>();

  const legal = computed(() => (props.state.turn === 1 ? movesFor(props.state) : []));
  const moves = computed(() => legal.value.map(({ from, to }) => ({ from: coord(from), to: coord(to) })));

  function move(from: string, to: string) {
    const jump = legal.value.find((m) => coord(m.from) === from && coord(m.to) === to);
    if (jump) emit("change", playCheckers(props.state, jump));
  }
</script>

<template>
  <PieceBoard
    :state="state"
    :hints="hints"
    :moves="moves"
    :capturing="legal[0]?.capture != null"
    @move="move"
  />
</template>

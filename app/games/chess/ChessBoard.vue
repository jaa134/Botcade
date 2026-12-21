<script setup lang="ts">
  import { Chess, type Move } from "chess.js";
  import { playChess, type ChessState } from "./rules";

  const props = defineProps<{ state: ChessState; hints: boolean }>();
  const emit = defineEmits<{ change: [state: ChessState] }>();

  const chess = computed(() => new Chess(props.state.fen));
  const pieces = computed(() => chess.value.board().flat());

  const moves = computed(() =>
    props.state.turn === 1 && !props.state.result ? chess.value.moves({ verbose: true }) : [],
  );

  const names: Record<string, string> = { q: "Queen", b: "Bishop", n: "Knight", r: "Rook" };
  const promotions = ref<Move[]>([]);

  watch(
    () => props.state,
    () => {
      promotions.value = [];
    },
  );

  function move(from: string, to: string) {
    const choices = moves.value.filter((m) => m.from === from && m.to === to);
    if (choices.length > 1) promotions.value = choices;
    else if (choices[0]) emit("change", playChess(props.state, choices[0].san));
  }
</script>

<template>
  <PieceBoard
    :state="state"
    :hints="hints"
    :moves="moves"
    :pieces="pieces"
    @move="move"
  />

  <BaseModal
    v-if="promotions.length"
    title="Promote your pawn"
    @close="promotions = []"
  >
    <div class="promote">
      <button
        v-for="m in promotions"
        :key="m.san"
        :aria-label="names[m.promotion!]"
        @click="emit('change', playChess(state, m.san))"
      >
        <ChessPiece
          :type="m.promotion!"
          white
        />
      </button>
    </div>
  </BaseModal>
</template>

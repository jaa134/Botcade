<script setup lang="ts">
  import { vBoardNavigation } from "~/directives/boardNavigation";
  import { coord } from "~~/lib/games/coordinates";
  import { Crown } from "@lucide/vue";

  import type { Checkers } from "~/games/checkers/rules";
  import type { ChessState } from "~/games/chess/rules";

  const props = defineProps<{
    state: ChessState | Checkers;
    hints: boolean;
    moves: { from: string; to: string }[];
    pieces?: ({ type: keyof typeof names; color: "w" | "b" } | null)[];
    capturing?: boolean;
  }>();

  const emit = defineEmits<{ move: [from: string, to: string] }>();

  const feedback = ref("");
  const selected = ref<number | null>(null);

  const human = computed(() => !props.state.result && props.state.turn === 1);
  const names = { k: "King", q: "Queen", r: "Rook", b: "Bishop", p: "Pawn", n: "Knight" };
  const pieces = computed(() => props.pieces ?? []);
  const selectable = computed(() => new Set(props.moves.map((m) => m.from)));

  const targets = computed(
    () =>
      new Set(props.moves.filter((m) => selected.value !== null && m.from === coord(selected.value)).map((m) => m.to)),
  );

  watch(
    () => props.state,
    (s) => {
      feedback.value = "";
      selected.value = s.id === "checkers" ? s.forced : null;
    },
    { immediate: true },
  );

  function select(i: number) {
    const s = props.state;
    if (!human.value) return;

    feedback.value = "";
    if (selected.value !== null && targets.value.has(coord(i))) {
      emit("move", coord(selected.value), coord(i));
    } else if (s.id !== "checkers" || s.forced === null) {
      if (selected.value === i) selected.value = null;
      else if (selectable.value.has(coord(i))) selected.value = i;
      else if (selected.value !== null) feedback.value = "That square isn’t a legal destination. Try another.";
      else if (s.id === "chess")
        feedback.value = s.check ? "Your move must get the king out of check." : "Choose a white piece that can move.";
      else
        feedback.value = props.capturing
          ? "A jump is available. Choose a piece that can capture."
          : "Choose a coral piece with an open diagonal.";
    } else feedback.value = "Finish the jump with the same piece.";
  }

  function label(i: number) {
    const s = props.state;

    if (s.id === "checkers") {
      const n = s.cells[i]!;
      return coord(i) + (n ? " " + (n > 0 ? "coral" : "black") + (Math.abs(n) === 2 ? " king" : " piece") : "");
    }

    const p = pieces.value[i];

    return coord(i) + (p ? " " + (p.color === "w" ? "white " : "black ") + names[p.type] : "");
  }

  const note = computed(() => {
    const s = props.state;
    if (feedback.value) return feedback.value;

    if (selected.value !== null) {
      const n = targets.value.size;

      const piece =
        s.id === "chess"
          ? names[pieces.value[selected.value]!.type]
          : s.forced !== null
            ? "Jump again"
            : Math.abs(s.cells[selected.value]!) === 2
              ? "King"
              : "Piece";

      return (
        piece + " on " + coord(selected.value) + " · " + n + (n === 1 ? " legal destination" : " legal destinations")
      );
    }

    if (s.id === "chess" && s.last.length)
      return (s.turn === 2 ? "White" : "Black") + " moved " + s.last.join(" → ") + " · " + s.moves.at(-1);
    if (s.id === "checkers" && s.last.length)
      return (s.turn === 2 ? "Coral" : "Black") + " moved " + s.last.map(coord).join(" → ");

    return s.id === "chess"
      ? "Checkmate the black king. Gold shows the last move."
      : "Move diagonally toward the top. Jumps are required.";
  });

  function last(i: number) {
    const s = props.state;
    return s.id === "checkers" ? s.last.includes(i) : s.last.some((square) => square === coord(i));
  }
</script>

<template>
  <div
    v-board-navigation
    class="board squared"
    role="group"
    :aria-label="state.id === 'chess' ? 'Chess board' : 'Checkers board'"
    :class="state.id"
  >
    <button
      v-for="(_, i) in 64"
      :key="i"
      :aria-label="label(i)"
      :aria-pressed="selected === i"
      :class="{
        dark: (i + Math.floor(i / 8)) % 2,
        previous: last(i),
        chosen: selected === i,
        legal: hints && targets.has(coord(i)),
        capture: hints && state.id === 'checkers' && selected === null && capturing && selectable.has(coord(i)),
        check:
          state.id === 'chess' &&
          state.check &&
          pieces[i]?.type === 'k' &&
          pieces[i]?.color === (state.turn === 1 ? 'w' : 'b'),
      }"
      :disabled="!human"
      @click="select(i)"
    >
      <template v-if="state.id === 'checkers'"
        ><span
          v-if="state.cells[i]"
          class="checker"
          :class="{ coral: state.cells[i]! > 0 }"
          ><Crown v-if="Math.abs(state.cells[i]!) === 2" /></span
      ></template>
      <template v-else>
        <LazyChessPiece
          v-if="pieces[i]"
          :white="pieces[i]!.color === 'w'"
          :type="pieces[i]!.type"
        />
      </template>

      <small
        v-if="i % 8 === 0"
        class="rank"
        aria-hidden="true"
        :data-mark="8 - Math.floor(i / 8)"
      ></small>

      <small
        v-if="i >= 56"
        class="file"
        aria-hidden="true"
        :data-mark="'abcdefgh'[i % 8]"
      ></small>
    </button>
  </div>

  <p
    class="board-note"
    aria-live="polite"
  >
    {{ note }}
  </p>
</template>

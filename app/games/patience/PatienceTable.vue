<script setup lang="ts">
  import { WandSparkles } from "@lucide/vue";
  import { label } from "~~/lib/games/cards";
  import {
    canPlace,
    finishPatience,
    moveCards,
    runCapacity,
    samePile,
    sourceCards,
    turnStock,
    type Patience,
    type Pile,
    type Source,
  } from "./rules";
  import { blockedMove, column, reservePiles, type Highlights } from "./piles";

  const props = defineProps<{ state: Patience; hints: boolean }>();
  const emit = defineEmits<{ change: [state: Patience] }>();

  const selected = ref<Source | null>(null);
  const message = ref("");

  const free = computed(() => props.state.id === "freecell");
  const finish = computed(() => finishPatience(props.state));
  const count = computed(() => props.state.foundations.reduce((n, p) => n + p.length, 0));

  const reserve = computed(() => reservePiles(props.state));

  const destinations = computed(() => {
    const source = selected.value;
    if (!props.hints || !source) return [];

    const columns = props.state.columns.map((_, index) => column(index));
    const piles = reserve.value.map((item) => item.pile);
    return [...columns, ...piles].filter((pile) => canPlace(props.state, source, pile));
  });

  const highlights: Highlights = (pile, count = 1) => {
    const source = selected.value;

    return {
      active: !!source && samePile(source, pile) && count <= source.count,
      target: count === 1 && destinations.value.some((to) => samePile(to, pile)),
    };
  };

  function reset() {
    selected.value = null;
    message.value = "";
  }

  watch(() => props.state, reset);

  function select(pile: Pile, count: number) {
    const source = { ...pile, count };

    if (sourceCards(props.state, source).length) {
      selected.value = source;
      if (props.hints && !destinations.value.length) message.value = "No open destination. Try another card.";
      return;
    }

    if (selected.value) message.value = blockedMove(props.state, pile, selected.value.count);
    else if (free.value && pile.kind === "foundation") message.value = "Cards on a foundation stay there in FreeCell.";
    else message.value = free.value ? "Select a card or an alternating run." : "Select a face-up card or run.";
  }

  function choose(pile: Pile, count = 1) {
    const state = props.state;
    if (state.result) return;

    message.value = "";
    const current = selected.value;
    if (!current) return select(pile, count);
    if (samePile(current, pile)) return current.count === count ? reset() : select(pile, count);

    if (canPlace(state, current, pile)) {
      emit("change", moveCards(state, current, pile));
      return;
    }

    const tooMany = free.value && pile.kind === "column" && current.count > runCapacity(state, pile.index);

    if (pile.kind === "foundation" || tooMany) {
      message.value = blockedMove(state, pile, current.count);
      return;
    }

    select(pile, count);
  }

  const tip = computed(() => {
    if (message.value) return message.value;

    if (!selected.value) {
      return free.value
        ? "Store one card per free cell. Build suits from ace to king."
        : "Draw one · Build down in alternating colors";
    }

    const cards = sourceCards(props.state, selected.value);
    const size = cards.length > 1 ? " · " + cards.length + " cards" : "";
    return label(cards[0]!) + size + " selected";
  });
</script>

<template>
  <div class="surface tabletop patience">
    <div class="patience-title">
      <strong>{{ count }} / 52 home</strong>
      <button
        v-if="finish !== state"
        class="secondary"
        @click="emit('change', finish)"
      >
        <WandSparkles />Finish
      </button>
      <span v-else>{{ free ? "FreeCell" : "Draw one" }}</span>
    </div>

    <div
      class="felt lanes"
      :class="{ free }"
      role="group"
      :aria-label="free ? 'FreeCell table' : 'Klondike table'"
    >
      <PatienceReserve
        :state="state"
        :piles="reserve"
        :highlights="highlights"
        @choose="choose"
        @draw="emit('change', turnStock(state))"
      />

      <PatienceTableau
        :state="state"
        :highlights="highlights"
        @choose="choose"
      />
    </div>

    <p
      class="table-note"
      aria-live="polite"
    >
      {{ state.result ? "All four suits complete!" : tip }}
    </p>
  </div>
</template>

<style scoped>
  .patience-title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 14px;
    margin-bottom: 12px;
    color: var(--muted);
  }

  .patience-title strong {
    font-size: 17px;
    color: var(--ink);
  }

  .patience-title .secondary {
    min-height: 32px;
    font-size: 14px;
    padding: 0 12px;
  }

  .lanes {
    padding: clamp(6px, 1vw, 14px);
    --columns: 7;
    --width: 13.55cqw;
    user-select: none;
  }

  .lanes.free {
    --columns: 8;
    --width: 11.7cqw;
  }

  .lanes :deep(.row) {
    display: grid;
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    gap: 0.85cqw;
    align-items: start;
  }

  .lanes :deep(:where(.spot, .strip)) {
    position: relative;
    display: flex;
    width: 100%;
    aspect-ratio: 0.71;
    border-radius: 10% / 7%;
    color: #ffffffaf;
    font: 700 calc(var(--width) * 0.42)/1 var(--display);
    background: #114e464d;
    box-shadow: inset 0 0 0 1.5px #ffffff5e;
  }

  .lanes :deep(.active),
  .lanes :deep(.target),
  .lanes :deep(button:focus-visible) {
    outline: 3px solid #ffdd69;
    outline-offset: 0;
    z-index: 1;
  }

  .lanes :deep(.target) {
    outline-color: #80ffd2;
  }

  .lanes :deep(.active) {
    background: #fff2bd;
    transform: translateY(-2px);
  }

  .lanes :deep(button:enabled:hover) {
    filter: brightness(1.07);
  }

  @container play (max-width: 510px) {
    .patience.surface {
      padding: 6px;
    }

    .patience-title {
      margin: 4px 5px 10px;
    }

    .lanes {
      padding: 5px;
      border-width: 3px;
    }

    .lanes :deep(.active),
    .lanes :deep(.target) {
      outline-width: 2px;
    }
  }
</style>

<script setup lang="ts">
  import { RotateCw } from "@lucide/vue";
  import { label } from "~~/lib/games/cards";
  import type { Patience, Pile } from "./rules";
  import type { Highlights, ReservePile } from "./piles";

  const props = defineProps<{ state: Patience; piles: ReservePile[]; highlights: Highlights }>();
  const emit = defineEmits<{ draw: []; choose: [pile: Pile] }>();

  const free = computed(() => props.state.id === "freecell");
</script>

<template>
  <div class="row labels">
    <span v-if="free">Free cells</span>
    <template v-else><span>Stock</span><span>Waste</span></template>
    <span>Foundations · A–K</span>
  </div>

  <div class="row reserve">
    <button
      v-if="!free"
      class="spot stock"
      :aria-label="state.stock.length ? 'Draw from stock' : 'Recycle waste'"
      :disabled="!!state.result || (!state.stock.length && !state.waste.length)"
      @click="emit('draw')"
    >
      <PlayingCard v-if="state.stock.length" />
      <RotateCw v-else />
      <small v-if="state.stock.length">{{ state.stock.length }}</small>
    </button>

    <button
      v-for="item in piles"
      :key="item.title"
      class="spot"
      :class="{
        ...highlights(item.pile),
        red: item.pile.kind === 'foundation' && item.pile.index % 2 === 1,
      }"
      :aria-label="item.title + ', ' + (item.card === undefined ? 'empty' : label(item.card))"
      :disabled="!!state.result"
      @click="emit('choose', item.pile)"
    >
      <PlayingCard
        v-if="item.card !== undefined"
        :card="item.card"
      />
      <span v-else>{{ item.placeholder }}</span>
    </button>
  </div>
</template>

<style scoped>
  .labels {
    color: white;
    font-weight: 650;
    font-size: clamp(10px, 2.8cqw, 14px);
    text-align: center;
    margin: 2px 0 7px;
  }

  .free .labels span:first-child {
    grid-column: span 4;
  }

  .labels span:last-child {
    grid-column: -5 / -1;
  }

  .lanes:not(.free) .reserve .spot:nth-child(3) {
    grid-column: 4;
  }

  .spot.red {
    color: #ffbcaf;
  }

  .spot small {
    font: bold clamp(10px, 2.5cqw, 14px) var(--display);
    padding: 1px 5px;
    position: absolute;
    bottom: 0;
    right: 0;
    border-radius: 6px;
    background: var(--ink);
    color: white;
  }
</style>

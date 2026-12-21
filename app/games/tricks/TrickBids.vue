<script setup lang="ts">
  import { suit, suits, symbols } from "~~/lib/games/cards";
  import { bid, legalPredictions, predictTricks, type Tricks } from "./rules";

  defineProps<{ state: Tricks }>();
  const alone = defineModel<boolean>("alone", { required: true });
  const emit = defineEmits<{ change: [state: Tricks] }>();
</script>

<template>
  <div
    v-if="state.turn === 1 && (state.phase === 'order' || state.phase === 'call')"
    class="table-actions bidding"
    :class="{ calling: state.phase === 'call' }"
  >
    <label
      ><input
        v-model="alone"
        type="checkbox"
      />Go alone</label
    >

    <button
      v-if="state.phase === 'order'"
      class="primary"
      @click="emit('change', bid(state, suit(state.up), alone))"
    >
      Order up {{ symbols[suit(state.up)] }} {{ suits[suit(state.up)] }}
    </button>

    <template v-else>
      <button
        v-for="i in [0, 1, 2, 3].filter((x) => x !== suit(state.up))"
        :key="i"
        :aria-label="'Call ' + suits[i]"
        class="secondary suit-btn"
        :class="{ 'red-suit': i % 2 }"
        @click="emit('change', bid(state, i, alone))"
      >
        {{ symbols[i] }} {{ suits[i] }}
      </button>
    </template>

    <button
      v-if="state.phase !== 'call' || state.dealer !== 0"
      class="secondary pass"
      @click="emit('change', bid(state, null))"
    >
      Pass
    </button>
  </div>

  <div
    v-if="state.phase === 'predict' && state.turn === 1"
    class="table-actions"
  >
    <button
      v-for="n in legalPredictions(state)"
      :key="n"
      class="secondary"
      @click="emit('change', predictTricks(state, n))"
    >
      Bid {{ n }}
    </button>
  </div>
</template>

<style scoped>
  .tricks .bidding .suit-btn {
    font-size: 15px;
  }

  @container play (max-width: 510px) {
    .tricks .bidding.table-actions {
      gap: 8px 10px;
      margin-top: 13px;
    }

    .tricks .bidding.table-actions.calling {
      gap: 7px;
      margin-top: 9px;
    }

    .bidding.table-actions .primary,
    .bidding.table-actions .secondary {
      font-size: 13px;
      padding: 0 6px;
    }

    .bidding.table-actions .primary {
      padding-inline: 7px;
    }

    .bidding .pass {
      min-width: 55px;
    }
  }

  @container play (max-width: 510px) {
    .tricks .bidding .suit-btn {
      font-size: 13px;
    }

    .tricks .bidding.calling {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .calling .suit-btn {
      grid-row: 2;
      min-width: 0;
      padding: 0 2px;
      white-space: nowrap;
    }

    .calling label {
      grid-column: 1/4;
      justify-content: center;
    }

    .calling:has(.pass) label {
      grid-column: 1/3;
    }

    .calling .pass {
      grid-column: 3;
      grid-row: 1;
    }

    .tricks .bidding label {
      min-height: 40px;
      gap: 7px;
      font-size: 14px;
    }
  }

  @container play (318px < width <= 351px) {
    .tricks .bidding.table-actions:not(.calling) {
      column-gap: 8px;
    }

    .bidding:not(.calling) .pass {
      min-width: 48px;
    }

    .tricks .bidding:not(.calling) label {
      font-size: 13px;
    }

    .bidding.table-actions .primary {
      padding-inline: 5px;
    }
  }

  @container play (max-width: 318px) {
    /* Keep Order up and Pass on the same row, even for Diamonds. */
    .bidding:not(.calling) label {
      flex-basis: 100%;
      justify-content: center;
    }

    .bidding:not(.calling) .pass {
      min-width: 78px;
    }

    .tricks .bidding.table-actions.calling {
      column-gap: 6px;
    }
  }
</style>

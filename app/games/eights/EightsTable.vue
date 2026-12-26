<script setup lang="ts">
  import { suits, symbols, rank, label, face, cardText } from "~~/lib/games/cards";
  import { drawEight, eightsMoves, handValue, playEight, type Eights } from "./rules";

  const props = defineProps<{ state: Eights; name: string; hints: boolean }>();
  const emit = defineEmits<{ change: [s: Eights] }>();
  const pending = defineModel<number | null>("pending", { required: true });

  const top = computed(() => props.state.discard.at(-1)!);
  const legal = computed(() => (props.state.turn === 1 ? eightsMoves(props.state) : []));

  function choose(c: number) {
    if (rank(c) === 8) pending.value = c;
    else emit("change", playEight(props.state, c));
  }
</script>

<template>
  <div class="surface tabletop">
    <div class="felt shed">
      <div class="opponent-cards">
        <div class="fan">
          <div
            v-for="(_, i) in state.hands[2]"
            :key="i"
          >
            <PlayingCard :card="state.result ? state.hands[2][i] : undefined" />
          </div>
        </div>

        <span>{{ name }} · {{ state.hands[2].length }} left</span>
      </div>

      <div class="pile">
        <button
          aria-label="Draw card"
          :disabled="state.turn !== 1 || !!legal.length || !!state.result"
          @click="emit('change', drawEight(state))"
        >
          <PlayingCard /><span>Draw pile</span>
        </button>
        <div :key="state.discard.length"><PlayingCard :card="top" /><span>Discard</span></div>
      </div>

      <div
        v-if="pending !== null"
        class="active-suit"
      >
        Choose the next suit for {{ cardText(pending) }}
      </div>
      <div
        v-else
        class="active-suit"
        :class="{ 'red-suit': state.active % 2 }"
      >
        <b>{{ symbols[state.active] }}</b>{{ suits[state.active] }}
        {{ rank(top) === 8 ? "called" : "or " + face(top) }} · 8 wild
      </div>
    </div>

    <div
      v-if="pending !== null"
      class="table-actions suit-choice"
      role="group"
      aria-label="Choose the next suit"
    >
      <button
        v-for="(suitName, i) in suits"
        :key="suitName"
        class="secondary suit-btn"
        :class="{ 'red-suit': i % 2 }"
        :aria-label="'Call ' + suitName"
        @click="emit('change', playEight(state, pending!, i))"
      >
        {{ symbols[i] }}
      </button>

      <button
        class="secondary"
        @click="pending = null"
      >
        Cancel
      </button>
    </div>

    <div class="hand-title">
      <strong>Your hand</strong><small>{{ state.hands[1].length }} left</small>
    </div>

    <div
      class="card-rack"
      data-play-controls
    >
      <button
        v-for="c in state.hands[1]"
        :key="c"
        :title="label(c)"
        :aria-label="label(c)"
        :disabled="pending !== null || !legal.includes(c)"
        :class="{ selected: c === pending, valid: hints && legal.includes(c) }"
        @click="choose(c)"
      >
        <PlayingCard :card="c" />
      </button>
    </div>

    <p
      v-if="state.passes === 2"
      class="table-note"
    >
      Points left · You {{ handValue(state.hands[1]) }} · {{ name }} {{ handValue(state.hands[2]) }}
    </p>

    <div
      v-if="!legal.length && state.turn === 1 && !state.result"
      class="table-actions"
    >
      <button
        class="primary"
        @click="emit('change', drawEight(state))"
      >
        {{ state.stock.length || state.discard.length > 1 ? "Draw a card" : "Pass" }}
      </button>
    </div>
  </div>
</template>

<style scoped>
  .shed {
    padding: 21px 8px;
    display: grid;
    justify-items: center;
    gap: 20px;
    font-size: 14px;
    font-weight: 600;
    --felt: #1c635b;
  }

  .opponent-cards {
    text-align: center;
    max-width: 88%;
    min-width: 0;
  }

  .fan {
    display: flex;
    justify-content: center;
    padding: 0 14px 15px;
  }

  .fan > div {
    width: 25px;
    margin-left: -1px;
    min-width: 0;
    display: flex;
    justify-content: center;
  }

  .fan .playing-card {
    width: 39px;
    flex: none;
  }

  .pile {
    display: flex;
    justify-content: center;
    gap: 42px;
    align-items: start;
  }

  .pile > button,
  .pile > div {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 16px;
    width: clamp(68px, 18cqw, 93px);
  }

  .pile > div {
    animation: pop 0.2s ease-out;
  }

  .pile > button:enabled .playing-card {
    outline: 3px solid #ffda62;
    outline-offset: 5px;
  }

  .active-suit {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 7px;
    background: #fffefa;
    color: var(--ink);
    padding: 5px 14px;
    border-radius: 24px;
    font-weight: 750;
  }

  .active-suit b {
    font:
      23px/1 Georgia,
      serif;
  }

  .suit-choice {
    gap: 6px;
  }

  .red-suit {
    color: #cd3146;
  }
</style>

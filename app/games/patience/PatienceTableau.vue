<script setup lang="ts">
  import { face, label, suit, symbols } from "~~/lib/games/cards";
  import type { Patience, Pile } from "./rules";
  import { column, type Highlights } from "./piles";

  defineProps<{ state: Patience; highlights: Highlights }>();
  const emit = defineEmits<{ choose: [pile: Pile, count?: number] }>();
</script>

<template>
  <div class="row tableau">
    <div
      v-for="(stack, i) in state.columns"
      :key="i"
      class="column"
    >
      <button
        v-if="!stack.length"
        class="spot"
        :aria-label="'Empty column ' + (i + 1)"
        :class="highlights(column(i))"
        :disabled="!!state.result"
        @click="emit('choose', column(i))"
      >
        {{ state.id === "freecell" ? "+" : "K" }}
      </button>

      <button
        v-for="(card, j) in stack"
        :key="card"
        class="strip"
        :class="{
          covered: j < state.hidden[i]!,
          red: suit(card) % 2 === 1,
          ...highlights(column(i), stack.length - j),
        }"
        :aria-label="'Column ' + (i + 1) + ', ' + (j < state.hidden[i]! ? 'covered' : label(card))"
        :disabled="!!state.result || j < state.hidden[i]!"
        @click="emit('choose', column(i), stack.length - j)"
      >
        <template v-if="j >= state.hidden[i]!">
          <span>
            {{ face(card) }}<i>{{ symbols[suit(card)] }}</i>
          </span>
          <b v-if="j === stack.length - 1">{{ symbols[suit(card)] }}</b>
        </template>
      </button>
    </div>
  </div>
</template>

<style scoped>
  .tableau {
    margin: 4cqw 0 0;
    border-top: 1px dashed #ffffff57;
    padding-top: 3cqw;
    min-height: 52cqw;
  }

  .tableau .strip {
    background: #fffefa;
    color: #242139;
    flex-direction: column;
    justify-content: flex-start;
    box-shadow:
      inset 0 0 0 1px #201e3836,
      0 2px 3px #201e3838;
    gap: 0;
  }

  .strip.red {
    color: #ce304d;
  }

  .strip:not(:last-child) {
    margin-bottom: calc(var(--width) * -0.95);
  }

  .strip.covered {
    background: repeating-linear-gradient(45deg, #7352d9 0 5px, #8969f4 5px 10px);
    box-shadow: inset 0 0 0 2px white;
    margin-bottom: calc(var(--width) * -1.18);
  }

  .strip span {
    font: 740 calc(var(--width) * 0.34)/1.33 var(--display);
    letter-spacing: -0.04em;
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 94%;
    padding: 0 3%;
  }

  .strip i {
    font:
      normal calc(var(--width) * 0.37)/1 Georgia,
      serif;
  }

  .strip b {
    font:
      normal calc(var(--width) * 0.77)/1.1 Georgia,
      serif;
  }
  @container play (max-width: 510px) {
    .strip:not(:last-child) {
      margin-bottom: calc(var(--width) * -0.82);
    }

    .strip.covered {
      margin-bottom: calc(var(--width) * -1.1);
    }

    .strip span {
      font-size: calc(var(--width) * 0.385);
      line-height: 1.45;
    }

    .strip i {
      font-size: calc(var(--width) * 0.4);
    }
  }
</style>

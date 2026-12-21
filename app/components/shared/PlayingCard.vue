<script setup lang="ts">
  import { face, suit, symbols, label } from "~~/lib/games/cards";

  defineProps<{ card?: number }>();
</script>

<template>
  <span
    role="img"
    :aria-label="card === undefined ? 'Face-down card' : label(card)"
    class="playing-card"
    :class="{ back: card === undefined, red: card !== undefined && suit(card) % 2 === 1 }"
  >
    <template v-if="card !== undefined">
      <b
        aria-hidden="true"
        :data-mark="face(card)"
      ></b
      ><i
        aria-hidden="true"
        :data-mark="symbols[suit(card)]"
      ></i
      ><b
        aria-hidden="true"
        :data-mark="face(card)"
      ></b>
    </template>

    <span v-else>✦</span>
  </span>
</template>

<style scoped>
  .playing-card {
    display: block;
    position: relative;
    width: 100%;
    aspect-ratio: 0.71;
    container-type: inline-size;
    border-radius: 10% / 7%;
    background: #fffefa;
    color: #25213b;
    box-shadow:
      0 2px 0 #c5bdcf,
      0 4px 7px #201e3826,
      inset 0 0 0 1px #201e3826;
    user-select: none;
  }

  .red {
    color: #d8314b;
  }

  b,
  i,
  .back span {
    position: absolute;
    line-height: 1;
  }

  b {
    font: 740 31cqw/1 var(--display);
    top: 6%;
    left: 8%;
    letter-spacing: -0.07em;
  }

  b:last-child {
    transform: rotate(180deg);
    top: auto;
    left: auto;
    bottom: 6%;
    right: 8%;
  }

  i,
  .back span {
    font:
      normal 65cqw/1 Georgia,
      serif;
    inset: 0;
    display: grid;
    place-items: center;
  }

  .back {
    background: repeating-linear-gradient(45deg, #7352d9 0 6px, #8466e9 6px 11px);
    box-shadow:
      inset 0 0 0 3px white,
      0 3px #c5bdcf,
      0 7px #fff,
      0 9px #c5bdcf;
  }

  .back span {
    color: #ffe49d;
    inset: 10%;
    border: 1px solid #ffffffab;
    border-radius: 7%;
  }
</style>

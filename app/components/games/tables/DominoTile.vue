<script setup lang="ts">
  import type { Tile } from "~~/lib/games/dominoes";
  defineProps<{ tile?: Tile }>();
  const patterns = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
</script>
<template>
  <span
    class="domino-tile"
    :class="{ hidden: !tile }"
    aria-hidden="true"
  >
    <span
      v-for="(v, i) in tile"
      :key="i"
      ><i
        v-for="n in 9"
        :key="n"
        :class="{ dot: patterns[v]!.includes(n - 1) }"
    /></span>
  </span>
</template>
<style scoped>
  .domino-tile {
    display: flex;
    flex-shrink: 0;
    width: 100%;
    aspect-ratio: 1.95;
    background: #fffcf0;
    border: 1px solid #272537;
    border-radius: 12% / 20%;
    box-shadow: 0 2px #39314a;
    position: relative;
  }
  .domino-tile:after {
    content: "";
    position: absolute;
    left: 50%;
    top: 8%;
    width: 1px;
    height: 84%;
    background: #655c68;
  }
  .domino-tile > span {
    display: grid;
    grid-template: repeat(3, 1fr) / repeat(3, 1fr);
    gap: 7%;
    width: 50%;
    padding: 4.7%;
  }
  .dot {
    background: #282539;
    border-radius: 100%;
  }
  .hidden {
    background: #51446c;
    box-shadow:
      inset 0 0 0 2px #71638e,
      0 2px #271b40;
  }
  .hidden:after {
    display: none;
  }
</style>

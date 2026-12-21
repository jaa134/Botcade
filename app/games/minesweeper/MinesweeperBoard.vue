<script setup lang="ts">
  import { vBoardNavigation } from "~/directives/boardNavigation";
  import { Bomb, Flag, MousePointer2, X } from "@lucide/vue";
  import { mineCount, nearby, size, sweep, type Minesweeper } from "./rules";

  const props = defineProps<{ state: Minesweeper }>();
  const emit = defineEmits<{ change: [state: Minesweeper] }>();

  const flag = ref(false);

  watch(
    () => props.state,
    (s, previous) => {
      if (!s.moves && s.open !== previous.open) flag.value = false;
    },
  );

  const squares = computed(() => {
    const s = props.state;

    return s.open.map((open, i) => {
      const marked = s.flags.includes(i);
      const mine = !!s.result && s.mines.includes(i);
      const wrong = !!s.result && marked && !mine;
      const count = open ? nearby(i, s.mines) : 0;

      const value = wrong
        ? "Incorrect flag"
        : marked
          ? "Flagged"
          : mine
            ? "Mine"
            : open
              ? count
                ? count + " nearby"
                : "Clear"
              : "Covered";

      return {
        open,
        count,
        mine,
        marked,
        wrong,
        name: "Row " + (Math.floor(i / size) + 1) + " column " + ((i % size) + 1) + ", " + value,
      };
    });
  });

  const instruction = computed(() => {
    const s = props.state;
    if (s.result === 1) return "Every mine is marked.";

    if (s.result)
      return s.flags.some((i) => !s.mines.includes(i))
        ? "An × marks a flag on a safe square."
        : "The red square shows the mine you hit.";

    if (s.flags.length > mineCount) return "More flags than mines. Tap a flag in Flag mode to remove it.";
    if (flag.value) return "Tap to add or remove flags. Switch to Reveal to open squares.";
    if (!s.moves) return "Use Flag to mark suspected mines.";
    return "When nearby flags match a number, tap it to open its other neighbors. Incorrect flags can expose a mine.";
  });

  function choose(i: number, mark: boolean) {
    emit("change", sweep(props.state, i, mark));
  }
</script>

<template>
  <div class="surface tabletop field">
    <div class="mine-bar">
      <strong :title="mineCount + ' mines'"><Flag />{{ state.flags.length }} / {{ mineCount }}</strong>

      <div>
        <button
          :disabled="!!state.result"
          :aria-pressed="!flag"
          @click="flag = false"
        >
          <MousePointer2 />Reveal
        </button>

        <button
          :disabled="!!state.result"
          :aria-pressed="flag"
          @click="flag = true"
        >
          <Flag />Flag
        </button>
      </div>
    </div>

    <div
      v-board-navigation
      role="group"
      aria-label="Mine field"
      class="board mine-grid"
      :style="{ gridTemplateColumns: 'repeat(' + size + ',1fr)' }"
    >
      <button
        v-for="(tile, i) in squares"
        :key="i"
        :aria-label="tile.name"
        :disabled="!!state.result"
        :class="{ open: tile.open, boom: state.exploded === i, marked: tile.marked }"
        :data-count="tile.count"
        @click="choose(i, flag)"
        @contextmenu.prevent="choose(i, true)"
      >
        <X v-if="tile.wrong" /><Flag v-else-if="tile.marked" /><Bomb v-else-if="tile.mine" /><span
          v-else-if="tile.count"
          >{{ tile.count }}</span
        >
      </button>
    </div>

    <p
      class="table-note"
      aria-live="polite"
    >
      {{ instruction }}
    </p>

    <p class="table-note">
      {{ state.open.filter(Boolean).length }} of {{ size * size - mineCount }} safe squares cleared
    </p>
  </div>
</template>

<style scoped>
  .field {
    max-width: 525px;
  }

  .mine-bar,
  .mine-bar div,
  .mine-bar strong {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  .mine-bar {
    justify-content: space-between;
    margin: 0 0 12px;
  }

  .mine-bar strong {
    font-variant-numeric: tabular-nums;
  }

  .mine-bar div {
    border-radius: 12px;
    padding: 4px;
    background: #f1eff9;
    gap: 0;
  }

  .mine-bar button {
    font-size: 14px;
    gap: 4px;
    min-height: 34px;
    padding: 0 9px;
    border-radius: 9px;
  }

  .mine-bar button[aria-pressed="true"] {
    background: white;
    box-shadow: 0 2px 4px #29214a20;
    color: var(--deep);
  }

  .mine-bar button svg {
    width: 15px;
  }

  .mine-grid {
    background: #9b8acf;
    padding: 2%;
    gap: 0.75%;
    grid-auto-rows: 1fr;
    box-shadow: 0 4px #7664ae;
    border-radius: 15px;
  }

  .mine-grid button {
    background: #e6ddff;
    border-radius: 17%;
    box-shadow:
      inset 0 -0.09em #beafed,
      inset 0 0.07em #ffffff87;
    font: 780 5.7cqw/1 var(--display);
    color: #52359a;
  }

  .mine-grid button.open {
    background: #faf9ff;
    box-shadow: none;
  }

  .mine-grid button:not(.open):enabled:hover {
    background: #fff2c3;
  }

  .mine-grid .lucide {
    width: 64%;
    height: 64%;
    fill: currentColor;
  }

  .mine-grid .marked {
    color: #c93e44;
  }

  .mine-grid .boom {
    color: white;
    background: #ee5441;
  }

  .mine-grid [data-count="1"] {
    color: #3165c8;
  }

  .mine-grid [data-count="2"] {
    color: #098060;
  }

  .mine-grid [data-count="3"] {
    color: #cf403f;
  }

  .mine-grid [data-count="5"] {
    color: #994019;
  }

  @media (max-width: 560px) and (max-height: 740px) {
    .mine-grid {
      max-width: max(255px, 100dvh - 312px);
      margin-inline: auto;
    }
  }

  @media (min-width: 561px) and (max-width: 950px) and (max-height: 500px) {
    .tabletop.field {
      display: grid;
      grid-template-columns: auto minmax(0, var(--board-height));
      max-width: fit-content;
      gap: 0 10px;
      padding: 8px;
    }

    .field .mine-bar,
    .field .mine-bar div {
      flex-direction: column;
      justify-content: center;
      gap: 8px;
    }

    .field .mine-bar strong {
      font-size: 14px;
      gap: 3px;
    }

    .field .mine-bar button {
      min-height: 40px;
      width: 100%;
      padding-inline: 5px;
    }

    .field .table-note {
      grid-column: 1 / -1;
    }
  }

  @media (min-width: 561px) and (max-width: 640px) and (max-height: 500px) {
    .mine-bar button svg {
      display: none;
    }
  }
</style>

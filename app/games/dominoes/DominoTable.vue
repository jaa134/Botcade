<script setup lang="ts">
  import { placeTile, drawTiles, dominoMoves, pips, type Dominoes, type Tile, type End } from "./rules";

  const props = defineProps<{ state: Dominoes; name: string; hints: boolean }>();
  const emit = defineEmits<{ change: [state: Dominoes] }>();

  const legal = computed(() => (props.state.turn === 1 ? dominoMoves(props.state) : []));
  const selected = ref(-1);
  const nameTile = (t: Tile) => t[0] + "–" + t[1];

  function choose(index: number) {
    const ends = legal.value.filter((m) => m.index === index);
    if (ends.length === 1 || props.state.line[0]?.[0] === props.state.line.at(-1)?.[1])
      emit("change", placeTile(props.state, ends[0]!));
    else selected.value = selected.value === index ? -1 : index;
  }

  function place(end: End) {
    emit("change", placeTile(props.state, { index: selected.value, end }));
  }

  watch(
    () => props.state,
    () => (selected.value = -1),
  );
</script>

<template>
  <div class="surface tabletop">
    <div class="felt domino-mat">
      <div>{{ name }} · {{ state.hands[2].length }} left</div>
      <div class="tiles rival">
        <DominoTile
          v-for="(t, i) in state.hands[2]"
          :key="i"
          :tile="state.result ? t : undefined"
        />
      </div>

      <div
        v-if="!state.line.length"
        class="empty-label"
      >
        Choose your first tile
      </div>

      <div
        v-else
        class="tiles chain"
      >
        <DominoTile
          v-for="(t, i) in state.line"
          :key="i"
          :tile="t"
          :class="{
            latest: state.last === 'left' ? i === 0 : state.last === 'right' && i === state.line.length - 1,
          }"
        />
      </div>

      <div
        v-if="state.line.length"
        class="ends"
      >
        <button
          :disabled="selected < 0"
          @click="place('left')"
        >
          Left · {{ state.line[0]![0] }}
        </button>
        <span>{{ selected >= 0 ? "Pick an end" : state.stock.length + " to draw" }}</span>
        <button
          :disabled="selected < 0"
          @click="place('right')"
        >
          Right · {{ state.line.at(-1)![1] }}
        </button>
      </div>
    </div>

    <div class="hand-title">
      <strong>Your tiles</strong><small>{{ pips(state.hands[1]) }} pips</small>
    </div>

    <div
      class="tiles rack"
      data-play-controls
    >
      <button
        v-for="(t, i) in state.hands[1]"
        :key="nameTile(t)"
        :aria-label="'Play ' + nameTile(t)"
        :disabled="!legal.some((m) => m.index === i)"
        :class="{ valid: hints && legal.some((m) => m.index === i), selected: i === selected }"
        @click="choose(i)"
      >
        <DominoTile :tile="t" />
      </button>
    </div>

    <p
      v-if="selected >= 0"
      class="table-note"
    >
      {{ nameTile(state.hands[1][selected]!) }} fits both ends. Choose Left or Right above.
    </p>
    <p
      v-else-if="state.result"
      class="table-note"
    >
      Pips left · You {{ pips(state.hands[1]) }} · {{ name }} {{ pips(state.hands[2]) }}
    </p>

    <div
      v-else-if="state.turn === 1 && !legal.length"
      class="table-actions"
    >
      <button
        class="primary"
        @click="emit('change', drawTiles(state))"
      >
        {{ state.stock.length ? "Draw tiles" : "Pass" }}
      </button>
    </div>
  </div>
</template>

<style scoped>
  .domino-mat {
    background: radial-gradient(ellipse at center, #6f6797, #494368);
    border-color: #302d4e;
    padding: 18px 10px;
    display: grid;
    gap: 12px;
    text-align: center;
    font-weight: 600;
    font-size: 14px;
  }

  .tiles {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 7px;
    flex-wrap: wrap;
  }

  .rival .domino-tile {
    width: clamp(32px, 9.5cqw, 48px);
  }

  .chain,
  .empty-label {
    min-height: 142px;
    padding: 12px 4px;
    align-content: center;
    gap: 7px 4px;
  }

  .chain .domino-tile {
    width: clamp(40px, 15cqw, 71px);
  }

  .latest {
    outline: 2px solid #ffdf5f;
    outline-offset: 1px;
  }

  .ends {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
  }

  .ends button {
    border-radius: 12px;
    padding: 10px 14px;
    background: #ffffff26;
  }

  .ends button:enabled {
    background: #ffdf73;
    color: #292441;
  }

  .rack {
    gap: 12px 8px;
  }

  .rack button {
    width: clamp(64px, 12%, 88px);
    border-radius: 8px;
  }

  .rack button:disabled {
    opacity: 0.58;
  }

  .rack button.valid {
    box-shadow: 0 0 0 2px #b6a9fc;
  }

  .rack button.selected,
  .rack button:enabled:hover {
    transform: translateY(-4px);
    box-shadow: 0 0 0 3px var(--violet);
  }

  @container play (max-width: 474px) {
    .domino-mat {
      font-size: 12px;
    }

    .ends button {
      padding: 10px;
    }

    .rack button {
      width: 22%;
    }

    .chain .domino-tile {
      width: 18%;
    }
  }
</style>

<script setup lang="ts">
  import { Waves, X } from "@lucide/vue";
  import { vBoardNavigation } from "~/directives/boardNavigation";
  import { hits, layout, ocean, position, scanArea, sunk, type Fleet } from "./rules";

  const props = defineProps<{
    state: Fleet;
    name: string;
    target?: boolean;
    sonar?: boolean;
    selected?: number;
    vertical?: boolean;
  }>();

  const emit = defineEmits<{ choose: [at: number] }>();

  const waters = computed(() => props.state.waters[props.target ? 2 : 1]);
  const sunkShips = computed(() => sunk(waters.value));
  const knownHits = computed(() => hits(waters.value));

  const lastShot = computed(() => {
    const at = waters.value.shots.at(-1);
    if (at === undefined) return "";
    if (sunkShips.value.some((ship) => ship.includes(at))) return position(at) + " · Sunk";
    return position(at) + (knownHits.value.includes(at) ? " · Hit" : " · Miss");
  });

  const cells = computed(() => {
    const { ships, shots, scan } = waters.value;
    const { placing, result, turn } = props.state;
    const visible = !props.target || result;
    const wrecks = sunkShips.value.flat();
    const area = scan ? scanArea(scan.at) : [];
    const canFire = props.target && turn === 1 && !result;

    return ocean.map((at) => {
      const hit = knownHits.value.includes(at);
      const fired = shots.includes(at);
      const ship = visible ? ships.findIndex((parts) => parts.includes(at)) : -1;

      let label = position(at);
      if (hit) label += " hit";
      else if (fired) label += " miss";
      else if (ship !== -1) label += " ship";

      return {
        at,
        label,
        ship,
        hit,
        fired,
        disabled: !placing && (!canFire || (fired && !props.sonar)),
        classes: {
          hit,
          ship: ship !== -1,
          wreck: wrecks.includes(at),
          recent: shots.at(-1) === at,
          scanned: area.includes(at),
          selected: placing && ship === props.selected,
        },
      };
    });
  });

  const hover = ref(-1);

  watch(
    () => props.state,
    () => {
      hover.value = -1;
    },
  );

  const preview = computed(() => {
    if (hover.value === -1) return [];

    if (props.state.placing && props.selected !== undefined) {
      return layout(waters.value.ships, props.selected, hover.value, !!props.vertical) ?? [];
    }

    return props.sonar ? scanArea(hover.value) : [];
  });
</script>

<template>
  <section :class="{ home: !target && !state.placing }">
    <h3>{{ target ? name + "’s waters" : "Your waters" }}</h3>

    <div
      v-board-navigation
      class="sea"
      role="group"
      :aria-label="target ? 'Target grid' : 'Your grid'"
      @mouseleave="hover = -1"
    >
      <button
        v-for="cell in cells"
        :key="cell.at"
        :aria-label="cell.label"
        :class="[cell.classes, { preview: preview.includes(cell.at) }]"
        :disabled="cell.disabled"
        @mouseenter="hover = cell.at"
        @focus="hover = cell.at"
        @blur="hover = -1"
        @click="emit('choose', cell.at)"
      >
        <i
          v-if="cell.at < 7"
          class="column"
          aria-hidden="true"
          :data-mark="'ABCDEFG'[cell.at]"
        />
        <i
          v-if="cell.at % 7 === 0"
          class="row"
          aria-hidden="true"
          :data-mark="cell.at / 7 + 1"
        />

        <X v-if="cell.hit" />
        <Waves v-else-if="cell.fired" />
        <span
          v-else-if="cell.ship !== -1"
          aria-hidden="true"
          :data-mark="cell.ship + 2"
        />
      </button>
    </div>

    <p v-if="!state.placing">{{ sunkShips.length }} / 3 sunk</p>
    <p
      v-if="lastShot"
      class="shot"
    >
      {{ target ? "You" : name }} · {{ lastShot }}
    </p>
    <p v-if="waters.scan">Sonar · {{ waters.scan.count }} {{ waters.scan.count === 1 ? "section" : "sections" }}</p>
  </section>
</template>

<style scoped>
  .seas h3 {
    font-size: 17px;
    margin-bottom: 26px;
  }

  .seas p {
    font-size: 13px;
    font-weight: 650;
    margin-top: 9px;
  }

  .sea {
    margin-left: 14px;
    display: grid;
    grid-template: repeat(7, 1fr) / repeat(7, 1fr);
    gap: 2px;
    padding: 6px;
    border-radius: 13px;
    background: #276291;
    box-shadow: 0 3px #183d69;
    aspect-ratio: 1;
    container-type: inline-size;
  }

  .sea button {
    background: #ace2ff;
    color: #276291;
    border-radius: 15%;
    font: bold 6cqw var(--display);
    position: relative;
  }

  .sea button i {
    position: absolute;
    color: var(--muted);
    font: 700 11px/1 var(--display);
    pointer-events: none;
  }

  .sea .column {
    top: -21px;
  }

  .sea .row {
    left: -18px;
  }

  .sea svg {
    width: 70%;
    height: 70%;
  }

  .sea .ship {
    background: #44588b;
    color: #fff;
  }

  .sea button.selected {
    background: #6444d9;
  }

  .sea button.hit {
    background: #ff7758;
    color: #fff;
  }

  .sea button.wreck {
    background: #36304d;
    color: #ffbcae;
  }

  .sea button.scanned {
    box-shadow: inset 0 0 0 2px #ffdc4f;
  }

  .sea button.recent {
    outline: 2px solid #fff;
    outline-offset: -3px;
    z-index: 1;
  }

  .sea button:enabled:hover,
  .sea button.preview {
    background: #fff3b7;
    color: #4b4175;
  }

  @container (max-width:460px) {
    .seas h3 {
      font-size: 15px;
    }

    .seas .home p {
      margin-top: 5px;
    }
  }
</style>

<script setup lang="ts">
  import { vBoardNavigation } from "~/directives/boardNavigation";
  import { RotateCw, Shuffle, ScanLine, Crosshair, X, Waves } from "@lucide/vue";
  import {
    fire,
    fleetReady,
    hits,
    layout,
    ocean,
    position,
    randomWaters,
    scanArea,
    setShip,
    sunk,
    vessels,
    type Fleet,
  } from "./rules";

  const props = defineProps<{ state: Fleet; name: string }>();
  const emit = defineEmits<{ change: [s: Fleet] }>();

  const selected = ref(2);
  const vertical = ref(false);

  function alignShip() {
    const ship = props.state.waters[1].ships[selected.value]!;
    vertical.value = ship[1]! - ship[0]! === 7;
  }

  watch(() => props.state.waters[1].ships, alignShip, { immediate: true });

  const sonar = ref(false);
  const hover = ref(-1);
  const invalid = ref(false);

  const fields = computed(() =>
    [2, 1]
      .filter((i) => !props.state.placing || i === 1)
      .map((i) => {
        const side = i as 1 | 2;
        const w = props.state.waters[side];
        const target = side === 2;

        const at = w.shots.at(-1);
        const known = hits(w);
        const destroyed = sunk(w).flat();

        const last =
          at === undefined
            ? ""
            : position(at) + (destroyed.includes(at) ? " · Sunk" : known.includes(at) ? " · Hit" : " · Miss");

        return {
          side,
          target,
          w,
          known,
          destroyed,
          last,
          visible: target && !props.state.result ? [] : w.ships.flat(),
          area: w.scan ? scanArea(w.scan.at) : [],
        };
      }),
  );

  const preview = computed(() => {
    const s = props.state;
    if (hover.value === -1) return [];
    if (s.placing) return layout(s.waters[1].ships, selected.value, hover.value, vertical.value) ?? [];
    return sonar.value ? scanArea(hover.value) : [];
  });

  function choose(at: number) {
    const s = props.state;
    const next = s.placing ? setShip(s, selected.value, at, vertical.value) : fire(s, at, sonar.value);

    invalid.value = next === s;
    if (invalid.value) return;

    sonar.value = false;
    hover.value = -1;
    emit("change", next);
  }

  function selectShip(i: number) {
    invalid.value = false;
    selected.value = i;
    alignShip();
  }

  function rotateShip() {
    invalid.value = false;
    vertical.value = !vertical.value;
  }

  function shuffle() {
    invalid.value = false;
    emit("change", { ...props.state, waters: { ...props.state.waters, 1: randomWaters() } });
  }

  watch(
    () => props.state.placing,
    () => {
      sonar.value = false;
      invalid.value = false;
      hover.value = -1;
    },
  );
</script>

<template>
  <div class="surface tabletop fleet">
    <div
      v-if="state.placing"
      class="ship-list"
    >
      <button
        v-for="(v, i) in vessels"
        :key="v"
        :aria-pressed="i === selected"
        @click="selectShip(i)"
      >
        <span
          ><i
            v-for="n in i + 2"
            :key="n" /></span
        >{{ v }}
      </button>
    </div>

    <div
      v-else-if="!state.result"
      class="tools"
    >
      <button
        :aria-pressed="!sonar"
        :disabled="state.turn === 2"
        @click="sonar = false"
      >
        <Crosshair />Fire
      </button>

      <button
        :aria-pressed="sonar"
        :disabled="state.turn === 2 || !!state.waters[2].scan"
        @click="sonar = true"
      >
        <ScanLine />Sonar · {{ state.waters[2].scan ? 0 : 1 }}
      </button>
    </div>

    <div
      class="seas"
      :class="{ setup: state.placing }"
    >
      <section
        v-for="f in fields"
        :key="f.side"
        :class="{ home: !f.target && !state.placing }"
      >
        <h3>{{ f.target ? name + "’s waters" : "Your waters" }}</h3>

        <div
          v-board-navigation
          class="sea"
          role="group"
          :aria-label="f.target ? 'Target grid' : 'Your grid'"
          @mouseleave="hover = -1"
        >
          <button
            v-for="p in ocean"
            :key="p"
            :aria-label="
              position(p) +
              (f.known.includes(p) ? ' hit' : f.w.shots.includes(p) ? ' miss' : f.visible.includes(p) ? ' ship' : '')
            "
            :class="{
              ship: f.visible.includes(p),
              wreck: f.destroyed.includes(p),
              hit: f.known.includes(p),
              recent: f.w.shots.at(-1) === p,
              scanned: f.area.includes(p),
              preview: (state.placing || f.target) && preview.includes(p),
              selected: state.placing && f.w.ships[selected]!.includes(p),
            }"
            :disabled="
              !state.placing && (!f.target || state.turn === 2 || !!state.result || (!sonar && f.w.shots.includes(p)))
            "
            @mouseenter="(state.placing || f.target) && (hover = p)"
            @focus="hover = p"
            @blur="hover = -1"
            @click="choose(p)"
          >
            <i
              v-if="p < 7"
              class="column"
              aria-hidden="true"
              :data-mark="'ABCDEFG'[p]"
            ></i>

            <i
              v-if="p % 7 === 0"
              class="row"
              aria-hidden="true"
              :data-mark="p / 7 + 1"
            ></i>
            <X v-if="f.known.includes(p)" /><Waves v-else-if="f.w.shots.includes(p)" />
            <span
              v-else-if="f.visible.includes(p)"
              aria-hidden="true"
              :data-mark="f.w.ships.findIndex((a) => a.includes(p)) + 2"
            ></span>
          </button>
        </div>

        <p v-if="!state.placing">{{ sunk(f.w).length }} / 3 sunk</p>
        <p
          v-if="f.last"
          class="shot"
        >
          {{ f.target ? "You" : name }} · {{ f.last }}
        </p>
        <p v-if="f.w.scan">Sonar · {{ f.w.scan.count }} {{ f.w.scan.count === 1 ? "section" : "sections" }}</p>
      </section>
    </div>

    <template v-if="state.placing">
      <p class="table-note">
        {{
          invalid
            ? "That ship won’t fit. Try another square."
            : vessels[selected] +
              " · " +
              (selected + 2) +
              " squares " +
              (vertical ? "down" : "right") +
              " from where you tap."
        }}
      </p>

      <div class="table-actions">
        <button
          class="secondary"
          @click="rotateShip"
        >
          <RotateCw />{{ vertical ? "Down" : "Right" }}
        </button>

        <button
          class="secondary"
          @click="shuffle"
        >
          <Shuffle />Shuffle
        </button>

        <button
          class="primary"
          @click="emit('change', fleetReady(state))"
        >
          Launch fleet
        </button>
      </div>
    </template>

    <p
      v-else-if="sonar"
      class="table-note"
    >
      Spend this turn scanning a square and its eight neighbors. The count includes previous hits.
    </p>
    <p
      v-else
      class="legend"
    >
      <i />Miss<i />Hit<i />Sunk
    </p>
  </div>
</template>

<style scoped>
  .fleet {
    container-type: inline-size;
  }

  .tools,
  .ship-list {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin-bottom: 18px;
  }

  .tools button,
  .ship-list button {
    padding: 9px 18px;
    border: 1px solid var(--line);
    border-radius: 12px;
    font-size: 14px;
    min-height: 41px;
  }

  .ship-list button {
    flex-direction: column;
    flex: 1;
    gap: 6px;
  }

  .tools button[aria-pressed="true"],
  .ship-list button[aria-pressed="true"] {
    border-color: var(--violet);
    color: var(--deep);
    background: var(--lav);
  }

  .tools button:disabled {
    opacity: 0.5;
  }

  .ship-list span {
    display: flex;
    gap: 2px;
  }

  .ship-list i {
    background: #435b95;
    width: 11px;
    height: 11px;
    border-radius: 3px;
  }

  .seas {
    display: grid;
    gap: 18px;
    grid-template-columns: 1.55fr 1fr;
    align-items: center;
    text-align: center;
  }

  .seas.setup {
    grid-template-columns: 1fr;
    max-width: 340px;
    margin: auto;
  }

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

  .legend {
    display: flex;
    justify-content: center;
    gap: 6px;
    margin: 19px 0 3px;
    font-size: 13px;
    align-items: center;
  }

  .legend i {
    border-radius: 4px;
    background: #a4daff;
    width: 14px;
    height: 14px;
    margin-left: 7px;
  }

  .legend i:nth-child(2) {
    background: #ff7758;
  }

  .legend i:nth-child(3) {
    background: #36304d;
  }

  @container (max-width:460px) {
    .seas {
      grid-template-columns: 1fr;
      justify-items: center;
    }

    .seas section {
      width: min(94%, 310px);
    }

    .seas .home {
      width: min(60%, 180px);
    }

    .ship-list button {
      padding: 9px 6px;
      font-size: 13px;
    }

    .tools {
      margin-bottom: 12px;
    }

    .seas h3 {
      font-size: 15px;
    }

    .seas .home p {
      margin-top: 5px;
    }
  }
</style>

<script setup lang="ts">
  import { RotateCw, Shuffle } from "@lucide/vue";
  import { fire, fleetReady, randomWaters, setShip, vessels, type Fleet } from "./rules";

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
  const invalid = ref(false);

  const instruction = computed(() => {
    if (invalid.value) return "That ship won’t fit. Try another square.";

    const direction = vertical.value ? "down" : "right";
    return `${vessels[selected.value]} · ${selected.value + 2} squares ${direction} from where you tap.`;
  });

  function choose(at: number) {
    const s = props.state;
    const next = s.placing ? setShip(s, selected.value, at, vertical.value) : fire(s, at, sonar.value);

    invalid.value = next === s;
    if (invalid.value) return;

    sonar.value = false;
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
    },
  );
</script>

<template>
  <div class="surface tabletop fleet">
    <FleetToolbar
      v-model:sonar="sonar"
      :state="state"
      :selected="selected"
      @select="selectShip"
    />

    <div
      class="seas"
      :class="{ setup: state.placing }"
    >
      <FleetGrid
        v-if="!state.placing"
        target
        :state="state"
        :name="name"
        :sonar="sonar"
        @choose="choose"
      />
      <FleetGrid
        :state="state"
        :name="name"
        :selected="selected"
        :vertical="vertical"
        @choose="choose"
      />
    </div>

    <template v-if="state.placing">
      <p class="table-note">{{ instruction }}</p>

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
  }
</style>

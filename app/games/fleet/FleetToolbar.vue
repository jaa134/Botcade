<script setup lang="ts">
  import { Crosshair, ScanLine } from "@lucide/vue";
  import { vessels, type Fleet } from "./rules";

  defineProps<{ state: Fleet; selected: number }>();
  const emit = defineEmits<{ select: [index: number] }>();
  const sonar = defineModel<boolean>("sonar", { required: true });
</script>

<template>
  <div
    v-if="state.placing"
    class="ship-list"
  >
    <button
      v-for="(v, i) in vessels"
      :key="v"
      :aria-pressed="i === selected"
      @click="emit('select', i)"
    >
      <span>
        <i
          v-for="n in i + 2"
          :key="n"
        />
      </span>
      {{ v }}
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
</template>

<style scoped>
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

  @container (max-width:460px) {
    .ship-list button {
      padding: 9px 6px;
      font-size: 13px;
    }

    .tools {
      margin-bottom: 12px;
    }
  }
</style>

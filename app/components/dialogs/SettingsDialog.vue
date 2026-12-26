<script setup lang="ts">
  import { Gauge, Sparkles, Volume2, PauseCircle } from "@lucide/vue";
  import { gameplaySpeeds, type GameplaySpeed } from "~~/lib/gameplay";

  defineProps<{ soundEnabled: boolean }>();
  const pauseAfterTrick = defineModel<boolean>("pauseAfterTrick", { required: true });
  const gameplaySpeed = defineModel<GameplaySpeed>("gameplaySpeed", { required: true });
  const hints = defineModel<boolean>("hints", { required: true });
  const emit = defineEmits<{ close: []; toggleSound: [] }>();
</script>

<template>
  <BaseModal
    title="Settings"
    @close="emit('close')"
  >
    <button
      class="setting"
      role="switch"
      :aria-checked="soundEnabled"
      @click="emit('toggleSound')"
    >
      <Volume2 />Sound effects<span />
    </button>

    <button
      class="setting"
      role="switch"
      :aria-checked="hints"
      @click="hints = !hints"
    >
      <Sparkles />Show legal moves<span />
    </button>

    <fieldset class="gameplay-speed">
      <legend><Gauge />Gameplay speed</legend>
      <p>Choose how long to watch each bot’s move.</p>

      <div>
        <label
          v-for="speed in gameplaySpeeds"
          :key="speed"
        >
          <input
            v-model="gameplaySpeed"
            type="radio"
            name="gameplay-speed"
            :value="speed"
          />
          {{ speed }}
        </label>
      </div>
    </fieldset>

    <button
      class="setting"
      role="switch"
      :aria-checked="pauseAfterTrick"
      @click="pauseAfterTrick = !pauseAfterTrick"
    >
      <PauseCircle />Pause after each trick<span />
    </button>

    <p class="fine-print">
      In Euchre, Hearts and Oh Hell, keep the cards on the table until you’re ready for the next trick.
    </p>
    <p class="fine-print">
      Legal move hints mark playable cards, squares and destinations. Your progress and preferences stay in this
      browser.
    </p>
  </BaseModal>
</template>

<style scoped>
  .gameplay-speed {
    margin: 18px 0 0;
    border: 0;
    border-bottom: 1px solid var(--line);
    padding: 0 0 18px;
    min-width: 0;
  }

  legend {
    display: flex;
    gap: 15px;
    align-items: center;
    padding: 0;
    font-weight: 650;
  }

  .gameplay-speed p {
    font-size: 14px;
    margin: 6px 0 12px;
  }

  .gameplay-speed div {
    display: flex;
    padding: 4px;
    background: var(--lav);
    border-radius: 14px;
  }

  label {
    flex: 1;
    display: grid;
    place-items: center;
    position: relative;
    cursor: pointer;
    text-transform: capitalize;
    border-radius: 10px;
    min-height: 40px;
    font-size: 15px;
    font-weight: 650;
    color: var(--deep);
  }

  input {
    position: absolute;
    opacity: 0;
  }

  label:has(:checked) {
    background: var(--violet);
    color: white;
  }

  label:has(:focus-visible) {
    outline: 3px solid var(--deep);
    outline-offset: 2px;
  }
</style>

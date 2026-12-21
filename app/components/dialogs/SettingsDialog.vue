<script setup lang="ts">
  import { Sparkles, Volume2, PauseCircle } from "@lucide/vue";

  defineProps<{ soundEnabled: boolean }>();
  const pauseAfterTrick = defineModel<boolean>("pauseAfterTrick", { required: true });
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

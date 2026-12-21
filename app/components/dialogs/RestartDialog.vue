<script setup lang="ts">
  defineProps<{ opponent?: string }>();
  const emit = defineEmits<{ close: []; restart: [] }>();
</script>

<template>
  <BaseModal
    title="Restart this game?"
    @close="emit('close')"
  >
    <p>
      This will clear the current game<span v-if="opponent"> against {{ opponent }}</span
      >. Your stats will stay the same.
    </p>

    <div class="modal-actions">
      <button
        class="secondary"
        @click="emit('close')"
      >
        Keep playing</button
      ><button
        class="primary"
        @click="emit('restart')"
      >
        Restart
      </button>
    </div>
  </BaseModal>
</template>

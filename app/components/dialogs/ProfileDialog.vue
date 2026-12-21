<script setup lang="ts">
  import { Check } from "@lucide/vue";
  import { colors } from "~~/lib/profile";

  const props = defineProps<{ name: string; color: string }>();
  const emit = defineEmits<{ close: []; save: [name: string, color: string] }>();

  const draftName = ref(props.name);
  const draftColor = ref(props.color);

  function saveProfile() {
    emit("save", draftName.value.trim() || "You", draftColor.value);
  }
</script>

<template>
  <BaseModal
    title="Player profile"
    @close="emit('close')"
  >
    <form @submit.prevent="saveProfile">
      <div class="profile-editor">
        <PlayerFace :color="draftColor" />

        <div class="swatches">
          <button
            v-for="(c, i) in colors"
            :key="c"
            type="button"
            :aria-label="'Avatar color ' + (i + 1)"
            :style="{ background: c }"
            @click="draftColor = c"
          >
            <Check v-if="draftColor === c" />
          </button>
        </div>
      </div>

      <label
        >Display name<input
          v-model="draftName"
          maxlength="16"
          placeholder="You"
      /></label>
      <button class="primary full">Save profile</button>
    </form>
  </BaseModal>
</template>

<script setup lang="ts">
  import { gameById } from "~~/lib/catalog";
  import type { Match } from "~~/lib/games";
  import { matchInfo } from "~~/lib/matchInfo";

  const props = defineProps<{ match: Match; skill: number }>();
  const emit = defineEmits<{ close: [] }>();
  const current = computed(() => gameById(props.match.id));
  const now = computed(() => matchInfo(props.match, props.skill));
</script>

<template>
  <BaseModal
    :title="'How to play ' + current.title"
    @close="emit('close')"
  >
    <div class="rule-goal">
      <strong>Goal</strong>
      <p>{{ current.goal }}</p>
    </div>
    <div
      v-if="!match.result"
      class="rule-step"
    >
      <strong>{{ now.status }}</strong>
      <p>{{ now.message }}</p>
    </div>
    <ol>
      <li
        v-for="rule in current.rules"
        :key="rule"
      >
        {{ rule }}
      </li>
    </ol>
    <button
      class="primary full"
      @click="emit('close')"
    >
      Got it
    </button>
  </BaseModal>
</template>
<style scoped>
  .rule-goal {
    padding: 12px 15px;
    background: var(--lav);
    border-radius: 14px;
  }
  .rule-step {
    margin-top: 14px;
  }
  .rule-step strong,
  .rule-goal strong {
    font-size: 17px;
    color: var(--deep);
  }
  .rule-step p,
  .rule-goal p {
    color: var(--ink);
    margin: 4px 0 0;
    line-height: 1.4;
    font-size: 15px;
  }
</style>

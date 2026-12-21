<script setup lang="ts">
  import { ArrowRight } from "@lucide/vue";
  import { competitiveGames } from "~~/lib/catalog";
  import { bots, type GameId } from "~~/lib/games/types";
  import { pairing, type Profile } from "~~/lib/profile";

  const props = defineProps<{ skill: number; profile: Profile }>();
  const emit = defineEmits<{ close: []; launch: [id: GameId, skill: number] }>();

  const bot = computed(() => bots[props.skill]!);
</script>

<template>
  <BaseModal
    :title="'Play against ' + bot.name"
    @close="emit('close')"
  >
    <div class="game-list">
      <button
        v-for="g in competitiveGames"
        :key="g.id"
        @click="emit('launch', g.id, skill)"
      >
        <img
          :src="'/art/' + g.id + '.svg'"
          :style="{ background: g.color }"
          alt=""
        /><strong>{{ g.title }}</strong
        ><small v-if="profile.saves[pairing(g.id, skill)]">Resume</small><ArrowRight />
      </button>
    </div>
  </BaseModal>
</template>

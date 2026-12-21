<script setup lang="ts">
  import { tableBots } from "~~/lib/games/seats";
  import { Play, Check } from "@lucide/vue";
  import { bots, isBotSkill, type GameId } from "~~/lib/games/types";
  import { gameById } from "~~/lib/catalog";
  import { pairing, savedBot, type Profile } from "~~/lib/profile";

  const props = defineProps<{ game: GameId; profile: Profile }>();
  const emit = defineEmits<{ close: []; launch: [id: GameId, skill: number] }>();

  const saved = savedBot(props.profile, props.game);
  const pendingBot = ref(isBotSkill(saved) ? saved : 2);

  const current = computed(() => gameById(props.game));
</script>

<template>
  <BaseModal
    title="Choose a bot"
    @close="emit('close')"
  >
    <div
      class="game-strip"
      :style="{ background: current.color }"
    >
      <img
        :src="'/art/' + game + '.svg'"
        alt=""
      />
      <div>
        <h3>{{ current.title }}</h3>
        <p class="picker-goal">{{ current.goal }}</p>
      </div>
    </div>

    <div class="choices">
      <button
        v-for="b in bots"
        :key="b.id"
        class="mini-bot"
        :aria-pressed="pendingBot === b.skill"
        @click="pendingBot = b.skill"
      >
        <BotFace :bot="b" /><span
          ><strong>{{ b.name }}</strong
          ><small>{{ b.level }}</small></span
        >
        <Check v-if="b.skill === pendingBot" />
      </button>
    </div>

    <p
      v-if="game === 'hearts' || game === 'ohhell' || game === 'president'"
      class="bot-description"
    >
      You’ll play against
      {{
        tableBots(pendingBot)
          .map((b) => b.name)
          .join(", ")
      }}. {{ game === "hearts" ? "Lowest" : "Highest" }} score wins.
    </p>

    <p
      v-else-if="game === 'euchre'"
      class="bot-description"
    >
      You and {{ tableBots(pendingBot)[1]!.name }} play against {{ bots[pendingBot]!.name }} and
      {{ tableBots(pendingBot)[2]!.name }}.
    </p>
    <p
      v-else
      class="bot-description"
    >
      <strong>{{ bots[pendingBot]!.style }}</strong> · {{ bots[pendingBot]!.info }}
    </p>

    <button
      class="primary full"
      @click="emit('launch', game, pendingBot)"
    >
      <Play />{{ profile.saves[pairing(game, pendingBot)] ? "Resume game" : "Start game" }}
    </button>
  </BaseModal>
</template>

<style scoped>
  .game-strip {
    padding: 10px 12px 10px 0;
    gap: 6px;
  }

  .game-strip img {
    width: clamp(68px, 20vw, 94px);
  }

  .picker-goal {
    font-size: 14px;
    line-height: 1.35;
    margin: 3px 0 0;
    color: #474359;
  }

  @media (max-width: 560px) and (max-height: 650px) {
    .game-strip {
      margin-bottom: 14px;
      padding-block: 8px;
    }

    .bot-description {
      margin-top: 12px;
      min-height: 0;
    }

    .bot-description + .primary {
      margin-top: 14px;
    }
  }
</style>

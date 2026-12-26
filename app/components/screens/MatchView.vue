<script setup lang="ts">
  import type { Component } from "vue";
  import { ArrowLeft, CircleHelp, RotateCcw } from "@lucide/vue";
  import { gameById, isSolo } from "~~/lib/catalog";
  import { bots } from "~~/lib/games/types";
  import type { Match } from "~~/lib/games";
  import type { Profile } from "~~/lib/profile";
  import type { MatchInfo } from "~~/lib/matchInfo";

  const props = defineProps<{
    match: Match;
    board: Component;
    info: MatchInfo;
    profile: Profile;
    skill: number;
    botError: boolean;
    botActive: boolean;
    undoAvailable: boolean;
  }>();

  const emit = defineEmits<{
    back: [];
    rules: [];
    retry: [];
    restart: [];
    changeBot: [];
    undo: [];
    confirmRestart: [];
    audioReady: [];
    change: [match: Match];
  }>();

  usePlayPosition();

  const turn = useTemplateRef("turn");
  const turnOffscreen = ref(false);

  onMounted(() => {
    const observer = new IntersectionObserver(([entry]) => {
      turnOffscreen.value = !entry?.isIntersecting;
    });

    observer.observe(turn.value!);
    onBeforeUnmount(() => observer.disconnect());
  });

  const reviewing = ref(false);
  const pendingEight = ref<number | null>(null);

  watch(
    () => props.match,
    () => {
      reviewing.value = false;
      pendingEight.value = null;
    },
  );

  const bot = computed(() => bots[props.skill]!);
  const game = computed(() => props.match.id);

  const opponentSide = computed(() => {
    const roles: Partial<Record<Match["id"], string>> = {
      tic: "O",
      four: "Yellow",
      chess: "Black",
      checkers: "Black",
      reversi: "White",
      boxes: "Coral · ♥",
      mancala: "Top row",
    };

    return roles[game.value] ?? bot.value?.level;
  });

  const solo = computed(() => isSolo(game.value));
  const current = computed(() => gameById(game.value));

  const inputs = computed(() => {
    const options = {
      name: bot.value?.name,
      skill: props.skill,
      hints: props.profile.hints,
      pauseAfterTrick: props.profile.pauseAfterTrick,
      reviewing: reviewing.value,
      pending: pendingEight.value,
    };

    return Object.fromEntries(current.value.inputs.map((k) => [k, options[k]]));
  });
</script>

<template>
  <section
    ref="matchPage"
    class="match-page"
  >
    <div class="match-header">
      <button
        class="text-button"
        @click="emit('back')"
      >
        <ArrowLeft />Games
      </button>
      <h1 :class="{ long: game === 'rps' || game === 'minesweeper' }">{{ current.title }}</h1>
      <button
        class="text-button"
        @click="emit('rules')"
      >
        <CircleHelp /><span>How to play</span>
      </button>
    </div>

    <div
      class="match-layout"
      :class="{ wide: info.wide }"
    >
      <aside
        class="surface players"
        :class="{ compact: game === 'euchre' && !match.result }"
      >
        <div
          v-if="match.id === 'freecell' || match.id === 'solitaire' || match.id === 'minesweeper'"
          class="solo-summary"
        >
          <PlayerFace :color="profile.color" />
          <div>
            <strong>Solo</strong><small>{{ match.moves }} {{ match.moves === 1 ? "move" : "moves" }}</small>
          </div>
        </div>
        <LazyTrickScore
          v-else-if="
            match.id === 'hearts' || match.id === 'euchre' || match.id === 'ohhell' || match.id === 'president'
          "
          :state="match"
          :skill="skill"
          :player="profile.name"
          :color="profile.color"
        />

        <div
          v-else
          class="versus"
        >
          <div
            class="person"
            :class="{ playing: !match.result && match.turn === 1 && !('phase' in match && match.phase === 'round') }"
          >
            <PlayerFace :color="profile.color" />
            <strong>{{ profile.name }}</strong>
            <small>{{ current.side }}</small>
            <b
              v-if="info.score"
              class="tally you"
              :class="game"
            >
              {{ info.score.labels[0] }}
            </b>
          </div>

          <b>vs</b>

          <div
            class="person"
            :class="{
              playing: !match.result && match.turn === 2 && (match.id !== 'blackjack' || match.phase !== 'dealer'),
            }"
          >
            <BotFace :bot="bot" />
            <strong>{{ bot.name }}</strong>
            <small>{{ opponentSide }}</small>
            <b
              v-if="info.score"
              class="tally opponent"
              :class="game"
            >
              {{ info.score.labels[1] }}
            </b>
          </div>
        </div>

        <div
          ref="turn"
          class="turn"
          aria-live="polite"
        >
          <template v-if="botError">
            <h3>Bot paused</h3>
            <button
              class="secondary"
              @click="emit('retry')"
            >
              Try again
            </button>
          </template>

          <template v-else-if="pendingEight !== null">
            <h2>Choose a suit</h2>
            <p>Your eight sets the suit for the next turn.</p>
          </template>

          <template v-else-if="reviewing">
            <h2>Last trick</h2>
            <p>Return to the current trick to play your card.</p>
          </template>

          <template v-else>
            <h2>{{ info.status }}</h2>
            <p>{{ info.message }}</p>
          </template>

          <div
            v-if="botActive"
            class="bot-activity"
            :class="{ floating: turnOffscreen }"
            role="progressbar"
            :aria-label="info.status"
          >
            <span
              v-if="turnOffscreen"
              aria-hidden="true"
              >{{ info.status }}</span
            >
          </div>
        </div>

        <div class="match-buttons">
          <template v-if="match.result">
            <button
              class="primary"
              @click="emit('restart')"
            >
              <RotateCcw />{{ solo ? "New game" : "Rematch" }}
            </button>

            <button
              v-if="!solo"
              class="secondary"
              @click="emit('changeBot')"
            >
              Change bot
            </button>
          </template>

          <template v-else>
            <button
              v-if="current.canUndo"
              class="secondary"
              :disabled="!undoAvailable"
              @click="emit('undo')"
            >
              <RotateCcw />Undo
            </button>

            <button
              class="secondary"
              tabindex="0"
              @click="emit('confirmRestart')"
            >
              Restart
            </button>
          </template>
        </div>
      </aside>

      <div
        ref="playArea"
        class="play-area"
        @pointerdown="emit('audioReady')"
      >
        <component
          :is="board"
          :key="game"
          :state="match"
          v-bind="inputs"
          @change="emit('change', $event)"
          @update:reviewing="reviewing = $event"
          @update:pending="pendingEight = $event"
        />
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
  import { ArrowLeft, CircleHelp, RotateCcw } from "@lucide/vue";
  import { gameById, isSolo } from "~~/lib/catalog";
  import { bots } from "~~/lib/games/types";
  import type { Match } from "~~/lib/games";
  import type { Profile } from "~~/lib/profile";
  import { matchInfo } from "~~/lib/matchInfo";

  const props = defineProps<{
    match: Match;
    profile: Profile;
    skill: number;
    botError: boolean;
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
  const info = computed(() => matchInfo(props.match, props.skill));
</script>
<template>
  <section class="match-page">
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
        <TrickScore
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
            <PlayerFace :color="profile.color" /><strong>{{ profile.name }}</strong
            ><small>{{ current.side }}</small>
            <b
              v-if="info.score"
              class="tally you"
              :class="game"
              >{{ info.score.labels[0] }}</b
            >
          </div>
          <b>vs</b>
          <div
            class="person"
            :class="{
              playing: !match.result && match.turn === 2 && (match.id !== 'blackjack' || match.phase !== 'dealer'),
            }"
          >
            <BotFace :bot="bot" /><strong>{{ bot.name }}</strong
            ><small>{{ opponentSide }}</small>
            <b
              v-if="info.score"
              class="tally opponent"
              :class="game"
              >{{ info.score.labels[1] }}</b
            >
          </div>
        </div>
        <div
          class="turn"
          aria-live="polite"
        >
          <template v-if="botError"
            ><h3>Bot paused</h3>
            <button
              class="secondary"
              @click="emit('retry')"
            >
              Try again
            </button></template
          >
          <template v-else-if="pendingEight !== null"
            ><h2>Choose a suit</h2>
            <p>Your eight sets the suit for the next turn.</p></template
          >
          <template v-else-if="reviewing"
            ><h2>Last trick</h2>
            <p>Return to the current trick to play your card.</p></template
          >
          <template v-else
            ><h2>{{ info.status }}</h2>
            <p>{{ info.message }}</p></template
          >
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
              @click="emit('confirmRestart')"
            >
              Restart
            </button>
          </template>
        </div>
      </aside>
      <div
        class="play-area"
        @pointerdown="emit('audioReady')"
      >
        <MinesweeperBoard
          v-if="match.id === 'minesweeper'"
          :state="match"
          @change="emit('change', $event)"
        />
        <PatienceTable
          v-else-if="match.id === 'freecell' || match.id === 'solitaire'"
          :key="match.id"
          :state="match"
          :hints="profile.hints"
          @change="emit('change', $event)"
        />
        <GinTable
          v-else-if="match.id === 'gin'"
          :state="match"
          :name="bot.name"
          @change="emit('change', $event)"
        />
        <BlackjackTable
          v-else-if="match.id === 'blackjack'"
          :state="match"
          :name="bot.name"
          @change="emit('change', $event)"
        />
        <PresidentTable
          v-else-if="match.id === 'president'"
          :state="match"
          :skill="skill"
          :hints="profile.hints"
          @change="emit('change', $event)"
        />
        <DiceTable
          v-else-if="match.id === 'dice'"
          :state="match"
          :name="bot.name"
          @change="emit('change', $event)"
        />
        <ReversiBoard
          v-else-if="match.id === 'reversi'"
          :state="match"
          :hints="profile.hints"
          @change="emit('change', $event)"
        />
        <MancalaBoard
          v-else-if="match.id === 'mancala'"
          :state="match"
          :name="bot.name"
          :hints="profile.hints"
          @change="emit('change', $event)"
        />
        <BoxesBoard
          v-else-if="match.id === 'boxes'"
          :hints="profile.hints"
          :state="match"
          @change="emit('change', $event)"
        />
        <TrickTable
          v-else-if="match.id === 'hearts' || match.id === 'euchre' || match.id === 'ohhell'"
          :key="match.id"
          v-model:reviewing="reviewing"
          :pause-after-trick="profile.pauseAfterTrick"
          :state="match"
          :skill="skill"
          :hints="profile.hints"
          @change="emit('change', $event)"
        />
        <EightsTable
          v-else-if="match.id === 'eights'"
          v-model:pending="pendingEight"
          :state="match"
          :name="bot.name"
          :hints="profile.hints"
          @change="emit('change', $event)"
        />
        <DominoTable
          v-else-if="match.id === 'dominoes'"
          :state="match"
          :name="bot.name"
          :hints="profile.hints"
          @change="emit('change', $event)"
        />
        <FleetBoard
          v-else-if="match.id === 'fleet'"
          :state="match"
          :name="bot.name"
          @change="emit('change', $event)"
        />
        <SignTable
          v-else-if="match.id === 'rps'"
          :state="match"
          :name="bot.name"
          @change="emit('change', $event)"
        />
        <LineBoard
          v-else-if="match.id === 'four' || match.id === 'tic'"
          :name="bot.name"
          :state="match"
          @change="emit('change', $event)"
        />
        <PieceBoard
          v-else-if="match.id === 'chess' || match.id === 'checkers'"
          :state="match"
          :hints="profile.hints"
          @change="emit('change', $event)"
        />
      </div>
    </div>
  </section>
</template>

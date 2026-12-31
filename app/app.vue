<script setup lang="ts">
  import type { Component } from "vue";
  import { gameById, games, isSolo, competitiveGames } from "~~/lib/catalog";
  import { bots, pick, isBotSkill, type GameId } from "~~/lib/games/types";
  import type { Match } from "~~/lib/games";
  import { pairing, savedBot, soloSeat, toggleFavorite } from "~~/lib/profile";

  type Screen = "games" | "bots" | "stats" | "match";
  type Panel = "chooseBot" | "chooseGame" | "rules" | "restart" | "settings" | "profile" | null;

  const views = import.meta.glob<{ default: Component }>("./games/*/*{Board,Table}.vue");
  const board = shallowRef<Component>();
  const loading = ref(false);
  const loadError = ref(false);

  let navigation = 0;
  const route = useRoute();
  const router = useRouter();

  const introActive = ref(true);
  const panel = ref<Panel>(null);
  const screen = ref<Screen>("games");
  const filter = ref("All games");
  const statsBot = ref(-1);

  const pendingGame = ref<GameId>("checkers");
  const pendingBot = ref(2);

  const { profile, storageFailed, ready } = usePlayerProfile((pair) => {
    if (screen.value === "match" && (pair === null || pair === activePair.value)) {
      // Stop the previous tab's bot and undo stack before it can overwrite the new position.
      changeScreen("games");
      navigate("games");
    }
  });

  const {
    match,
    info,
    skill,
    key: activePair,
    open: openMatch,
    restart,
    commit,
    undo,
    undoAvailable,
  } = useMatch(profile);

  const { audioReady, sound, playMove } = useGameSound(profile);

  const { botError, botActive, retry } = useBotTurn(
    match,
    skill,
    () => profile.gameplaySpeed,
    () => {
      const s = match.value;

      return (
        !s ||
        introActive.value ||
        loading.value ||
        screen.value !== "match" ||
        !!panel.value ||
        (profile.pauseAfterTrick && "phase" in s && s.phase === "collect")
      );
    },
    move,
  );

  const bot = computed(() => (skill.value === soloSeat ? undefined : bots[skill.value]));

  function move(state: Match) {
    if (!match.value || loading.value) return;

    const player = match.value.turn;
    if (commit(state)) playMove(player, state.result);
  }

  function saveProfile(name: string, color: string) {
    profile.name = name;
    profile.color = color;
    panel.value = null;
  }

  function selectGame(id: GameId) {
    if (isSolo(id)) return launch(id, soloSeat);

    pendingGame.value = id;
    panel.value = "chooseBot";
  }

  function selectBot(i: number) {
    pendingBot.value = i;
    panel.value = "chooseGame";
  }

  function restartMatch() {
    panel.value = null;
    restart();
  }

  function launch(id: GameId, opponent: number) {
    audioReady();
    navigate(pairing(id, opponent));
  }

  function quick() {
    const available = competitiveGames.filter((g) => savedBot(profile, g.id) === undefined);
    launch(pick(available.length ? available : competitiveGames).id, pick([...bots]).skill);
  }

  function changeScreen(next: Screen) {
    panel.value = null;
    screen.value = next;
    window.scrollTo(0, 0);
  }

  function navigate(destination: string) {
    const hash = "#" + destination;
    if (route.hash === hash) showRoute();
    else void router.push({ path: route.path, query: route.query, hash });
  }

  async function showRoute() {
    const request = ++navigation;
    loadError.value = false;
    loading.value = false;

    const hash = route.hash.slice(1);
    const parts = /^([a-z]+)(?:-(\d+))?$/.exec(hash);
    const game = games.find((g) => g.id === parts?.[1]);
    const opponent = game && isSolo(game.id) ? soloSeat : Number(parts?.[2]);

    if (game && (opponent === soloSeat || isBotSkill(opponent))) {
      const entry = gameById(game.id);
      loading.value = true;

      try {
        const view = views["./games/" + entry.view + ".vue"];
        if (!view) throw new Error("Unknown board " + entry.view);

        const [rules, component] = await Promise.all([entry.load(), view()]);

        // A back navigation or a second choice cancels the pending open.
        if (request !== navigation) return;

        board.value = component.default;
        openMatch(game.id, opponent, rules);
        changeScreen("match");
      } catch {
        if (request !== navigation) return;

        changeScreen("games");
        loadError.value = true;
      } finally {
        if (request === navigation) loading.value = false;
      }
    } else changeScreen(hash === "bots" || hash === "stats" ? hash : "games");
  }

  onMounted(showRoute);
  watch(() => route.hash, showRoute);
</script>

<template>
  <LaunchIntro
    v-if="introActive"
    @finished="introActive = false"
  />

  <AppHeader
    :class="{ 'in-match': screen === 'match' }"
    :active="screen === 'match' ? 'games' : screen"
    :sound-enabled="profile.sound"
    :color="profile.color"
    @navigate="navigate"
    @toggle-sound="sound"
    @settings="panel = 'settings'"
    @profile="panel = 'profile'"
  />

  <main
    class="wrap"
    :data-ready="ready"
  >
    <p
      v-if="storageFailed"
      role="alert"
    >
      Browser storage is unavailable. Progress will last for this visit only.
    </p>

    <p
      v-if="loadError"
      role="alert"
    >
      This game couldn’t load.
      <button
        class="secondary"
        @click="showRoute"
      >
        Try again
      </button>
    </p>

    <GameLibrary
      v-if="screen === 'games'"
      v-model:filter="filter"
      :profile="profile"
      @choose-game="selectGame"
      @choose-bot="selectBot"
      @roster="navigate('bots')"
      @quick="quick"
      @favorite="toggleFavorite(profile, $event)"
    />

    <LazyBotRoster
      v-else-if="screen === 'bots'"
      @choose-bot="selectBot"
    />

    <LazyPlayerStats
      v-else-if="screen === 'stats'"
      v-model:opponent="statsBot"
      :history="profile.history"
      @choose-game="selectGame"
      @launch="launch"
    />

    <LazyMatchView
      v-else-if="board && match && info"
      :info="info"
      :board="board"
      :match="match"
      :profile="profile"
      :skill="skill"
      :bot-error="botError"
      :bot-active="botActive"
      :undo-available="undoAvailable"
      @back="navigate('games')"
      @rules="panel = 'rules'"
      @retry="retry"
      @restart="restartMatch"
      @change-bot="match && selectGame(match.id)"
      @undo="undo"
      @confirm-restart="panel = 'restart'"
      @audio-ready="audioReady"
      @change="move"
    />
  </main>

  <LazyBotPicker
    v-if="panel === 'chooseBot'"
    :game="pendingGame"
    :profile="profile"
    @close="panel = null"
    @launch="launch"
  />

  <LazyGamePicker
    v-else-if="panel === 'chooseGame'"
    :skill="pendingBot"
    :profile="profile"
    @close="panel = null"
    @launch="launch"
  />

  <ProfileDialog
    v-else-if="panel === 'profile'"
    :name="profile.name"
    :color="profile.color"
    @close="panel = null"
    @save="saveProfile"
  />

  <LazyRulesDialog
    v-else-if="panel === 'rules' && match && info"
    :match="match"
    :info="info"
    @close="panel = null"
  />

  <RestartDialog
    v-else-if="panel === 'restart'"
    :opponent="bot?.name"
    @close="panel = null"
    @restart="restartMatch"
  />

  <SettingsDialog
    v-else-if="panel === 'settings'"
    v-model:hints="profile.hints"
    v-model:gameplay-speed="profile.gameplaySpeed"
    v-model:pause-after-trick="profile.pauseAfterTrick"
    :sound-enabled="profile.sound"
    @toggle-sound="sound"
    @close="panel = null"
  />
</template>

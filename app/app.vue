<script setup lang="ts">
  import { games, isSolo, competitiveGames } from "~~/lib/catalog";
  import { bots, pick, type GameId } from "~~/lib/games/types";
  import type { Match } from "~~/lib/games";
  import { pairing, savedBot, soloSeat, toggleFavorite } from "~~/lib/profile";

  type Screen = "games" | "bots" | "stats" | "match";
  type Panel = "chooseBot" | "chooseGame" | "rules" | "restart" | "settings" | "profile" | null;
  const route = useRoute();
  const router = useRouter();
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
  const { match, skill, key: activePair, open: openMatch, restart, commit, undo, undoAvailable } = useMatch(profile);
  const { audioReady, sound, playMove } = useGameSound(profile);
  const { botError, retry } = useBotTurn(
    match,
    skill,
    () => {
      const s = match.value;
      return (
        screen.value !== "match" || !!panel.value || (profile.pauseAfterTrick && "phase" in s && s.phase === "collect")
      );
    },
    move,
  );
  const bot = computed(() => bots[skill.value]);

  function move(state: Match) {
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

  function showRoute() {
    const hash = route.hash.slice(1);
    const parts = /^([a-z]+)(?:-(\d+))?$/.exec(hash);
    const game = games.find((g) => g.id === parts?.[1]);
    const opponent = game && isSolo(game.id) ? soloSeat : Number(parts?.[2]);
    if (game && (opponent === soloSeat || bots[opponent])) {
      openMatch(game.id, opponent);
      changeScreen("match");
    } else changeScreen(hash === "bots" || hash === "stats" ? hash : "games");
  }
  onMounted(showRoute);
  watch(() => route.hash, showRoute);
</script>
<template>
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
    <BotRoster
      v-else-if="screen === 'bots'"
      @choose-bot="selectBot"
    />
    <PlayerStats
      v-else-if="screen === 'stats'"
      v-model:opponent="statsBot"
      :history="profile.history"
      @choose-game="selectGame"
      @launch="launch"
    />
    <MatchView
      v-else
      :match="match"
      :profile="profile"
      :skill="skill"
      :bot-error="botError"
      :undo-available="undoAvailable"
      @back="navigate('games')"
      @rules="panel = 'rules'"
      @retry="retry"
      @restart="restartMatch"
      @change-bot="selectGame(match.id)"
      @undo="undo"
      @confirm-restart="panel = 'restart'"
      @audio-ready="audioReady"
      @change="move"
    />
  </main>
  <BotPicker
    v-if="panel === 'chooseBot'"
    :game="pendingGame"
    :profile="profile"
    @close="panel = null"
    @launch="launch"
  />
  <GamePicker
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
  <RulesDialog
    v-else-if="panel === 'rules'"
    :match="match"
    :skill="skill"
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
    v-model:pause-after-trick="profile.pauseAfterTrick"
    :sound-enabled="profile.sound"
    @toggle-sound="sound"
    @close="panel = null"
  />
</template>

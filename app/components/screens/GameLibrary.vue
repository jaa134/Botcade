<script setup lang="ts">
  import { Heart, Clock3, Play, Shuffle, ArrowRight } from "@lucide/vue";
  import { games, isSolo } from "~~/lib/catalog";
  import { bots, type GameId } from "~~/lib/games/types";
  import { savedBot, type Profile } from "~~/lib/profile";

  const props = defineProps<{ profile: Profile }>();

  const emit = defineEmits<{
    chooseGame: [id: GameId];
    chooseBot: [skill: number];
    favorite: [id: GameId];
    quick: [];
    roster: [];
  }>();

  const filter = defineModel<string>("filter", { required: true });

  const filters = ["All games", "Board", "Cards", "Dice & more", "Solo", "Favorites"];

  const visible = computed(() =>
    games.filter(
      (g) =>
        filter.value === "All games" ||
        (filter.value === "Solo"
          ? isSolo(g.id)
          : filter.value === "Favorites"
            ? props.profile.favorites.includes(g.id)
            : g.category === filter.value),
    ),
  );
</script>

<template>
  <section class="hero">
    <img
      src="/art/hero.svg"
      alt=""
      class="mascot"
    />

    <div class="hero-text">
      <h1>Ready to play?</h1>
      <p>Challenge a bot or play solo.</p>
      <button
        class="primary quick"
        @click="emit('quick')"
      >
        <Shuffle />Quick play
      </button>
    </div>
  </section>

  <section class="shelf">
    <div class="section-heading library-heading">
      <h2>Game library</h2>

      <div class="filters">
        <button
          v-for="option in filters"
          :key="option"
          :aria-pressed="filter === option"
          @click="filter = option"
        >
          <Heart v-if="option === 'Favorites'" />{{ option }}
        </button>
      </div>
    </div>

    <div
      v-if="visible.length"
      class="games-grid"
    >
      <article
        v-for="g in visible"
        :key="g.id"
        class="game-card"
        :class="g.id + '-card'"
      >
        <button
          class="pick-game"
          @click="emit('chooseGame', g.id)"
        >
          <span
            class="game-art"
            :style="{ background: g.color }"
            ><img
              :src="'/art/' + g.id + '.svg'"
              alt=""
          /></span>

          <span class="card-info">
            <span
              ><strong>{{ g.title }}</strong
              ><small
                v-if="savedBot(profile, g.id) !== undefined"
                class="resume"
                ><Play />Resume</small
              ><small v-else><Clock3 />{{ isSolo(g.id) ? "Solo · " : "" }}{{ g.time }}</small></span
            >

            <span class="play-dot"><Play /></span>
          </span>
        </button>

        <button
          class="fav"
          :aria-label="'Favorite ' + g.title"
          :aria-pressed="profile.favorites.includes(g.id)"
          @click="emit('favorite', g.id)"
        >
          <Heart />
        </button>
      </article>
    </div>

    <div
      v-else
      class="empty"
    >
      <Heart />
      <h3>No favorites yet</h3>
      <p>Use the heart on a game to save it here.</p>
      <button
        class="secondary"
        @click="filter = 'All games'"
      >
        Browse games
      </button>
    </div>
  </section>

  <section class="shelf lineup">
    <div class="section-heading">
      <h2>Meet the bots</h2>
      <button
        class="text-button"
        @click="emit('roster')"
      >
        View all <ArrowRight />
      </button>
    </div>

    <div class="bot-row">
      <button
        v-for="b in bots"
        :key="b.id"
        class="mini-bot"
        @click="emit('chooseBot', b.skill)"
      >
        <BotFace :bot="b" /><span
          ><strong>{{ b.name }}</strong
          ><small
            ><span
              class="level-bars"
              :class="b.level"
              ><i /><i /><i /></span
            >{{ b.level }}</small
          ></span
        >
      </button>
    </div>
  </section>
</template>

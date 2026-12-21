<script setup lang="ts">
  import { tableBots } from "~~/lib/games/seats";
  import { trickTotals, type Tricks } from "~/games/tricks/rules";
  import type { President } from "~/games/president/rules";

  const props = defineProps<{ state: Tricks | President; skill: number; color: string; player: string }>();

  const totals = computed(() => (props.state.id === "hearts" ? trickTotals(props.state) : []));
</script>

<template>
  <div class="scoreboard versus">
    <div
      v-for="(who, i) in [null, ...tableBots(skill)]"
      :key="i"
      :class="{ current: state.phase !== 'round' && i === state.seat }"
    >
      <BotFace
        v-if="who"
        :bot="who"
      /><PlayerFace
        v-else
        :color="color"
      />
      <span>{{ who?.name || player }}</span>
      <b v-if="state.id === 'ohhell' || state.id === 'president'">{{ state.scores[i] }} pts</b>
      <b v-else-if="state.id === 'hearts'"
        >{{ state.scores[i] }}<em v-if="state.phase !== 'round' && totals[i]"> +{{ totals[i] }}</em></b
      >
      <b
        v-else-if="i !== 0 || player !== 'You'"
        :class="i % 2 ? 'rival' : 'ally'"
        >{{ i % 2 ? "Rival" : i === 2 ? "Partner" : "You" }}</b
      >
    </div>

    <p v-if="state.id === 'euchre'">Us {{ state.scores[0] }} · Them {{ state.scores[1] }}<br />First to 10</p>
    <p v-else-if="state.id !== 'hearts'">Highest score wins</p>
    <p v-else>Lowest wins · End at 100</p>
  </div>
</template>

<style scoped>
  .scoreboard.versus {
    display: grid;
    width: 100%;
    gap: 4px;
    grid-template-columns: minmax(0, 1fr);
  }

  .scoreboard > div {
    padding: 5px 8px;
    display: flex;
    align-items: center;
    gap: 9px;
    border-radius: 12px;
    font: 650 16px var(--display);
  }

  .scoreboard > div.current {
    background: #f0ebff;
    color: var(--deep);
  }

  .scoreboard span:not(.bot-face, .player-face) {
    max-width: 55%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .scoreboard .bot-face,
  .scoreboard .player-face {
    width: 33px;
    margin: 0;
  }

  .scoreboard b {
    white-space: nowrap;
    margin-left: auto;
    color: var(--ink);
    font-size: 15px;
  }

  .scoreboard em {
    color: #bc3448;
    font-size: 13px;
    font-style: normal;
  }

  .scoreboard b.rival,
  .scoreboard b.ally {
    font-size: 12px;
    color: #b43c37;
  }

  .scoreboard b.ally {
    color: var(--deep);
  }

  .scoreboard p {
    font-size: 14px;
    margin-top: 4px;
    font-weight: 650;
  }

  @media (max-width: 840px), (max-width: 950px) and (max-height: 500px) {
    .compact .scoreboard.versus > div {
      display: none;
    }

    .compact .scoreboard.versus {
      grid-row: 1;
      gap: 0;
    }

    .scoreboard > div {
      padding: 3px 4px;
      gap: 5px;
      font-size: 14px;
    }

    .scoreboard .bot-face,
    .scoreboard .player-face {
      width: 23px;
    }

    .scoreboard b,
    .scoreboard p {
      font-size: 12px;
    }

    .scoreboard b.ally,
    .scoreboard b.rival,
    .scoreboard em {
      font-size: 10px;
    }
  }
</style>

<script setup lang="ts">
  import { Trophy, Swords, Handshake } from "@lucide/vue";
  import { bots, type GameId } from "~~/lib/games/types";
  import { summarize, soloSeat, type RecordEntry } from "~~/lib/profile";

  const props = defineProps<{ history: RecordEntry[] }>();
  const emit = defineEmits<{ chooseGame: [id: GameId]; launch: [id: GameId, skill: number] }>();
  const statsBot = defineModel<number>("opponent", { required: true });

  const stats = computed(() => summarize(props.history, statsBot.value));
</script>

<template>
  <div class="section-heading page-title">
    <div>
      <h1>Your stats</h1>
      <p>Completed matches on this device</p>
    </div>

    <select
      v-model="statsBot"
      aria-label="Filter by opponent"
    >
      <option :value="-1">All games</option>
      <option :value="soloSeat">Solo</option>
      <option
        v-for="b in bots"
        :key="b.id"
        :value="b.skill"
      >
        {{ b.name }}
      </option>
    </select>
  </div>

  <div class="stat-row">
    <article class="surface">
      <Swords />
      <div>
        <span>Games played</span>
        <h2>{{ stats.totals.played }}</h2>
      </div>
    </article>

    <article class="surface">
      <Trophy />
      <div>
        <span>Wins</span>
        <h2>{{ stats.totals.wins }}</h2>
      </div>
    </article>

    <article class="surface">
      <Handshake />
      <div>
        <span>Draws</span>
        <h2>{{ stats.totals.draws }}</h2>
      </div>
    </article>
  </div>

  <div class="surface stats-table">
    <table>
      <thead>
        <tr>
          <th>Game</th>
          <th>Won</th>
          <th>Lost</th>
          <th>Drawn</th>
          <th>Win rate</th>
        </tr>
      </thead>

      <tbody>
        <tr
          v-for="g in stats.rows"
          :key="g.id"
        >
          <th>
            <button @click="statsBot < 0 ? emit('chooseGame', g.id) : emit('launch', g.id, statsBot)">
              <img
                :src="'/art/' + g.id + '.svg'"
                :style="{ background: g.color }"
                alt=""
              />{{ g.title }}
            </button>
          </th>

          <td>{{ g.wins }}</td>
          <td>{{ g.losses }}</td>
          <td>{{ g.draws }}</td>
          <td>{{ g.played ? Math.round((g.wins * 100) / g.played) + "%" : "—" }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

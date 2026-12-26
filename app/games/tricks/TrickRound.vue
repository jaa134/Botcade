<script setup lang="ts">
  import { seatName } from "~~/lib/games/seats";
  import { nextDeal, handSizes, type Tricks } from "./rules";
  import { suits } from "~~/lib/games/cards";
  import { roundReason, trickReport } from "./match";

  const props = defineProps<{ state: Tricks; skill: number }>();
  const emit = defineEmits<{ change: [state: Tricks] }>();

  const playerName = (i: number) => seatName(i, props.skill);
  const last = computed(() => trickReport(props.state, props.state.previous, props.skill));

  const hearts = computed(() => props.state.id === "hearts");
  const ohHell = computed(() => props.state.id === "ohhell");
  const partnerTricks = computed(() => props.state.taken[0]! + props.state.taken[2]!);

  const winCondition = computed(() => {
    if (ohHell.value) return "Highest total wins.";
    if (hearts.value) return "Lowest total wins.";
    return "First team to 10 wins.";
  });

  const outcome = computed(() => {
    const s = props.state;
    if (ohHell.value) return "Hand " + (s.deal + 1) + " of " + handSizes.length;

    if (hearts.value) {
      const moon = s.taken.indexOf(26);
      return moon >= 0 ? playerName(moon) + " shot the moon!" : "Hand " + (s.deal + 1) + " complete";
    }

    if (!s.points[s.maker]) return teamName(s.maker + 1) + " scored 2";
    return teamName(s.maker) + " scored " + s.points[s.maker];
  });

  const teamName = (i: number) => (i % 2 ? "Their team" : "Your team");
</script>

<template>
  <div class="round-panel">
    <h3>{{ outcome }}</h3>
    <p class="summary">{{ roundReason(state, skill) }}</p>

    <table v-if="ohHell">
      <thead>
        <tr>
          <th>Player</th>
          <th>Bid</th>
          <th>Won</th>
          <th>Pts</th>
          <th>Total</th>
        </tr>
      </thead>

      <tbody>
        <tr
          v-for="(score, i) in state.scores"
          :key="i"
        >
          <th>{{ playerName(i) }}</th>
          <td>{{ state.bids[i] }}</td>
          <td>{{ state.taken[i] }}</td>
          <td>+{{ state.points[i] }}</td>
          <td>{{ score }}</td>
        </tr>
      </tbody>
    </table>

    <table v-else-if="hearts">
      <thead>
        <tr>
          <th>Player</th>
          <th>Hand</th>
          <th>Total</th>
        </tr>
      </thead>

      <tbody>
        <tr
          v-for="(_, i) in state.scores"
          :key="i"
        >
          <th>{{ playerName(i) }}</th>
          <td>+{{ state.points[i] }}</td>
          <td>{{ state.scores[i] }}</td>
        </tr>
      </tbody>
    </table>

    <table v-else>
      <thead>
        <tr>
          <th>Team</th>
          <th>Tricks</th>
          <th>Hand</th>
          <th>Total</th>
        </tr>
      </thead>

      <tbody>
        <tr
          v-for="i in [0, 1]"
          :key="i"
        >
          <th>{{ teamName(i) }}</th>
          <td>{{ i ? 5 - partnerTricks : partnerTricks }}</td>
          <td>+{{ state.points[i] }}</td>
          <td>{{ state.scores[i] }}</td>
        </tr>
      </tbody>
    </table>

    <details v-if="last">
      <summary>Last trick · {{ last.name }} won with {{ last.card }}</summary>

      <div class="recap">
        <div
          v-for="play in state.previous"
          :key="play.seat"
          :class="{ won: play.seat === last.winner.seat }"
        >
          <PlayingCard :card="play.card" /><span>{{ playerName(play.seat) }}</span>
        </div>
      </div>

      <p>
        {{ playerName(state.previous[0]!.seat) }} led {{ suits[last.lead] }}. {{ last.card }} was the {{ last.reason }}.
      </p>
    </details>

    <p v-if="state.result">{{ winCondition }}</p>

    <button
      v-else
      class="primary"
      @click="emit('change', nextDeal(state))"
    >
      Deal next hand
    </button>
  </div>
</template>

<style scoped>
  .summary,
  details {
    font-size: 14px;
    line-height: 1.45;
  }

  details {
    margin: 0 auto 18px;
  }

  summary {
    color: var(--deep);
    font-weight: 700;
    cursor: pointer;
  }

  .recap {
    display: flex;
    justify-content: center;
    gap: 14px;
    margin: 14px 0 6px;
  }

  .recap > div {
    display: grid;
    width: min(18%, 56px);
    gap: 7px;
    font-weight: 650;
    font-size: 13px;
  }

  .won .playing-card {
    outline: 3px solid #ffc635;
  }
</style>

<script setup lang="ts">
  import { playBlackjack, nextBlackjack, handTotal, natural, blackjackDeals, type Blackjack } from "./rules";

  const props = defineProps<{ state: Blackjack; name: string }>();

  defineEmits<{ change: [state: Blackjack] }>();

  function score(points: number) {
    if (points === 0) return "Push";
    return points > 0 ? "+" + points : String(points);
  }

  const rows = computed(() => {
    const s = props.state;
    const dealerHidden = s.phase === "player" || s.phase === "rival";

    return [
      {
        active: s.phase === "dealer",
        title: "Dealer",
        cards: s.dealer,
        hidden: dealerHidden,
        doubled: false,
        points: null,
      },
      ...([2, 1] as const).map((p) => ({
        active: s.phase === (p === 1 ? "player" : "rival"),
        title: p === 1 ? "You" : props.name,
        cards: s.hands[p],
        hidden: false,
        doubled: s.doubled[p],
        points: s.phase === "round" ? s.points[p] : null,
      })),
    ];
  });

  function playerOutcome(points: number) {
    if (points === 0) return "You tied the dealer. A push scores zero.";
    if (points > 0) return "You beat the dealer.";
    if (handTotal(props.state.hands[1]).total > 21) return "You went over 21.";
    return "The dealer beat you.";
  }

  function rivalOutcome(points: number) {
    if (points === 0) return props.name + " tied the dealer.";
    return props.name + (points > 0 ? " won." : " lost.");
  }

  const outcome = computed(() => {
    const { points, dealer } = props.state;
    const house = handTotal(dealer).total;

    if (points[1] > 0 && points[2] > 0)
      return (house > 21 ? "The dealer went over 21. " : "") + "You and " + props.name + " both beat the dealer.";
    if (points[1] === 0 && points[2] === 0) return "Both hands tied the dealer. A push scores zero.";
    if (points[1] < 0 && points[2] < 0) return "The dealer beat both hands.";

    return playerOutcome(points[1]) + " " + rivalOutcome(points[2]);
  });

  function total(cards: number[]) {
    const { total, soft } = handTotal(cards);
    if (natural(cards)) return "Blackjack";
    if (total > 21) return "Bust · " + total;
    return (soft ? "Soft " : "") + total;
  }
</script>

<template>
  <div class="surface tabletop">
    <div class="hand-title scoreline">
      <strong>Hand {{ state.deal }} / {{ blackjackDeals }}</strong>
      <span>You {{ state.scores[1] }} · {{ name }} {{ state.scores[2] }}</span>
    </div>

    <div class="felt casino">
      <div
        v-for="row in rows"
        :key="row.title"
        class="lane"
        :class="{ active: row.active }"
      >
        <div>
          <strong>{{ row.title }} {{ row.doubled ? "×2" : "" }}</strong>
          <span>{{ row.hidden ? "Stands on 17" : total(row.cards) }}</span>
        </div>

        <div class="spread">
          <div
            v-for="(c, i) in row.cards"
            :key="c"
          >
            <PlayingCard :card="row.hidden && i === 1 ? undefined : c" />
          </div>
        </div>

        <b
          v-if="row.points !== null"
          :class="{ loss: row.points < 0 }"
          >{{ score(row.points) }}</b
        >
      </div>
    </div>

    <div
      v-if="state.phase === 'round'"
      class="table-actions"
    >
      <button
        v-if="!state.result"
        class="primary"
        @click="$emit('change', nextBlackjack(state))"
      >
        Deal next hand
      </button>
    </div>

    <div
      v-else
      data-play-controls
      class="table-actions"
    >
      <button
        class="primary"
        :disabled="state.phase !== 'player'"
        @click="$emit('change', playBlackjack(state, 'hit'))"
      >
        Hit
      </button>

      <button
        class="secondary"
        :disabled="state.phase !== 'player'"
        @click="$emit('change', playBlackjack(state, 'stand'))"
      >
        Stand
      </button>

      <button
        class="secondary"
        :disabled="state.phase !== 'player' || state.hands[1].length !== 2"
        @click="$emit('change', playBlackjack(state, 'double'))"
      >
        Double
      </button>
    </div>

    <p
      v-if="state.phase === 'player'"
      class="table-note"
    >
      Hit takes a card. Stand keeps your hand.<template v-if="state.hands[1].length === 2">
        Double takes one last card for twice the points.</template
      >
    </p>
    <p
      v-else-if="state.phase === 'round'"
      class="table-note"
    >
      {{ outcome }}
    </p>
    <p
      v-else
      class="table-note"
    >
      Win +1 · Blackjack +2 · Push 0 · Loss −1
    </p>
  </div>
</template>

<style scoped>
  .casino {
    padding: 0 4%;
  }

  .lane {
    position: relative;
    display: flex;
    align-items: center;
    gap: 4%;
    padding: 16px 0;
    min-height: 92px;
  }

  .lane + .lane {
    border-top: 1px dashed #ffffff5c;
  }

  .lane > div:first-child {
    display: grid;
    gap: 4px;
    width: 24%;
    min-width: 74px;
    font-size: clamp(12px, 2.7cqw, 15px);
    color: #dcfff8;
  }

  .lane.active strong {
    color: #ffdf78;
  }

  .lane strong {
    color: white;
    font-size: clamp(16px, 3.8cqw, 21px);
  }

  .spread {
    display: flex;
    width: 55%;
    flex-wrap: wrap;
    gap: 6px 0;
  }

  .spread > div {
    width: clamp(42px, 14cqw, 78px);
    margin-right: clamp(-21px, -4cqw, -10px);
  }

  .spread > div:last-child {
    margin-right: 0;
  }

  .lane b {
    margin-left: auto;
    padding: 5px 7px;
    border-radius: 12px;
    background: #ffedab;
    color: #67420c;
    font-size: clamp(12px, 2.7cqw, 16px);
  }

  .lane b.loss {
    background: #ffcec5;
    color: #852521;
  }
</style>

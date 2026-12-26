<script setup lang="ts">
  import { seatName } from "~~/lib/games/seats";
  import { cardText, label, rank } from "~~/lib/games/cards";
  import { presidentPlay, presidentMoves, nextPresident, titles, type President } from "./rules";

  const props = defineProps<{ state: President; skill: number; hints: boolean }>();

  defineEmits<{ change: [state: President] }>();

  const rivals = [1, 2, 3] as const;
  const selected = ref<number[]>([]);

  watch(
    () => props.state,
    () => (selected.value = []),
  );

  const name = (i: number) => seatName(i, props.skill);
  const legal = computed(() => (props.state.turn === 1 ? presidentMoves(props.state) : []));
  const first = computed(() => props.state.deal === 1 && !props.state.last);
  const available = (c: number) => legal.value.some((group) => rank(group[0]!) === rank(c));

  const valid = computed(
    () =>
      selected.value.length > 0 &&
      (!first.value || selected.value.includes(1)) &&
      legal.value.some((g) => g.length === selected.value.length && rank(g[0]!) === rank(selected.value[0]!)),
  );

  function rivalStatus(seat: President["seat"]) {
    const { order, passed, hands } = props.state;
    const place = order.indexOf(seat);
    if (place >= 0) return titles[place];
    if (passed.includes(seat)) return "Passed";
    return hands[seat]!.length + " left";
  }

  function choose(card: number) {
    const cards = selected.value;

    if (cards.includes(card)) {
      selected.value = cards.filter((c) => c !== card);
      return;
    }

    const sameRank = cards.length > 0 && rank(cards[0]!) === rank(card);
    const limit = props.state.pile.length || 4;
    selected.value = sameRank && cards.length < limit ? [...cards, card] : [card];
  }

  const guidance = computed(() => {
    const s = props.state;
    if (s.order.includes(0)) return "You finished. The other seats are playing for position.";
    if (s.passed.includes(0)) return "You passed. Rejoin when this pile clears.";
    if (s.turn !== 1) return "";
    if (!legal.value.length) return "No higher play. Pass to sit out this pile.";

    if (!s.pile.length)
      return first.value
        ? "Lead with 3♣, alone or with other threes."
        : "Start a new pile with one card or a matching group.";

    const lead = name(s.leader) + (s.leader ? " leads" : " lead");
    return `${lead} · ${selected.value.length} of ${s.pile.length} selected. Passing lasts until the pile clears.`;
  });

  const report = computed(() => {
    const { last, deal, ranks } = props.state;
    if (!last) return deal === 1 ? "Three of clubs opens" : "Cards traded · " + name(ranks[3]!) + " to lead";
    return name(last.seat) + (last.cards.length ? " played " + last.cards.map(cardText).join(" ") : " passed");
  });
</script>

<template>
  <div class="surface tabletop">
    <div
      v-if="state.phase === 'round'"
      class="round-panel"
    >
      <h3>Hand {{ state.deal }} of 4</h3>

      <table>
        <thead>
          <tr>
            <th>Player</th>
            <th>Title</th>
            <th>Pts</th>
            <th>Total</th>
          </tr>
        </thead>

        <tbody>
          <tr
            v-for="(seat, i) in state.order"
            :key="seat"
          >
            <th>{{ name(seat) }}</th>
            <td>{{ titles[i] }}</td>
            <td>+{{ 3 - i }}</td>
            <td>{{ state.scores[seat] }}</td>
          </tr>
        </tbody>
      </table>

      <button
        v-if="!state.result"
        class="primary"
        @click="$emit('change', nextPresident(state))"
      >
        Deal next hand
      </button>
    </div>

    <template v-else>
      <div class="hand-title scoreline">
        <strong>Hand {{ state.deal }} / 4</strong><span>3 low · 2 high</span>
      </div>

      <div class="felt president">
        <div class="rivals">
          <div
            v-for="i in rivals"
            :key="i"
            :class="{ active: state.seat === i }"
          >
            <strong>{{ name(i) }}</strong>
            <small>{{ rivalStatus(i) }}</small>
          </div>
        </div>

        <div class="center">
          <template v-if="state.pile.length">
            <div
              v-for="card in state.pile"
              :key="card"
            >
              <PlayingCard :card="card" />
            </div>
          </template>
          <strong v-else>{{ name(state.seat) }} {{ state.seat ? "leads" : "lead" }}</strong>
        </div>

        <span>{{ report }}</span>
      </div>

      <div class="hand-title">
        <strong>{{ state.order.includes(0) ? titles[state.order.indexOf(0)] : "Your hand" }}</strong>
        <span>{{ state.hands[0]!.length }} left</span>
      </div>

      <div
        class="card-rack"
        data-play-controls
      >
        <button
          v-for="card in state.hands[0]"
          :key="card"
          :aria-label="label(card)"
          :aria-pressed="selected.includes(card)"
          :class="{ selected: selected.includes(card), valid: hints && available(card) }"
          :disabled="!available(card)"
          @click="choose(card)"
        >
          <PlayingCard :card="card" />
        </button>
      </div>

      <div
        v-if="!state.order.includes(0)"
        class="table-actions"
      >
        <button
          class="primary"
          :disabled="!valid"
          @click="$emit('change', presidentPlay(state, selected))"
        >
          Play cards
        </button>

        <button
          class="secondary"
          :disabled="state.turn !== 1 || !state.pile.length"
          @click="$emit('change', presidentPlay(state, []))"
        >
          Pass
        </button>
      </div>

      <p
        aria-live="polite"
        class="table-note guidance"
      >
        {{ guidance }}
      </p>

      <p
        v-if="state.trade"
        class="table-note"
      >
        Trade with {{ name(state.trade.partner) }} · Gave {{ state.trade.gave.map(cardText).join(" ") }} · Got
        {{ state.trade.received.map(cardText).join(" ") }}
      </p>
    </template>
  </div>
</template>

<style scoped>
  .president {
    padding: 15px 6px;
    display: grid;
    gap: 18px;
    text-align: center;
    font-size: 14px;
  }

  .rivals {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
  }

  .rivals > div {
    display: grid;
    gap: 3px;
    justify-self: center;
    padding: 5px;
    border-radius: 10px;
  }

  .rivals small {
    color: inherit;
    font-size: 12px;
    font-weight: 600;
  }

  .rivals strong {
    font-size: 17px;
  }

  .rivals .active {
    background: #ffebac;
    color: #382945;
  }

  .center {
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: clamp(90px, 20cqw / 0.71, 120px);
    gap: 2cqw;
  }

  .president > span {
    /* Suit symbols can otherwise change the height of the last-play message. */
    line-height: 1.6;
  }

  .guidance {
    min-height: 3em;
  }

  /* Keep Play and Pass still as the hand loses cards. */
  .card-rack {
    grid-template-columns: repeat(13, minmax(0, 1fr));
  }

  @media (max-width: 1120px) {
    .card-rack {
      display: grid;
      grid-template-columns: repeat(7, minmax(0, 1fr));
      grid-template-rows: repeat(2, 1fr);
    }

    .card-rack button {
      width: 100%;
    }
  }

  .center div {
    width: min(20cqw, 76px);
  }

  @container play (max-width: 440px) {
    .round-panel table {
      font-size: 13px;
    }

    .round-panel th,
    .round-panel td {
      padding: 8px 2px;
    }
  }
</style>

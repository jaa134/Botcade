<script setup lang="ts">
  import { seatName } from "~~/lib/games/seats";
  import { cardText, rank, suits, symbols, label } from "~~/lib/games/cards";
  import {
    discard,
    collectTrick,
    trickTotals,
    passHearts,
    playTrick,
    trickMoves,
    sitting,
    trickSuit,
    handSizes,
    passSeats,
    type Tricks,
  } from "./rules";
  import { trickProgress } from "./match";

  const props = defineProps<{ state: Tricks; skill: number; hints: boolean; pauseAfterTrick: boolean }>();
  const emit = defineEmits<{ change: [state: Tricks] }>();

  const passing = ref<number[]>([]);
  const alone = ref(false);
  const reviewing = defineModel<boolean>("reviewing", { required: true });

  const legal = computed(() => trickMoves(props.state));
  const ohHell = computed(() => props.state.id === "ohhell");

  const hand = computed(() =>
    props.state.hands[0]!.slice().sort(
      (a, b) => trickSuit(props.state, a) - trickSuit(props.state, b) || rank(a) - rank(b),
    ),
  );

  const direction = computed(() => passSeats(props.state).direction);
  const totals = computed(() => trickTotals(props.state));
  const partnerTricks = computed(() => totals.value[0]! + totals.value[2]!);

  const select = (i: number) => seatName(i, props.skill);
  const progress = computed(() => trickProgress(props.state));
  const euchre = computed(() => props.state.id === "euchre");

  function allowed(c: number) {
    const s = props.state;
    return s.turn === 1 && (s.phase === "pass" || s.phase === "discard" || legal.value.includes(c));
  }

  function choose(c: number) {
    const s = props.state;
    if (s.phase === "pass") {
      if (passing.value.includes(c)) passing.value = passing.value.filter((x) => x !== c);
      else if (passing.value.length < 3) passing.value.push(c);
    } else emit("change", s.phase === "discard" ? discard(s, c) : playTrick(s, c));
  }

  watch(
    () => props.state,
    () => {
      passing.value = [];
      alone.value = false;
      reviewing.value = false;
    },
  );
</script>

<template>
  <div class="surface tabletop tricks">
    <div class="hand-title ribbon">
      <strong>Hand {{ state.deal + 1 }}{{ ohHell ? " / " + handSizes.length : "" }}</strong>
      <span class="dealer-tag">Dealer · {{ select(state.dealer) }}</span>

      <span>{{
        state.phase === "round"
          ? "Scores"
          : state.phase === "pass"
            ? "Pass " + direction
            : state.phase === "order"
              ? "Bidding 1 / 2"
              : state.phase === "call"
                ? "Bidding 2 / 2"
                : state.phase === "predict"
                  ? "Bidding"
                  : state.phase === "discard"
                    ? "Discard"
                    : "Trick " + (reviewing ? progress.number - 1 : progress.number) + " / " + progress.size
      }}</span>

      <div
        v-if="state.phase !== 'round'"
        class="hand-facts"
      >
        <template v-if="euchre">
          <span v-if="state.trump >= 0"
            >{{ select(state.maker) }} called {{ symbols[state.trump] }} {{ suits[state.trump]
            }}{{ state.alone ? " alone" : "" }}</span
          >
          <span v-else>Partner · {{ select(2) }}</span>
          <span v-if="state.trump >= 0">Tricks · Us {{ partnerTricks }} · Them {{ totals[1]! + totals[3]! }}</span>
          <span v-else>{{ state.phase === "order" ? "Upcard" : "Turned down" }} · {{ cardText(state.up) }}</span>
        </template>
        <template v-else-if="ohHell"
          ><span>Trump · {{ symbols[state.trump] }} {{ suits[state.trump] }}</span
          ><span>You won {{ totals[0] }} · Bid {{ state.bids[0] === -1 ? "–" : state.bids[0] }}</span></template
        >
        <template v-else
          ><span>{{ state.heartsBroken ? "Hearts broken" : "Hearts unbroken" }}</span
          ><span>You · {{ totals[0] }} penalty pts</span></template
        >
      </div>
    </div>

    <TrickRound
      v-if="state.phase === 'round'"
      :state="state"
      :skill="skill"
      @change="emit('change', $event)"
    />

    <template v-else>
      <TrickArena
        :state="state"
        :skill="skill"
        :passing="passing"
        :alone="alone"
        :reviewing="reviewing"
      />

      <div
        v-if="state.phase === 'collect' && pauseAfterTrick"
        class="table-actions"
      >
        <button
          class="primary"
          @click="emit('change', collectTrick(state))"
        >
          {{ progress.number === progress.size ? "See hand scores" : "Next trick" }}
        </button>
      </div>

      <TrickBids
        v-model:alone="alone"
        :state="state"
        @change="emit('change', $event)"
      />

      <div class="hand-title">
        <strong>{{ reviewing ? "Last trick" : "Your hand" }}</strong>
        <small
          v-if="state.dealer === 0"
          class="dealer-tag"
          >Dealer</small
        >

        <button
          v-if="state.previous.length && state.turn === 1"
          class="review"
          @click="reviewing = !reviewing"
        >
          {{ reviewing ? "Back to current trick" : "View last trick" }}
        </button>
        <small v-else-if="state.passed.length && !state.previous.length"
          >Green · from {{ select(passSeats(state).from) }}</small
        >
        <small v-else-if="state.trump >= 0">Gold marks trump</small>
      </div>

      <div class="card-rack">
        <button
          v-for="c in hand"
          :key="c"
          :aria-label="label(c)"
          :title="label(c)"
          :aria-pressed="state.phase === 'pass' ? passing.includes(c) : undefined"
          :disabled="reviewing || !allowed(c)"
          :class="{
            selected: passing.includes(c),
            received:
              (!state.previous.length && state.passed.includes(c)) || (state.phase === 'discard' && c === state.up),
            valid: !reviewing && hints && legal.includes(c),
            trump: state.trump >= 0 && trickSuit(state, c) === state.trump,
          }"
          @click="choose(c)"
        >
          <PlayingCard :card="c" />
        </button>
      </div>

      <div
        v-if="state.phase === 'pass'"
        class="table-actions"
      >
        <button
          class="primary"
          :disabled="passing.length !== 3"
          @click="emit('change', passHearts(state, passing, skill))"
        >
          Pass {{ direction }} · {{ passing.length }} / 3
        </button>
      </div>

      <p
        v-if="sitting(state, 0)"
        class="table-note"
      >
        Your partner is playing alone this hand.
      </p>
    </template>
  </div>
</template>

<style scoped>
  .ribbon.hand-title {
    margin: 0 2px 12px;
    color: #575269;
  }

  .dealer-tag {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    border-radius: 20px;
    padding: 4px 10px;
    background: #fff0bd;
    color: #714512;
    font: 700 14px var(--display);
  }

  .hand-facts {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    gap: 4px 10px;
    font-weight: 650;
  }

  .hand-facts span:first-child {
    color: var(--deep);
  }

  @container play (max-width: 510px) {
    .ribbon.hand-title {
      gap: 7px 4px;
    }

    .dealer-tag {
      padding: 4px 7px;
      font-size: 12px;
    }

    .tricks .trump:before {
      left: 30%;
    }
  }

  .review {
    font-size: 13px;
    color: var(--deep);
  }

  @container play (max-width: 510px) {
    .tricks:not(:has(.pass-slots)) .hand-title:not(.ribbon) {
      margin-bottom: 16px;
    }

    .review {
      min-height: 40px;
      margin-block: -7px;
    }

    .card-rack:not(:has(button:nth-child(6))) {
      --columns: 5;
    }

    .card-rack:not(:has(button:nth-child(6))) button {
      max-width: 56px;
    }

    .card-rack:has(button:nth-child(6):last-child) {
      --columns: 6;
    }

    .card-rack:has(button:nth-child(6):last-child) button {
      max-width: 53px;
    }

    .ribbon.hand-title {
      font-size: 12px;
    }

    .ribbon strong {
      font-size: 15px;
    }
  }
</style>

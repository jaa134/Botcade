<script setup lang="ts">
  import { tableBots, seatName } from "~~/lib/games/seats";
  import { cardText, rank, suit, suits, symbols, label } from "~~/lib/games/cards";
  import {
    bid,
    discard,
    collectTrick,
    trickTotals,
    passHearts,
    playTrick,
    trickMoves,
    sitting,
    trickSuit,
    handSizes,
    legalPredictions,
    predictTricks,
    passSeats,
    type Tricks,
  } from "./rules";
  import { trickProgress, trickReport, trumpGuide } from "~~/lib/trickInfo";
  const props = defineProps<{ state: Tricks; skill: number; hints: boolean; pauseAfterTrick: boolean }>();
  const emit = defineEmits<{ change: [state: Tricks] }>();
  const passing = ref<number[]>([]);
  const alone = ref(false);
  const reviewing = defineModel<boolean>("reviewing", { required: true });
  const seats = computed(() => tableBots(props.skill));
  const legal = computed(() => trickMoves(props.state));
  const ohHell = computed(() => props.state.id === "ohhell");
  const bidding = computed(() => ["order", "call", "discard", "predict"].includes(props.state.phase));
  const hand = computed(() =>
    props.state.hands[0]!.slice().sort(
      (a, b) => trickSuit(props.state, a) - trickSuit(props.state, b) || rank(a) - rank(b),
    ),
  );
  const shown = computed(() => (reviewing.value ? props.state.previous : props.state.trick));
  const direction = computed(() => passSeats(props.state).direction);
  const totals = computed(() => trickTotals(props.state));
  const partnerTricks = computed(() => totals.value[0]! + totals.value[2]!);
  const played = (i: number) => shown.value.find((p) => p.seat === i)?.card;
  const select = (i: number) => seatName(i, props.skill);
  const report = computed(() => trickReport(props.state, shown.value, props.skill));
  const progress = computed(() => trickProgress(props.state));
  const euchre = computed(() => props.state.id === "euchre");
  const caption = computed(() => {
    const s = props.state;
    if (s.phase === "pass") return "Pass " + direction.value + " to " + select(passSeats(s).to);
    if (s.phase === "predict") return select(s.seat) + (s.seat ? " bids" : " bid") + " next";
    if (s.phase === "order" || s.phase === "call") {
      const count = (s.seat + 3 - s.dealer) % 4;
      const passed = Array.from({ length: count }, (_, i) => select((s.dealer + 1 + i) % 4));
      return count
        ? passed.join(", ") + " passed"
        : s.phase === "call"
          ? "Everyone passed on " + cardText(s.up)
          : select(s.seat) + (s.seat ? " bids" : " bid") + " first";
    }
    if (s.phase === "discard") return cardText(s.up) + " went to " + (s.dealer ? select(s.dealer) : "you");
    if (!report.value) return select(s.seat) + (s.seat ? " leads" : " lead");
    const { lead, name, card } = report.value;
    if (reviewing.value || s.phase === "collect") return suits[lead] + " led · " + name + " won with " + card;
    return suits[lead] + " led · " + name + (name === "You" ? " lead" : " leads") + " with " + card;
  });
  const guide = computed(() => {
    const s = props.state;
    const current = report.value;
    if (reviewing.value && current)
      return (
        select(shown.value[0]!.seat) +
        " led " +
        suits[current.lead] +
        ". " +
        current.card +
        " was the " +
        current.reason +
        "."
      );
    if (s.phase === "order" || s.phase === "call") {
      const option = s.phase === "order" ? suits[suit(s.up)] : null;
      if (s.turn === 2)
        return option
          ? "The dealer picks up " + cardText(s.up) + " if anyone orders it up."
          : "The turned-down suit can’t be trump.";
      if (alone.value) return select(2) + " sits out if you call. Win all 5 tricks alone for 4 points.";
      return "If you call, you and " + select(2) + " need 3 of 5 tricks.";
    }
    if (euchre.value) return trumpGuide(s);
    if (ohHell.value) {
      if (s.phase === "predict")
        return (
          "Predict your wins out of " +
          progress.value.size +
          " " +
          (progress.value.size === 1 ? "trick" : "tricks") +
          ". " +
          select(s.dealer) +
          (s.dealer ? " bids" : " bid") +
          " last."
        );
      const need = s.bids[0]! - totals.value[0]!;
      const remaining = progress.value.size - totals.value.reduce((sum, n) => sum + n, 0);
      if (!remaining)
        return need === 0 ? "Exact bid! You earn 10 bonus points." : "Hand over. You score one point per trick.";
      if (need > remaining) return "Too few tricks left for your bid. Each win still earns 1 point.";
      return need === 0
        ? "Bid met. Avoid taking more tricks."
        : need < 0
          ? "Already over your bid. Each trick still earns 1 point."
          : "Win " + need + " more " + (need === 1 ? "trick" : "tricks") + " to match your bid.";
    }
    if (s.phase === "pass") return "Avoid hearts (1 point each) and the queen of spades (13).";
    if (current) return "This trick · " + current.points + " penalty " + (current.points === 1 ? "point" : "points");
    return s.heartsBroken ? "Hearts can now be led." : "Hearts can’t lead unless you have only hearts.";
  });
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
      <div
        class="felt arena"
        :class="{ reviewing, bidding }"
      >
        <div
          v-for="(bot, i) in seats"
          :key="bot.id"
          class="seat"
          :class="['seat' + (i + 1), { active: !reviewing && state.seat === i + 1 }]"
        >
          <span class="portrait"
            ><BotFace :bot="bot" /><i
              v-if="state.dealer === i + 1"
              aria-label="Dealer"
              >D</i
            ></span
          >
          <span>{{ bot.name }}</span>
          <small v-if="sitting(state, i + 1)">Out</small>
          <small v-else-if="ohHell"
            >Won {{ totals[i + 1] }} · Bid {{ state.bids[i + 1] === -1 ? "–" : state.bids[i + 1] }}</small
          >
          <small v-else-if="euchre">{{ i === 1 ? "Partner" : "Rival" }}</small>
          <small v-else
            >{{ state.hands[i + 1]!.length }} {{ state.hands[i + 1]!.length === 1 ? "card" : "cards" }}</small
          >
        </div>
        <div
          v-if="bidding"
          class="up-card"
        >
          <PlayingCard :card="state.up" /><small>{{
            state.phase === "call"
              ? "Turned down"
              : state.phase === "discard"
                ? "Picked up"
                : ohHell
                  ? "Trump"
                  : "Upcard"
          }}</small>
        </div>
        <div
          v-else-if="state.phase === 'pass'"
          class="pass-slots"
        >
          <div
            v-for="i in 3"
            :key="i"
          >
            <PlayingCard
              v-if="passing[i - 1] !== undefined"
              :card="passing[i - 1]"
            /><span v-else>{{ i }}</span>
          </div>
        </div>
        <template v-else>
          <div
            v-for="i in [0, 1, 2, 3]"
            :key="i"
            class="slot"
            :class="['slot' + i, { winning: report?.winner.seat === i }]"
          >
            <PlayingCard
              v-if="played(i) !== undefined"
              :card="played(i)"
              :aria-label="select(i) + ' played ' + label(played(i)!)"
            />
            <span v-else-if="!sitting(state, i)">{{ i === 0 ? "You" : "" }}</span>
          </div>
        </template>
        <div class="caption">{{ caption }}</div>
      </div>
      <p
        class="trick-guide"
        aria-live="polite"
      >
        {{ guide }}
      </p>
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
      <div
        v-if="state.turn === 1 && (state.phase === 'order' || state.phase === 'call')"
        class="table-actions bidding"
        :class="{ calling: state.phase === 'call' }"
      >
        <label
          ><input
            v-model="alone"
            type="checkbox"
          />Go alone</label
        >
        <button
          v-if="state.phase === 'order'"
          class="primary"
          @click="emit('change', bid(state, suit(state.up), alone))"
        >
          Order up {{ symbols[suit(state.up)] }} {{ suits[suit(state.up)] }}
        </button>
        <template v-else>
          <button
            v-for="i in [0, 1, 2, 3].filter((x) => x !== suit(state.up))"
            :key="i"
            :aria-label="'Call ' + suits[i]"
            class="secondary suit-btn"
            :class="{ 'red-suit': i % 2 }"
            @click="emit('change', bid(state, i, alone))"
          >
            {{ symbols[i] }} {{ suits[i] }}
          </button>
        </template>
        <button
          v-if="state.phase !== 'call' || state.dealer !== 0"
          class="secondary pass"
          @click="emit('change', bid(state, null))"
        >
          Pass
        </button>
      </div>
      <div
        v-if="state.phase === 'predict' && state.turn === 1"
        class="table-actions"
      >
        <button
          v-for="n in legalPredictions(state)"
          :key="n"
          class="secondary"
          @click="emit('change', predictTricks(state, n))"
        >
          Bid {{ n }}
        </button>
      </div>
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
  .arena {
    height: clamp(292px, 43vh, 372px);
    --card: min(9.5cqw, 51px);
  }
  .seat {
    display: flex;
    position: absolute;
    align-items: center;
    flex-direction: column;
    gap: 3px;
    translate: -50% -50%;
    font: bold 15px var(--display);
    z-index: 1;
  }
  .seat .bot-face {
    width: clamp(34px, 8.5cqw, 48px);
    border: 2px solid #fff5;
  }
  .seat.active .bot-face {
    border-color: #ffdd69;
    box-shadow: 0 0 0 2px #ffdd6999;
  }
  .seat small,
  .up-card small {
    color: #dcf5e9;
    font-size: 12px;
    white-space: nowrap;
  }
  .seat1 {
    left: 11%;
    top: 46%;
  }
  .seat2 {
    left: 50%;
    top: 11%;
    display: grid;
    grid-template-columns: auto auto;
    gap: 0 8px;
    text-align: left;
  }
  .seat2 .portrait {
    grid-row: 1/3;
  }
  .portrait {
    position: relative;
  }
  .portrait:has(i) {
    margin-inline: 4px;
  }
  .portrait i {
    position: absolute;
    right: -4px;
    bottom: -3px;
    background: #ffda69;
    color: #36261a;
    font: 800 11px/17px var(--display);
    width: 17px;
    border-radius: 50%;
    box-shadow: 0 0 0 2px #225e55;
    text-align: center;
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
  .trick-guide {
    font-size: 14px;
    text-align: center;
    font-weight: 550;
    margin: 14px auto 0;
    line-height: 1.4;
    color: #45415c;
    text-wrap: balance;
  }
  .tricks .bidding .suit-btn {
    font-size: 15px;
  }
  .slot.winning .playing-card {
    outline: 3px solid #ffda69;
    outline-offset: 1px;
  }
  .arena.bidding .seat2 {
    top: 13%;
  }
  .arena.bidding .up-card {
    top: 54%;
  }
  .arena.bidding .up-card small {
    display: none;
  }
  .arena.bidding .caption {
    bottom: 5%;
  }
  @container play (max-width: 510px) {
    .tricks .arena.bidding {
      height: clamp(174px, 22vh, 203px);
    }
    .arena.bidding .up-card :deep(.playing-card) {
      width: min(17cqw, 54px);
    }
    .tricks .bidding.table-actions {
      gap: 8px 10px;
      margin-top: 13px;
    }
    .tricks .bidding.table-actions.calling {
      gap: 7px;
      margin-top: 9px;
    }
    .bidding.table-actions .primary,
    .bidding.table-actions .secondary {
      font-size: 13px;
      padding: 0 6px;
    }
    .bidding.table-actions .primary {
      padding-inline: 7px;
    }
    .bidding .pass {
      min-width: 55px;
    }
  }
  .arena.reviewing {
    box-shadow:
      inset 0 0 0 3px #ffda69,
      0 4px #1d353f;
  }
  .arena .caption {
    max-width: 98%;
    text-align: center;
  }
  @container play (max-width: 510px) {
    .trick-guide {
      font-size: 13px;
    }
    .ribbon.hand-title {
      gap: 7px 4px;
    }
    .dealer-tag {
      padding: 4px 7px;
      font-size: 12px;
    }
    .tricks .bidding .suit-btn {
      font-size: 13px;
    }
    .tricks .bidding.calling {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
    .calling .suit-btn {
      grid-row: 2;
      min-width: 0;
      padding: 0 2px;
      white-space: nowrap;
    }
    .calling label {
      grid-column: 1/4;
      justify-content: center;
    }
    .calling:has(.pass) label {
      grid-column: 1/3;
    }
    .calling .pass {
      grid-column: 3;
      grid-row: 1;
    }
    .tricks .bidding label {
      min-height: 40px;
      gap: 7px;
      font-size: 14px;
    }
    .tricks .seat1,
    .tricks .seat3 {
      width: 22%;
    }
    .tricks .seat small {
      white-space: normal;
      text-align: center;
    }
    .tricks .trump:before {
      left: 30%;
    }
  }
  .seat3 {
    left: 89%;
    top: 46%;
  }
  .slot,
  .up-card {
    position: absolute;
    translate: -50% -50%;
    width: var(--card);
    left: 50%;
    top: 50%;
  }
  .slot {
    display: grid;
    place-items: center;
    aspect-ratio: 0.71;
  }
  .slot > span:not(.playing-card) {
    border: 1.5px dashed #fff5;
    border-radius: 10%;
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    font-size: 12px;
    color: #ffffffe0;
  }
  .slot .playing-card {
    animation: pop 0.16s ease-out;
  }
  .slot0 {
    top: 71%;
  }
  .slot1 {
    left: calc(50% - var(--card) * 1.2);
  }
  .slot2 {
    top: 32%;
  }
  .slot3 {
    left: calc(50% + var(--card) * 1.2);
  }
  .up-card {
    width: min(19cqw, 76px);
    display: grid;
    justify-items: center;
    gap: 9px;
  }
  .up-card :deep(.playing-card) {
    width: min(19cqw, 76px);
  }
  .caption {
    position: absolute;
    bottom: 5%;
    left: 50%;
    translate: -50% 0;
    font-weight: 650;
    font-size: 14px;
    white-space: nowrap;
  }
  .pass-slots {
    display: flex;
    gap: 9px;
    position: absolute;
    left: 50%;
    top: 50%;
    translate: -50% -50%;
  }
  .pass-slots div {
    width: min(15cqw, 65px);
    aspect-ratio: 0.71;
    display: grid;
    place-items: center;
    border: 1.5px dashed #fff6;
    border-radius: 8px;
    color: #d6efe5;
  }
  .review {
    font-size: 13px;
    color: var(--deep);
  }
  @container play (max-width: 510px) {
    .arena {
      height: clamp(242px, 32vh, 290px);
      --card: min(12cqw, 39px);
    }
    .arena:has(.pass-slots) {
      height: clamp(190px, 25vh, 235px);
    }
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
    .seat,
    .caption,
    .ribbon.hand-title {
      font-size: 12px;
    }
    .seat small {
      font-size: 10px;
    }
    .seat2 .bot-face {
      width: 29px;
    }
    .ribbon strong {
      font-size: 15px;
    }
  }
  @container play (318px < width <= 351px) {
    .tricks .bidding.table-actions:not(.calling) {
      column-gap: 8px;
    }
    .bidding:not(.calling) .pass {
      min-width: 48px;
    }
    .tricks .bidding:not(.calling) label {
      font-size: 13px;
    }
    .bidding.table-actions .primary {
      padding-inline: 5px;
    }
  }
  @container play (max-width: 318px) {
    /* Keep Order up and Pass on the same row, even for Diamonds. */
    .bidding:not(.calling) label {
      flex-basis: 100%;
      justify-content: center;
    }
    .bidding:not(.calling) .pass {
      min-width: 78px;
    }
    .tricks .bidding.table-actions.calling {
      column-gap: 6px;
    }
  }
</style>

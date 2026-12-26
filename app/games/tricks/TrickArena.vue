<script setup lang="ts">
  import { tableBots, seatName } from "~~/lib/games/seats";
  import { label } from "~~/lib/games/cards";
  import { sitting, type Tricks } from "./rules";
  import { useTrickGuide } from "./useTrickGuide";

  const props = defineProps<{ state: Tricks; skill: number; passing: number[]; alone: boolean; reviewing: boolean }>();

  const { caption, guide, shown, report, totals } = useTrickGuide(props);
  const seats = computed(() => tableBots(props.skill));

  const ohHell = computed(() => props.state.id === "ohhell");
  const euchre = computed(() => props.state.id === "euchre");
  const bidding = computed(() => ["order", "call", "discard", "predict"].includes(props.state.phase));

  const upCardLabel = computed(() => {
    if (props.state.phase === "call") return "Turned down";
    if (props.state.phase === "discard") return "Picked up";
    return ohHell.value ? "Trump" : "Upcard";
  });

  function seatStatus(seat: number) {
    const state = props.state;
    if (sitting(state, seat)) return "Out";
    if (euchre.value) return seat === 2 ? "Partner" : "Rival";

    if (ohHell.value) {
      const bid = state.bids[seat];
      return `Won ${totals.value[seat]} · Bid ${bid === -1 ? "–" : bid}`;
    }

    const count = state.hands[seat]!.length;
    return count === 1 ? "1 card" : count + " cards";
  }

  const played = (i: number) => shown.value.find((p) => p.seat === i)?.card;
  const playerName = (i: number) => seatName(i, props.skill);
</script>

<template>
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
      <span class="portrait">
        <BotFace :bot="bot" />
        <i
          v-if="state.dealer === i + 1"
          aria-label="Dealer"
          >D</i
        >
      </span>

      <span>{{ bot.name }}</span>
      <small>{{ seatStatus(i + 1) }}</small>
    </div>

    <div
      v-if="bidding"
      class="up-card"
    >
      <PlayingCard :card="state.up" />
      <small>{{ upCardLabel }}</small>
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
          :aria-label="playerName(i) + ' played ' + label(played(i)!)"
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
</template>

<style scoped>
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

  .trick-guide {
    font-size: 14px;
    text-align: center;
    font-weight: 550;
    margin: 14px auto 0;
    line-height: 1.4;
    color: #45415c;
    text-wrap: balance;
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
    /* Leave space for the bidding row while another player makes a choice. */
    .tricks:has(.arena.bidding):not(:has(.table-actions)) .trick-guide {
      padding-bottom: 56px;
    }

    .tricks .arena.bidding {
      height: clamp(174px, 22vh, 203px);
    }

    .arena.bidding .up-card :deep(.playing-card) {
      width: min(17cqw, 54px);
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

    .tricks .seat1,
    .tricks .seat3 {
      width: 22%;
    }

    .tricks .seat small {
      white-space: normal;
      text-align: center;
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

  @container play (max-width: 510px) {
    .arena {
      height: clamp(242px, 32vh, 290px);
      --card: min(12cqw, 39px);
    }

    .arena:has(.pass-slots) {
      height: clamp(190px, 25vh, 235px);
    }

    .seat,
    .caption {
      font-size: 12px;
    }

    .seat small {
      font-size: 10px;
    }

    .seat2 .bot-face {
      width: 29px;
    }
  }
</style>

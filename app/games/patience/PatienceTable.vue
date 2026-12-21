<script setup lang="ts">
  import { RotateCw, WandSparkles } from "@lucide/vue";
  import { face, label, suit, suits, symbols } from "~~/lib/games/cards";
  import {
    canPlace,
    finishPatience,
    moveCards,
    runCapacity,
    samePile,
    sourceCards,
    turnStock,
    type Patience,
    type Pile,
    type Source,
  } from "./rules";

  const props = defineProps<{ state: Patience; hints: boolean }>();
  const emit = defineEmits<{ change: [state: Patience] }>();

  const selected = ref<Source | null>(null);
  const message = ref("");

  const free = computed(() => props.state.id === "freecell");
  const finish = computed(() => finishPatience(props.state));
  const count = computed(() => props.state.foundations.reduce((n, p) => n + p.length, 0));
  const from = (pile: Pile, count = 1): Source => ({ ...pile, count });

  const highlighted = (pile: Pile, n = 1) =>
    !!selected.value && samePile(selected.value, pile) && selected.value.count >= n;

  const target = (pile: Pile) => !!(props.hints && selected.value && canPlace(props.state, selected.value, pile));

  const top = computed(() => {
    const s = props.state;
    const piles: { pile: Pile; title: string; card: number | undefined; placeholder: string }[] = [];

    s.cells.forEach((c, index) =>
      piles.push({
        pile: { kind: "cell", index },
        card: c ?? undefined,
        title: "Free cell " + (index + 1),
        placeholder: "+",
      }),
    );

    if (!free.value) piles.push({ pile: { kind: "waste" }, card: s.waste.at(-1), title: "Waste", placeholder: "–" });

    s.foundations.forEach((p, index) =>
      piles.push({
        pile: { kind: "foundation", index },
        card: p.at(-1),
        title: suits[index] + " foundation",
        placeholder: symbols[index]!,
      }),
    );

    return piles;
  });

  const column = (index: number): Pile => ({ kind: "column", index });

  function reset() {
    selected.value = null;
    message.value = "";
  }

  watch(() => props.state, reset);

  function blocked(pile: Pile, count: number) {
    const s = props.state;
    if (pile.kind === "waste") return "Draw from the stock to put a card here.";

    if (pile.kind === "foundation")
      return count > 1
        ? "Move one card at a time to a foundation."
        : s.foundations[pile.index]!.length
          ? "Build up by suit on each foundation."
          : "Start here with the ace of " + suits[pile.index]!.toLowerCase() + ".";

    if (pile.kind === "cell") return "A free cell holds one card.";
    if (!free.value && !s.columns[pile.index]!.length)
      return "Only a king or a run starting with a king can fill an empty column.";

    const capacity = runCapacity(s, pile.index);
    if (free.value && count > capacity)
      return (
        "Room to move " + capacity + (capacity === 1 ? " card" : " cards") + " here. Empty more cells or columns first."
      );
    return "Build down by one in alternating colors.";
  }

  function choose(pile: Pile, n = 1) {
    const s = props.state;
    const current = selected.value;

    if (s.result) return;

    message.value = "";
    if (current && samePile(current, pile) && n === current.count) return reset();

    if (current && canPlace(s, current, pile)) {
      emit("change", moveCards(s, current, pile));
      return;
    }

    if (
      current &&
      !samePile(current, pile) &&
      (pile.kind === "foundation" ||
        (free.value && pile.kind === "column" && current.count > runCapacity(s, pile.index)))
    ) {
      message.value = blocked(pile, current.count);
      return;
    }

    const start = from(pile, n);
    if (sourceCards(s, start).length) {
      selected.value = start;
      if (
        props.hints &&
        !s.columns.some((_, i) => canPlace(s, start, column(i))) &&
        !top.value.some((p) => canPlace(s, start, p.pile))
      )
        message.value = "No open destination. Try another card.";
    } else if (current) message.value = blocked(pile, current.count);
    else if (free.value && pile.kind === "foundation") message.value = "Cards on a foundation stay there in FreeCell.";
    else message.value = free.value ? "Select a card or an alternating run." : "Select a face-up card or run.";
  }

  const tip = computed(
    () =>
      message.value ||
      (selected.value
        ? label(sourceCards(props.state, selected.value)[0]!) +
          (selected.value.count > 1 ? " · " + selected.value.count + " cards" : "") +
          " selected"
        : free.value
          ? "Store one card per free cell. Build suits from ace to king."
          : "Draw one · Build down in alternating colors"),
  );
</script>

<template>
  <div class="surface tabletop patience">
    <div class="patience-title">
      <strong>{{ count }} / 52 home</strong
      ><button
        v-if="finish !== state"
        class="secondary"
        @click="emit('change', finish)"
      >
        <WandSparkles />Finish</button
      ><span v-else>{{ free ? "FreeCell" : "Draw one" }}</span>
    </div>

    <div
      class="felt lanes"
      :class="{ free }"
      role="group"
      :aria-label="free ? 'FreeCell table' : 'Klondike table'"
    >
      <div class="row labels">
        <span v-if="free">Free cells</span>
        <template v-else><span>Stock</span><span>Waste</span></template>
        <span>Foundations · A–K</span>
      </div>

      <div class="row reserve">
        <button
          v-if="!free"
          class="spot stock"
          :aria-label="state.stock.length ? 'Draw from stock' : 'Recycle waste'"
          :disabled="!!state.result || (!state.stock.length && !state.waste.length)"
          @click="emit('change', turnStock(state))"
        >
          <PlayingCard v-if="state.stock.length" /><RotateCw v-else /><small v-if="state.stock.length">{{
            state.stock.length
          }}</small>
        </button>

        <button
          v-for="item in top"
          :key="item.title"
          class="spot"
          :class="{
            active: highlighted(item.pile),
            target: target(item.pile),
            red: item.pile.kind === 'foundation' && item.pile.index % 2 === 1,
          }"
          :aria-label="item.title + ', ' + (item.card === undefined ? 'empty' : label(item.card))"
          :disabled="!!state.result"
          @click="choose(item.pile)"
        >
          <PlayingCard
            v-if="item.card !== undefined"
            :card="item.card"
          /><span v-else>{{ item.placeholder }}</span>
        </button>
      </div>

      <div class="row tableau">
        <div
          v-for="(stack, i) in state.columns"
          :key="i"
          :class="{ column: true }"
        >
          <button
            v-if="!stack.length"
            class="spot"
            :aria-label="'Empty column ' + (i + 1)"
            :class="{ target: target(column(i)) }"
            :disabled="!!state.result"
            @click="choose(column(i))"
          >
            {{ free ? "+" : "K" }}
          </button>

          <button
            v-for="(card, j) in stack"
            :key="card"
            class="strip"
            :class="{
              covered: j < state.hidden[i]!,
              red: suit(card) % 2 === 1,
              active: highlighted(column(i), stack.length - j),
              target: j === stack.length - 1 && target(column(i)),
            }"
            :aria-label="'Column ' + (i + 1) + ', ' + (j < state.hidden[i]! ? 'covered' : label(card))"
            :disabled="!!state.result || j < state.hidden[i]!"
            @click="choose(column(i), stack.length - j)"
          >
            <template v-if="j >= state.hidden[i]!">
              <span
                >{{ face(card) }}<i>{{ symbols[suit(card)] }}</i></span
              >
              <b v-if="j === stack.length - 1">{{ symbols[suit(card)] }}</b>
            </template>
          </button>
        </div>
      </div>
    </div>

    <p
      class="table-note"
      aria-live="polite"
    >
      {{ state.result ? "All four suits complete!" : tip }}
    </p>
  </div>
</template>

<style scoped>
  .patience-title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 14px;
    margin-bottom: 12px;
    color: var(--muted);
  }

  .patience-title strong {
    font-size: 17px;
    color: var(--ink);
  }

  .patience-title .secondary {
    min-height: 32px;
    font-size: 14px;
    padding: 0 12px;
  }

  .lanes {
    padding: clamp(6px, 1vw, 14px);
    --columns: 7;
    --width: 13.55cqw;
    user-select: none;
  }

  .lanes.free {
    --columns: 8;
    --width: 11.7cqw;
  }

  .row {
    display: grid;
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    gap: 0.85cqw;
    align-items: start;
  }

  .labels {
    color: white;
    font-weight: 650;
    font-size: clamp(10px, 2.8cqw, 14px);
    text-align: center;
    margin: 2px 0 7px;
  }

  .free .labels span:first-child {
    grid-column: span 4;
  }

  .labels span:last-child {
    grid-column: -5 / -1;
  }

  .tableau {
    margin: 4cqw 0 0;
    border-top: 1px dashed #ffffff57;
    padding-top: 3cqw;
    min-height: 52cqw;
  }

  .lanes:not(.free) .reserve .spot:nth-child(3) {
    grid-column: 4;
  }

  .spot,
  .strip {
    position: relative;
    display: flex;
    width: 100%;
    aspect-ratio: 0.71;
    border-radius: 10% / 7%;
    color: #ffffffaf;
    font: 700 calc(var(--width) * 0.42)/1 var(--display);
    background: #114e464d;
    box-shadow: inset 0 0 0 1.5px #ffffff5e;
  }

  .spot.red {
    color: #ffbcaf;
  }

  .spot small {
    font: bold clamp(10px, 2.5cqw, 14px) var(--display);
    padding: 1px 5px;
    position: absolute;
    bottom: 0;
    right: 0;
    border-radius: 6px;
    background: var(--ink);
    color: white;
  }

  .strip {
    background: #fffefa;
    color: #242139;
    flex-direction: column;
    justify-content: flex-start;
    box-shadow:
      inset 0 0 0 1px #201e3836,
      0 2px 3px #201e3838;
    gap: 0;
  }

  .strip.red {
    color: #ce304d;
  }

  .strip:not(:last-child) {
    margin-bottom: calc(var(--width) * -0.95);
  }

  .strip.covered {
    background: repeating-linear-gradient(45deg, #7352d9 0 5px, #8969f4 5px 10px);
    box-shadow: inset 0 0 0 2px white;
    margin-bottom: calc(var(--width) * -1.18);
  }

  .strip span {
    font: 740 calc(var(--width) * 0.34)/1.33 var(--display);
    letter-spacing: -0.04em;
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 94%;
    padding: 0 3%;
  }

  .strip i {
    font:
      normal calc(var(--width) * 0.37)/1 Georgia,
      serif;
  }

  .strip b {
    font:
      normal calc(var(--width) * 0.77)/1.1 Georgia,
      serif;
  }

  .lanes .active,
  .lanes .target,
  .lanes button:focus-visible {
    outline: 3px solid #ffdd69;
    outline-offset: 0;
    z-index: 1;
  }

  .lanes .target {
    outline-color: #80ffd2;
  }

  .lanes .active {
    background: #fff2bd;
    transform: translateY(-2px);
  }

  .lanes button:enabled:hover {
    filter: brightness(1.07);
  }

  @container play (max-width: 510px) {
    .patience.surface {
      padding: 6px;
    }

    .patience-title {
      margin: 4px 5px 10px;
    }

    .lanes {
      padding: 5px;
      border-width: 3px;
    }

    .strip:not(:last-child) {
      margin-bottom: calc(var(--width) * -0.82);
    }

    .strip.covered {
      margin-bottom: calc(var(--width) * -1.1);
    }

    .strip span {
      font-size: calc(var(--width) * 0.385);
      line-height: 1.45;
    }

    .strip i {
      font-size: calc(var(--width) * 0.4);
    }

    .lanes .active,
    .lanes .target {
      outline-width: 2px;
    }
  }
</style>

<script setup lang="ts">
  import { exclude, label, cardText } from "~~/lib/games/cards";
  import { ginDraw, ginDiscard, nextGin, ginLayout, type Gin } from "./rules";

  const props = defineProps<{ state: Gin; name: string }>();
  const emit = defineEmits<{ change: [state: Gin] }>();

  const selected = ref<number | null>(null);

  watch(
    () => props.state,
    () => {
      selected.value = null;
    },
  );

  const preview = computed(() =>
    ginLayout(selected.value === null ? props.state.hands[1] : exclude(props.state.hands[1], selected.value)),
  );

  const discarding = computed(() => props.state.turn === 1 && props.state.phase === "discard");
  const who = (p: number) => (p === 1 ? "You" : props.name);

  const showdown = computed(() => {
    const s = props.state;
    const groups = s.knocker && s.end !== "Gin" ? ginLayout(s.hands[s.knocker]).melds : [];
    return ([1, 2] as const).map((p) => ({ p, ...ginLayout(s.hands[p], s.knocker === p ? [] : groups) }));
  });

  const guidance = computed(() => {
    const s = props.state;
    if (!discarding.value) return "Deadwood is the value of cards outside sets and runs.";

    if (selected.value === null)
      return s.picked === null
        ? "Select a discard to preview your deadwood."
        : "You just took " + cardText(s.picked) + ". Choose a different discard.";

    const after = "Discard " + cardText(selected.value) + " to leave " + preview.value.deadwood + " deadwood. ";
    if (!preview.value.deadwood) return after + "Go gin for a 25-point bonus.";

    return (
      after +
      (preview.value.deadwood <= 10 ? "Knock to end the hand or discard to continue." : "You need 10 or less to knock.")
    );
  });

  const scoring = computed(() => {
    const { knocker, end, points } = props.state;
    if (!knocker) return "Only two cards remain in the stock.";
    if (end === "Knock") return who(knocker) + " knocked and scored the difference in deadwood.";

    const reason = end === "Gin" ? " went gin." : " knocked, but the other hand had equal or lower deadwood.";

    return who(knocker) + reason + " " + (points - 25) + " difference + 25 bonus.";
  });

  function discard(knock: boolean) {
    if (selected.value !== null) emit("change", ginDiscard(props.state, selected.value, knock));
  }
</script>

<template>
  <div class="surface tabletop">
    <div class="hand-title scoreline">
      <strong>Hand {{ state.deal }}</strong
      ><span>You {{ state.scores[1] }} · {{ name }} {{ state.scores[2] }}</span>
    </div>

    <div
      v-if="state.phase === 'round'"
      class="round-panel"
    >
      <h3>{{ state.end }}</h3>
      <p class="table-note">{{ scoring }}</p>
      <p>{{ state.scorer ? who(state.scorer) + " +" + state.points : "No points this hand" }}</p>

      <div
        v-for="row in showdown"
        :key="row.p"
        class="showdown"
      >
        <div class="hand-title">
          <strong>{{ who(row.p) }}</strong><span>{{ row.deadwood }} deadwood</span>
        </div>

        <div class="cards-spread">
          <PlayingCard
            v-for="card in [...row.melds.flat(), ...row.laid, ...row.loose]"
            :key="card"
            :card="card"
          />
        </div>

        <p class="table-note">
          {{ row.melds.map((group) => group.map(cardText).join(" ")).join(" · ") || "No melds"
          }}<span v-if="row.laid.length"> · Laid off {{ row.laid.map(cardText).join(" ") }}</span>
        </p>
      </div>

      <button
        v-if="!state.result"
        class="primary"
        @click="emit('change', nextGin(state))"
      >
        Deal next hand
      </button>
    </div>

    <template v-else>
      <div class="felt gin">
        <div class="backs">
          <div
            v-for="(_, i) in state.hands[2]"
            :key="i"
          >
            <PlayingCard />
          </div>
        </div>

        <div class="draw-piles">
          <button
            aria-label="Draw from stock"
            :disabled="state.turn !== 1 || !['forced', 'draw'].includes(state.phase)"
            @click="emit('change', ginDraw(state, 'stock'))"
          >
            <PlayingCard /><span>Stock · {{ state.stock.length }}</span>
          </button>

          <button
            aria-label="Take discard"
            :disabled="state.turn !== 1 || !['offer', 'draw'].includes(state.phase)"
            @click="emit('change', ginDraw(state, 'discard'))"
          >
            <PlayingCard
              v-if="state.discard.length"
              :card="state.discard.at(-1)"
            /><span
              v-else
              class="vacant"
            /><span>Discard</span>
          </button>
        </div>
      </div>

      <div
        v-if="state.phase === 'offer' && state.turn === 1"
        class="table-actions"
      >
        <button
          class="primary"
          @click="emit('change', ginDraw(state, 'discard'))"
        >
          Take {{ cardText(state.discard.at(-1)!) }}</button
        ><button
          class="secondary"
          @click="emit('change', ginDraw(state, 'pass'))"
        >
          Pass
        </button>
      </div>

      <div class="hand-title">
        <strong>Your hand</strong><span>{{ selected === null ? "" : "After · " }}{{ preview.deadwood }} deadwood</span>
      </div>

      <div
        class="card-rack gin-hand"
        data-play-controls
      >
        <button
          v-for="c in state.hands[1]"
          :key="c"
          :aria-label="label(c)"
          :aria-pressed="selected === c"
          :class="{
            selected: selected === c,
            received: preview.melds.flat().includes(c),
            locked: c === state.picked && discarding,
          }"
          :disabled="!discarding || c === state.picked"
          @click="selected = selected === c ? null : c"
        >
          <PlayingCard :card="c" />
        </button>
      </div>

      <p
        class="table-note"
        aria-live="polite"
      >
        {{ guidance }}
      </p>

      <div
        v-if="discarding"
        class="table-actions"
      >
        <button
          class="secondary"
          :disabled="selected === null"
          @click="discard(false)"
        >
          Discard
        </button>

        <button
          class="primary"
          :disabled="selected === null || preview.deadwood > 10"
          @click="discard(true)"
        >
          {{ preview.deadwood === 0 ? "Go gin" : "Knock" }}
        </button>
      </div>

      <p class="table-note">
        {{
          preview.melds.length
            ? "Melds · " + preview.melds.map((group) => group.map(cardText).join(" ")).join(" · ")
            : "Collect sets or runs of three or more."
        }}
      </p>
    </template>
  </div>
</template>

<style scoped>
  .gin {
    padding: 16px 10px 12px;
    display: grid;
    justify-items: center;
    gap: 24px;
  }

  .backs,
  .draw-piles {
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .backs {
    padding-right: 3cqw;
  }

  .backs div {
    width: clamp(28px, 9cqw, 48px);
    margin-right: clamp(-30px, -5cqw, -14px);
  }

  .draw-piles {
    gap: clamp(38px, 10cqw, 66px);
  }

  .draw-piles button {
    flex-direction: column;
    width: clamp(56px, 22cqw, 82px);
    font-size: 13px;
    font-weight: 650;
    white-space: nowrap;
    gap: 13px;
  }

  .vacant {
    width: 100%;
    aspect-ratio: 0.71;
    border-radius: 10% / 7%;
    border: 2px dashed #ffffff70;
  }

  .draw-piles button:enabled .playing-card {
    outline: 3px solid #ffd95c;
    outline-offset: 3px;
  }

  .draw-piles button:enabled:hover {
    transform: translateY(-3px);
  }

  .gin-hand button:disabled:not(.locked) {
    opacity: 1;
    filter: none;
  }

  .showdown {
    margin-bottom: 20px;
  }

  .cards-spread {
    display: grid;
    grid-template-columns: repeat(10, minmax(0, 1fr));
    gap: 3px;
  }

  @container play (max-width: 410px) {
    .cards-spread {
      grid-template-columns: repeat(5, minmax(0, 1fr));
      gap: 6px;
      margin: auto;
      max-width: 230px;
    }
  }
</style>

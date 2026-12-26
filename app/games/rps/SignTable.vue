<script setup lang="ts">
  import { throwSign, signs, type Rps } from "./rules";

  const props = defineProps<{ state: Rps; name: string }>();
  const emit = defineEmits<{ change: [s: Rps] }>();

  const last = computed(() => props.state.rounds.at(-1));

  const explanation = computed(() => {
    const r = last.value;
    if (!r || props.state.pending !== null) return "";
    if (r.result === "draw") return "Both chose " + signs[r.human]!.toLowerCase() + ". No point.";
    return ["Rock crushes scissors.", "Paper covers rock.", "Scissors cut paper."][r.result === 1 ? r.human : r.bot];
  });
</script>

<template>
  <div class="surface tabletop">
    <div class="duel">
      <div
        v-for="(c, i) in [last?.human, last?.bot]"
        :key="i"
      >
        <strong>{{ i ? name : "You" }}</strong>

        <span :key="state.rounds.length">
          <img
            v-if="c !== undefined && state.pending === null"
            :src="'/art/sign' + c + '.svg'"
            :alt="signs[c]"
          />
          <b v-else>?</b>
        </span>

        <strong>{{ state.score[i] }}</strong>
      </div>

      <small>VS</small>
    </div>

    <p class="table-note">
      {{ explanation || (state.pending === null ? "First to three wins." : "Rock, paper, scissors!") }}
    </p>

    <div
      class="sign-choices"
      data-play-controls
    >
      <button
        v-for="(label, i) in signs"
        :key="i"
        :disabled="state.turn !== 1 || !!state.result"
        :class="{ chosen: state.pending === i }"
        @click="emit('change', throwSign(state, i))"
      >
        <img
          :src="'/art/sign' + i + '.svg'"
          alt=""
        />{{ label }}
      </button>
    </div>

    <div class="history">
      <span
        v-for="(r, i) in state.rounds.slice(-9)"
        :key="i"
        :class="'r' + r.result"
        :title="signs[r.human] + ' vs ' + signs[r.bot]"
        >{{ r.result === 1 ? "W" : r.result === 2 ? "L" : "T" }}</span
      >
    </div>

    <p
      v-if="state.rounds.length"
      class="table-note"
    >
      Your rounds · W win · L loss · T tie
    </p>
  </div>
</template>

<style scoped>
  .duel {
    display: flex;
    position: relative;
    border-radius: 16px;
    overflow: hidden;
  }

  .duel > div {
    flex: 1;
    background: #e4dcff;
    text-align: center;
    display: grid;
    justify-items: center;
    padding: 22px 0;
    gap: 12px;
  }

  .duel > div + div {
    background: #ffe2bd;
  }

  .duel span {
    display: grid;
    place-items: center;
    width: 55%;
    max-width: 146px;
    aspect-ratio: 1;
    animation: pop 0.24s ease-out;
  }

  .duel img,
  .sign-choices img {
    width: 100%;
  }

  .duel b {
    font: 800 clamp(50px, 8vw, 88px) var(--display);
    opacity: 0.34;
  }

  .duel strong:last-child {
    font-size: 33px;
  }

  .duel small {
    position: absolute;
    top: 50%;
    left: 50%;
    translate: -50% -50%;
    background: var(--ink);
    color: white;
    padding: 12px;
    border-radius: 50%;
    font-weight: 850;
  }

  .sign-choices {
    display: flex;
    gap: 9px;
    margin-top: 17px;
  }

  .sign-choices button {
    flex: 1;
    flex-direction: column;
    gap: 4px;
    border: 1.5px solid var(--line);
    border-radius: 13px;
    padding: 9px 7px 12px;
  }

  .sign-choices img {
    max-width: 70px;
  }

  .sign-choices button:enabled:hover,
  .sign-choices .chosen {
    border-color: var(--violet);
    background: var(--lav);
  }

  .history {
    display: flex;
    justify-content: center;
    margin-top: 14px;
    gap: 6px;
    font-size: 14px;
  }

  .history span {
    flex: 0 1 29px;
    text-align: center;
    padding: 5px 0;
    border-radius: 7px;
    font-weight: 800;
    background: #f2eff6;
  }

  .history .r1 {
    background: #b9efda;
    color: #0e624a;
  }

  .history .r2 {
    background: #ffd1ca;
    color: #a63026;
  }
</style>

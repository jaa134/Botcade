<script setup lang="ts">
  import { vBoardNavigation } from "~/directives/boardNavigation";
  import { ArrowLeft, ArrowRight } from "@lucide/vue";
  import { playMancala, sowingPath, type Mancala } from "./rules";

  const props = defineProps<{ state: Mancala; hints: boolean; name: string }>();
  const emit = defineEmits<{ change: [state: Mancala] }>();

  const hover = ref(-1);
  const step = ref(-1);

  const preview = computed(() =>
    props.hints && hover.value >= 0 && props.state.turn === 1 && !props.state.result
      ? sowingPath(props.state, hover.value).at(-1)
      : undefined,
  );

  const note = computed(() => {
    const s = props.state;
    if (preview.value === undefined)
      return s.last?.player === s.turn
        ? "You skip the other player’s store when sowing."
        : "Finish in your store to play again.";

    const next = playMancala(s, hover.value);
    if (next.result) return "This move ends the game. Remaining stones go to their owners.";
    if (next.last?.captured) return "Capture " + next.last.captured + " stones in your store.";
    if (next.turn === 1) return "This pit earns a bonus turn.";
    return "Last stone · " + label(preview.value).split(",")[0];
  });

  const order = [13, 12, 11, 10, 9, 8, 7, 6, 0, 1, 2, 3, 4, 5];
  const colors = ["#ff7060", "#65c6ff", "#ffdb55", "#5adeb0", "#b29afe"];
  const moving = shallowRef<number[] | null>(null);

  const visible = computed(() => moving.value ?? props.state.pits);
  const last = computed(() => props.state.last?.path.at(-1));
  const active = computed(() => (step.value === -1 ? last.value : step.value));

  const canChoose = (i: number) =>
    !props.state.result && !moving.value && props.state.turn === 1 && i < 6 && !!props.state.pits[i];

  function label(i: number) {
    const who = i < 7 ? "Your" : props.name + "’s";
    const position = i === 13 || i === 6 ? "store" : "pit " + (i < 6 ? i + 1 : 13 - i);
    return who + " " + position + ", " + props.state.pits[i] + (props.state.pits[i] === 1 ? " stone" : " stones");
  }

  // A small spiral keeps individual gems visible even after several trips around the board.
  function gem(i: number, n: number, count: number) {
    const large = i === 13 || i === 6;
    const ring = !large && count <= 5;
    const angle = n * (ring ? (2 * Math.PI) / count : 2.4) + i * 0.85;
    const radius = count === 1 ? 0 : ring ? 0.9 : Math.sqrt((n + 0.3) / count);

    const size = large
      ? Math.max(17, Math.min(39, 117 / Math.sqrt(count)))
      : Math.max(15, Math.min(38, 77 / Math.sqrt(count)));

    return {
      left: 50 + Math.cos(angle) * radius * (large ? 33 : 31) + "%",
      top: 50 + Math.sin(angle) * radius * (large ? 41 : 31) + "%",
      width: size + "%",
      backgroundColor: colors[(n + 3 * i) % colors.length],
    };
  }

  // Show the route of a move without changing the saved position or replaying a restored game.
  watch(
    () => props.state,
    (s, old, cleanup) => {
      hover.value = -1;
      moving.value = null;
      step.value = -1;
      const move = s.last;
      if (
        !move ||
        move.player !== old.turn ||
        old.pits[move.from] !== move.path.length ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        return;

      const pits = old.pits.slice();
      pits[move.from] = 0;
      moving.value = pits;
      let n = 0;

      const timer = window.setInterval(
        () => {
          if (n === move.path.length) {
            clearInterval(timer);
            step.value = -1;
            moving.value = null;

            return;
          }

          const i = move.path[n++]!;
          step.value = i;
          pits[i] = pits[i]! + 1;
          moving.value = pits.slice();
        },
        Math.min(105, Math.floor(650 / (move.path.length + 1))),
      );

      cleanup(() => clearInterval(timer));
    },
  );
</script>

<template>
  <div class="kalah">
    <div class="direction away">{{ name }}’s store <ArrowLeft />{{ name }}’s row</div>

    <div
      v-board-navigation
      class="mancala"
      role="group"
      aria-label="Mancala board"
    >
      <button
        v-for="i in order"
        :key="i"
        :aria-label="label(i)"
        :class="{
          store: i === 6 || i === 13,
          home: i === 6,
          active: i === active,
          preview: i === preview,
          from: state.last?.from === i,
        }"
        :disabled="!canChoose(i)"
        @mouseenter="canChoose(i) && (hover = i)"
        @mouseleave="hover = -1"
        @focus="hover = i"
        @blur="hover = -1"
        @click="emit('change', playMancala(state, i))"
      >
        <span class="pit">
          <i
            v-for="(_, n) in visible[i]!"
            :key="n"
            :style="gem(i, n, visible[i]!)"
          />
        </span>
        <b>{{ visible[i] }}</b>
      </button>
    </div>

    <div class="direction home-side">Your row <ArrowRight /> Your store</div>
  </div>

  <p
    v-if="state.turn === 1 && !state.result"
    class="board-note"
  >
    {{ note }}
  </p>
</template>

<style scoped>
  .kalah {
    width: 100%;
    container-type: inline-size;
  }

  .direction {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: clamp(13px, 2.6cqw, 16px);
    font-weight: 750;
  }

  .away {
    color: #9d4536;
    margin: 0 0 14px 3%;
  }

  .home-side {
    justify-content: flex-end;
    color: var(--violet);
    margin: 22px 3% 0 0;
  }

  .mancala {
    display: grid;
    grid-template: repeat(2, minmax(0, 1fr)) / 1.16fr repeat(6, minmax(0, 1fr)) 1.16fr;
    background: linear-gradient(165deg, #ffce7d, #f4a55e 74%);
    padding: 3.4cqw 2.6cqw;
    aspect-ratio: 2.26;
    gap: 1.5cqw 0.95cqw;
    border: clamp(2px, 0.55cqw, 4px) solid #442940;
    border-radius: 7cqw;
    box-shadow:
      inset 0 0.9cqw #ffe2a8,
      0 1cqw #be633b,
      0 1.5cqw #442940,
      0 2.4cqw 3.6cqw #552e4121;
  }

  button {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 1.2cqw;
    border-radius: 4cqw;
    min-width: 0;
  }

  .store {
    grid-column: 1;
    grid-row: 1/3;
  }

  .store.home {
    grid-column: 8;
  }

  .pit {
    position: relative;
    display: block;
    width: 100%;
    aspect-ratio: 1;
    flex-shrink: 0;
    border-radius: 50%;
    border: clamp(1px, 0.34cqw, 2px) solid #57334a;
    background: linear-gradient(145deg, #7e422e, #be6b42);
    box-shadow:
      inset 0 0.9cqw #5f2f3055,
      0 0.52cqw #ffd78f;
    transition:
      box-shadow 0.18s ease-out,
      transform 0.18s ease-out;
  }

  .store .pit {
    aspect-ratio: auto;
    height: 77%;
    border-radius: 8cqw;
  }

  button:enabled:hover .pit,
  button:focus-visible .pit,
  .preview .pit {
    box-shadow:
      0 0 0 0.6cqw #7654ef,
      inset 0 0.9cqw #5f2f3055;
  }

  button.active .pit {
    box-shadow:
      0 0 0 0.6cqw #fffbdc,
      inset 0 0.9cqw #5f2f3055;
  }

  button.from .pit {
    border-style: dashed;
  }

  button.preview .pit {
    box-shadow:
      0 0 0 0.6cqw #fffbdc,
      inset 0 0.9cqw #5f2f3055;
  }

  button b {
    display: grid;
    place-items: center;
    font: 700 clamp(12px, 2.65cqw, 18px)/1 var(--display);
    color: #452334;
    min-width: 4.9cqw;
    padding: 0.35cqw 0.8cqw;
    border-radius: 2cqw;
    background: #ffe3ad;
  }

  .store b {
    color: #fff;
    background: #9e4336;
    min-width: 7cqw;
  }

  .store.home b {
    background: #6440bc;
  }

  .pit i {
    position: absolute;
    transform: translate(-50%, -50%);
    border-radius: 50%;
    aspect-ratio: 1;
    border: clamp(0.8px, 0.23cqw, 1.7px) solid #382539;
    background-image:
      radial-gradient(circle at 29% 24%, #ffffffee 6%, transparent 19%),
      linear-gradient(145deg, transparent 50%, #42224a36);
    box-shadow: 0 0.35cqw 0.38cqw #36162657;
  }

  @media (max-width: 560px) {
    .mancala {
      aspect-ratio: 1.98;
      padding-block: 4cqw;
      gap: 3cqw 1cqw;
    }

    button {
      gap: 1.7cqw;
    }

    button b {
      padding: 0.8cqw 1.3cqw;
    }
  }
</style>

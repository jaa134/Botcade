<script setup lang="ts">
  import { vBoardNavigation } from "~/directives/boardNavigation";
  import { Star, Heart } from "@lucide/vue";
  import { playBoxes, adjacent, sides, type Boxes } from "./rules";

  const props = defineProps<{ state: Boxes; hints: boolean }>();
  const emit = defineEmits<{ change: [state: Boxes] }>();

  const coords = Array.from({ length: 40 }, (_, i) => {
    const vertical = i >= 20;
    const x = vertical ? (i - 20) % 5 : i % 4;
    const y = vertical ? Math.floor((i - 20) / 5) : Math.floor(i / 4);

    const start = "ABCDE"[x]! + (y + 1);
    const end = "ABCDE"[x + Number(!vertical)]! + (y + 1 + Number(vertical));

    return {
      vertical,
      label: start + " to " + end,
      left: (x + Number(!vertical) * 0.5) * 25 + "%",
      top: (y + Number(vertical) * 0.5) * 25 + "%",
    };
  });

  const hover = ref(-1);

  watch(
    () => props.state,
    () => (hover.value = -1),
  );

  const closes = computed(() =>
    props.hints && props.state.turn === 1 && hover.value >= 0 && !props.state.edges[hover.value]
      ? adjacent[hover.value]!.filter((box) =>
          sides[box]!.every((edge) => edge === hover.value || props.state.edges[edge]),
        )
      : [],
  );

  function label(i: number) {
    return ["Draw ", "Purple ", "Coral "][props.state.edges[i]!]! + coords[i]!.label;
  }
</script>

<template>
  <div class="paper">
    <div
      v-board-navigation
      class="boxes"
      role="group"
      aria-label="Dots and Boxes board"
    >
      <div
        v-for="(p, i) in state.owners"
        :key="'box' + i"
        class="box"
        :class="['p' + p, { preview: closes.includes(i) }]"
      >
        <Star
          v-if="p === 1"
          aria-label="Your box"
        /><Heart
          v-if="p === 2"
          aria-label="Bot’s box"
        />
      </div>

      <button
        v-for="(e, i) in coords"
        :key="i"
        class="edge"
        :class="['p' + state.edges[i], { vertical: e.vertical, latest: i === state.last }]"
        :style="{ top: e.top, left: e.left }"
        :aria-label="label(i)"
        :disabled="!!state.result || state.turn !== 1 || !!state.edges[i]"
        @mouseenter="hover = i"
        @mouseleave="hover = -1"
        @focus="hover = i"
        @blur="hover = -1"
        @click="emit('change', playBoxes(state, i))"
      >
        <span />
      </button>

      <i
        v-for="(_, i) in 25"
        :key="'dot' + i"
        :style="{ top: Math.floor(i / 5) * 25 + '%', left: (i % 5) * 25 + '%' }"
      />
    </div>
  </div>

  <p class="board-note">
    {{
      closes.length
        ? "This line closes " + closes.length + (closes.length === 1 ? " box." : " boxes.")
        : "★ Your boxes · ♥ Bot boxes · 16 boxes in all"
    }}
  </p>
</template>

<style scoped>
  .paper {
    width: 100%;
    max-width: min(68vh, 520px);
    border: 2px solid #e0e0ee;
    border-radius: 24px;
    box-shadow:
      0 4px 0 #dbd9f0,
      0 8px 0 #bdb7df,
      0 13px 26px #27264a12;
    background-color: #fffefa;
    background-image:
      linear-gradient(#a1bad628 1px, transparent 1px), linear-gradient(90deg, #a1bad628 1px, transparent 1px);
    background-size: 23px 23px;
    background-position: center;
    container-type: inline-size;
  }

  .boxes {
    position: relative;
    margin: 9%;
    display: grid;
    aspect-ratio: 1;
    grid-template: repeat(4, 1fr) / repeat(4, 1fr);
    --violet-side: #7656ed;
    --coral-side: #f16854;
  }

  .box {
    display: grid;
    place-items: center;
  }

  .p1 {
    --ink-color: var(--violet-side);
  }

  .p2 {
    --ink-color: var(--coral-side);
  }

  .box.preview {
    background: #efeaff;
  }

  .box.p1 {
    background: #ddd4ffcc;
  }

  .box.p2 {
    background: #ffd6c7cc;
  }

  .box svg {
    width: 48%;
    height: 48%;
    stroke-width: 2.1;
    fill: #ffdb4e;
    stroke: #33294a;
    animation: pop 0.24s ease-out;
  }

  .box.p2 svg {
    fill: #ff7664;
  }

  .boxes i {
    pointer-events: none;
    position: absolute;
    transform: translate(-50%, -50%);
    width: 4.15cqw;
    aspect-ratio: 1;
    border-radius: 50%;
    background: #282540;
    box-shadow: 0 0.36cqw #100e27;
  }

  .edge {
    position: absolute;
    transform: translate(-50%, -50%);
    width: 20.5cqw;

    /* Taper the hit area at the dots to separate adjacent horizontal and vertical lines. */
    clip-path: polygon(0 50%, 27% 0, 73% 0, 100% 50%, 73% 100%, 27% 100%);
    height: min(11cqw, 50px);
    border-radius: 10px;
    touch-action: manipulation;
  }

  .edge.vertical {
    transform: translate(-50%, -50%) rotate(90deg);
  }

  .edge:active:enabled {
    transform: translate(-50%, -50%);
  }

  .edge.vertical:active:enabled {
    transform: translate(-50%, -50%) rotate(90deg);
  }

  .edge span {
    flex: none;
    width: 20.5cqw;
    pointer-events: none;
    background: var(--ink-color);
    height: 1.9cqw;
    border-radius: 20px;
  }

  .edge.p0 span {
    height: 1cqw;
    background: repeating-linear-gradient(90deg, #d1cfdd 0 1.9cqw, transparent 1.9cqw 3.2cqw);
  }

  .edge.latest span {
    animation: line 0.18s ease-out;
  }

  .edge.latest:after {
    content: "";
    position: absolute;
    width: 1.2cqw;
    height: 1.2cqw;
    background: white;
    border-radius: 100%;
  }

  .edge.p0:focus-visible span {
    background: #a697fd;
    height: 1.9cqw;
  }

  @media (hover: hover) {
    .edge.p0:enabled:hover span {
      background: #a697fd;
      height: 1.9cqw;
    }
  }

  @keyframes line {
    from {
      transform: scaleX(0.05);
      transform-origin: left;
    }

    to {
      transform: scaleX(1);
      transform-origin: left;
    }
  }
</style>

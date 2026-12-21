<script setup lang="ts">
  defineProps<{ color: string }>();
</script>

<template>
  <span
    class="player-face"
    :style="{ background: color }"
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 40 40"
      fill="none"
      stroke="#252238"
      stroke-linecap="round"
    >
      <g transform="rotate(8 20 20)">
        <path
          d="M14 14v4m12 -4v4"
          stroke-width="3.2"
        />
        <path
          d="M12 23Q20 33 28 23"
          stroke-width="2.7"
        />
      </g>
    </svg>
  </span>
</template>

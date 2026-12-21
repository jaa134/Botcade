<script setup lang="ts">
  defineProps<{ type: string; white: boolean }>();
</script>

<template>
  <svg
    viewBox="0 0 56 56"
    :fill="white ? '#fffdf7' : '#36334e'"
    stroke="#211e36"
    stroke-width="2.4"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <g v-if="type === 'p'">
      <path d="M21 23Q10 7 28 5Q46 7 35 23Q34 34 43 42H13Q22 34 21 23Z" />
      <rect
        x="17"
        y="21"
        width="22"
        height="5"
        rx="2.5"
      />
    </g>

    <g v-if="type === 'n'">
      <path d="M13 43Q14 35 26 29L29 23L18 27L12 31L6 25L17 11L24 9L20 3L31 6Q50 10 43 43Z" />
      <path
        d="M22 16l-3 2m-7 6 1 -1M31 11Q41 17 40 29"
        fill="none"
        :stroke="white ? '#211e36' : '#f0eafa'"
      />
    </g>

    <g v-if="type === 'r'">
      <path d="M12 42L16 36V20L11 16V6H18V12H24V6H32V12H38V6H45V16L40 20V36L44 42Z" />
      <path
        d="M16 20H40M16 35H40"
        :stroke="white ? '#211e36' : '#f0eafa'"
      />
    </g>

    <g v-if="type === 'b'">
      <circle
        cx="28"
        cy="7"
        r="4"
      />
      <path d="M12 43L20 32Q6 25 28 10Q50 25 36 32L44 43Z" />
      <path
        d="M35 16L27 24M19 32H37"
        :stroke="white ? '#211e36' : '#f0eafa'"
      />
    </g>

    <g v-if="type === 'q'">
      <path d="M14 42L7 15L20 27L28 9L36 27L49 15L42 42Z" />
      <circle
        cx="7"
        cy="15"
        r="3.8"
      />

      <circle
        cx="28"
        cy="8"
        r="4"
      />

      <circle
        cx="49"
        cy="15"
        r="3.8"
      />

      <path
        d="M14 35Q28 32 42 35"
        :stroke="white ? '#211e36' : '#f0eafa'"
      />
    </g>

    <g v-if="type === 'k'">
      <path
        d="M28 4V18M22 9H34"
        stroke-width="4.5"
      />
      <path d="M14 42L12 32Q-3 9 23 20L28 15L33 20Q59 9 44 32L42 42Z" />
      <path
        d="M14 34Q28 29 42 34M28 24V30"
        fill="none"
        :stroke="white ? '#211e36' : '#f0eafa'"
      />
    </g>

    <path d="M13 41H43L47 48Q48 51 44 51H12Q8 51 9 48Z" />
  </svg>
</template>

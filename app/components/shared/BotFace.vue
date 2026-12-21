<script setup lang="ts">
  import type { Bot } from "~~/lib/games/types";

  defineProps<{ bot: Bot }>();
</script>

<template>
  <span
    class="bot-face"
    :style="{ background: bot.color }"
    aria-hidden="true"
  >
    <svg
      viewBox="0 0 80 80"
      fill="none"
      stroke="#211f39"
      stroke-width="2.8"
      stroke-linejoin="round"
      stroke-linecap="round"
    >
      <g :transform="bot.skill % 2 ? 'rotate(7 40 45)' : 'rotate(-6 40 45)'">
        <g :fill="bot.shell">
          <path
            v-if="bot.id === 'sprout'"
            d="M39 25Q25 26 24 12Q40 9 40 25Q40 7 57 11Q57 25 39 25Z"
          />
          <path
            v-else-if="bot.id === 'dash'"
            d="M19 31L15 11L33 24M61 31L65 11L47 24"
          />
          <path
            v-else-if="bot.id === 'ace'"
            d="M25 26L22 9L33 17L40 6L47 17L58 9L55 26Z"
            fill="#ffd04e"
          />
          <path
            v-else-if="bot.id === 'nova'"
            d="M23 30L13 14Q26 13 32 25M57 30L67 14Q54 13 48 25"
          />
          <g v-else>
            <path d="M40 26V13" />
            <circle
              cx="40"
              cy="13"
              r="5"
              :fill="bot.id === 'pip' ? '#ff815d' : '#ffcf50'"
            />
          </g>

          <rect
            x="7"
            y="36"
            width="66"
            height="18"
            rx="6"
          />

          <rect
            x="13"
            y="23"
            width="54"
            height="42"
            rx="16"
          />
        </g>

        <path
          d="M20 36Q22 28 34 28"
          stroke="white"
          opacity=".68"
          stroke-width="3.5"
        />

        <rect
          x="19"
          y="33"
          width="42"
          height="25"
          rx="11"
          fill="#222039"
          stroke-width="1"
        />

        <g
          :stroke="bot.id === 'byte' ? '#8df5ff' : bot.id === 'pip' ? '#ffe498' : 'white'"
          stroke-width="3.9"
        >
          <path
            v-if="bot.id === 'pip'"
            d="M26 45q4 -8 8 0M46 45q4 -8 8 0"
          />
          <path
            v-else-if="bot.id === 'dash'"
            d="M26 41l7 4m14 0 7 -4"
          />
          <path
            v-else-if="bot.id === 'ace'"
            d="M28 43l5 2m14 0 5 -2"
          />
          <path
            v-else
            d="M30 41v5m20 -5v5"
          />

          <path
            v-if="bot.id !== 'nova'"
            d="M36 49q4 5 8 0"
            stroke-width="2.6"
          />
          <path
            v-else
            d="M37 50h6"
            stroke-width="2.5"
          />
        </g>

        <path
          v-if="bot.id === 'sprout' || bot.id === 'ace'"
          d="M27 51h3m20 0h3"
          stroke="#ff9aa8"
          stroke-width="2.4"
        />
      </g>
    </svg>
  </span>
</template>

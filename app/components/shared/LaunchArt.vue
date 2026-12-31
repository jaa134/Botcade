<script setup lang="ts">
  const sparks = [
    { x: 59, y: 105, scale: 0.8, fill: "white" },
    { x: 580, y: 100, scale: 1, fill: "#ffdf49" },
    { x: 482, y: 168, scale: 0.72, fill: "white" },
    { x: 157, y: 160, scale: 0.72, fill: "#ffdf49" },
    { x: 550, y: 272, scale: 0.74, fill: "white" },
    { x: 80, y: 285, scale: 0.56, fill: "white" },
  ];
</script>

<template>
  <svg
    viewBox="0 0 640 330"
    fill="none"
    stroke="#211d3c"
    stroke-width="4.5"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <ellipse
      class="orbit"
      cx="320"
      cy="153"
      rx="263"
      ry="81"
      transform="rotate(-10 320 153)"
      stroke="white"
      stroke-width="3"
      stroke-dasharray="9 13"
    />

    <g class="pieces">
      <use
        href="/art/hero.svg#bolt"
        transform="translate(141 82) rotate(-13) scale(1.08)"
      />
      <use
        href="/art/checkers.svg#king"
        transform="translate(80 202) rotate(-23) scale(.92)"
      />
      <use
        href="/art/hero.svg#die"
        transform="translate(560 186) rotate(13) scale(1.12)"
      />

      <g transform="translate(505 74) rotate(19)">
        <rect
          x="-30"
          y="-39"
          width="60"
          height="84"
          rx="8"
          fill="#b4a1ff"
        />
        <rect
          x="-30"
          y="-43"
          width="60"
          height="84"
          rx="8"
          fill="white"
        />
        <g
          fill="#ff6558"
          stroke-width="3"
        >
          <path d="M0 17 -16 1C-28 -12 -10 -25 0 -12C10 -25 28 -12 16 1Z" />
          <path
            d="M-21 -23 -17 -34 -13 -23M-19 -27H-15 M13 32 17 21 21 32M15 28H19"
            stroke="#ef524c"
            fill="none"
          />
        </g>
      </g>
    </g>

    <g
      class="sparks"
      stroke-width="3.5"
    >
      <use
        v-for="spark in sparks"
        :key="spark.x"
        href="/art/hero.svg#spark"
        :transform="`translate(${spark.x} ${spark.y}) scale(${spark.scale})`"
        :fill="spark.fill"
      />

      <path
        d="M201 59l-13 -8 M215 46l-6 -15 M451 104l11 -5 M455 117l9 2"
        stroke-width="4"
      />
    </g>

    <g transform="translate(320 141)">
      <g
        class="robot"
        transform="rotate(6)"
      >
        <use href="/art/hero.svg#mascot-head" />
      </g>
    </g>

    <g transform="rotate(-4 320 262)">
      <g class="title">
        <defs>
          <text
            id="intro-wordmark"
            x="320"
            y="297"
          >
            Botcade
          </text>
        </defs>

        <use
          href="#intro-wordmark"
          y="9"
          fill="#211d3c"
        />
        <use
          href="#intro-wordmark"
          fill="white"
        />
      </g>
    </g>
  </svg>
</template>

<style scoped>
  svg {
    width: 100%;
    overflow: visible;
  }

  .robot {
    animation:
      wake 620ms ease-out both,
      hover 2.4s 620ms ease-in-out infinite,
      blink 2.6s 720ms steps(1) infinite;
  }

  .title {
    font: 860 110px var(--display);
    letter-spacing: -4px;
    text-anchor: middle;
    stroke-width: 13px;
    paint-order: stroke fill;
    transform-origin: 320px 264px;
    animation: pop 440ms 120ms cubic-bezier(0.2, 0.9, 0.3, 1.4) backwards;
  }

  .pieces,
  .sparks {
    transform-origin: 320px 154px;
    animation: pop 530ms 90ms cubic-bezier(0.16, 0.85, 0.28, 1.25) backwards;
  }

  .sparks {
    animation-delay: 240ms;
  }

  .orbit {
    animation: trace 4s linear infinite;
  }

  @keyframes pop {
    from {
      opacity: 0;
      transform: scale(0.35) rotate(-12deg);
    }
  }

  @keyframes wake {
    0% {
      transform: translateY(62px) scale(0.45) rotate(-20deg);
    }
    60% {
      transform: translateY(-9px) scale(1.04) rotate(12deg);
    }
    100% {
      transform: rotate(6deg);
    }
  }

  @keyframes hover {
    0%,
    100% {
      transform: rotate(6deg);
    }
    50% {
      transform: translateY(-7px) rotate(2deg);
    }
  }

  @keyframes blink {
    0% {
      --eye-scale: 0.14;
    }
    4%,
    100% {
      --eye-scale: 1;
    }
  }

  @keyframes trace {
    to {
      stroke-dashoffset: -132;
    }
  }
</style>

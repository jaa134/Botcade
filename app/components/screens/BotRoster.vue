<script setup lang="ts">
  import { ArrowRight } from "@lucide/vue";
  import { bots } from "~~/lib/games/types";

  const emit = defineEmits<{ chooseBot: [skill: number] }>();
</script>

<template>
  <div class="page-title">
    <h1>Meet the bots</h1>
    <p>Choose an opponent to start a game.</p>
  </div>

  <section class="roster">
    <article
      v-for="b in bots"
      :key="b.id"
      class="surface"
    >
      <div class="roster-heading">
        <BotFace :bot="b" />

        <div>
          <h2>{{ b.name }}</h2>
          <small
            ><span
              class="level-bars"
              :class="b.level"
              ><i /><i /><i /></span
            >{{ b.level }} · {{ b.style }}</small
          >
        </div>
      </div>

      <p>{{ b.info }}</p>
      <button
        class="secondary"
        @click="emit('chooseBot', b.skill)"
      >
        Challenge {{ b.name }}<ArrowRight />
      </button>
    </article>
  </section>
</template>

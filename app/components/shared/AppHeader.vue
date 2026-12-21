<script setup lang="ts">
  import { LayoutGrid, Bot as Robot, ChartNoAxesColumn, Volume2, VolumeX, Settings } from "@lucide/vue";

  const nav = [
    { id: "games", title: "Games", icon: LayoutGrid },
    { id: "bots", title: "Bots", icon: Robot },
    { id: "stats", title: "Stats", icon: ChartNoAxesColumn },
  ] as const;

  type Tab = (typeof nav)[number]["id"];

  defineProps<{ active: Tab; soundEnabled: boolean; color: string }>();

  const emit = defineEmits<{
    navigate: [tab: Tab];
    toggleSound: [];
    settings: [];
    profile: [];
  }>();
</script>

<template>
  <header class="topbar">
    <div class="wrap header-row">
      <button
        class="brand"
        @click="emit('navigate', 'games')"
      >
        <img
          src="/art/brand.svg"
          alt=""
        />Botcade
      </button>

      <nav aria-label="Main">
        <button
          v-for="item in nav"
          :key="item.id"
          :class="{ active: active === item.id }"
          @click="emit('navigate', item.id)"
        >
          <component :is="item.icon" />{{ item.title }}
        </button>
      </nav>

      <div class="utilities">
        <button
          class="icon-button"
          :aria-label="soundEnabled ? 'Mute sound' : 'Enable sound'"
          :title="soundEnabled ? 'Mute sound' : 'Enable sound'"
          @click="emit('toggleSound')"
        >
          <Volume2 v-if="soundEnabled" /><VolumeX v-else />
        </button>

        <button
          class="icon-button"
          aria-label="Settings"
          title="Settings"
          @click="emit('settings')"
        >
          <Settings />
        </button>

        <button
          class="profile-link"
          aria-label="Player profile"
          title="Player profile"
          @click="emit('profile')"
        >
          <PlayerFace :color="color" />
        </button>
      </div>
    </div>
  </header>
</template>

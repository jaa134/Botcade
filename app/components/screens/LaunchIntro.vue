<script setup lang="ts">
  const introDurationMs = 1100;

  // Nuxt inlines this before hydration. The prerendered library stays visible
  // when scripts are disabled, a game is linked directly, or motion is reduced.
  onPrehydrate((element) => {
    if (location.hash && location.hash !== "#games") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const key = "botcade.intro";

    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "seen");
    } catch {
      // Skip the intro if we can't remember it for this tab.
      return;
    }

    element.dataset.introStart = String(performance.now());
  });

  const layer = useTemplateRef<HTMLButtonElement>("layer");
  const visible = ref(true);
  let timer: ReturnType<typeof setTimeout> | undefined;

  function stopListening() {
    clearTimeout(timer);
    window.removeEventListener("keydown", dismiss);
    window.removeEventListener("hashchange", dismiss);
  }

  function dismiss() {
    stopListening();
    visible.value = false;
  }

  onMounted(() => {
    const start = layer.value?.dataset.introStart;

    if (start === undefined) {
      visible.value = false;
      return;
    }

    window.addEventListener("keydown", dismiss);
    window.addEventListener("hashchange", dismiss);

    // Slow loads have already played the entrance while the app downloaded.
    const elapsed = performance.now() - Number(start);
    timer = setTimeout(dismiss, Math.max(0, introDurationMs - elapsed));
  });

  onBeforeUnmount(stopListening);
</script>

<template>
  <Transition
    name="intro"
    type="transition"
  >
    <button
      v-if="visible"
      ref="layer"
      type="button"
      tabindex="-1"
      class="intro"
      aria-label="Skip Botcade intro"
      @click="dismiss"
    >
      <span
        class="scene"
        aria-hidden="true"
      >
        <LaunchArt />

        <span class="meter">
          <i
            v-for="n in 10"
            :key="n"
            :style="{ animationDelay: n * 75 + 'ms' }"
          />
        </span>
      </span>
    </button>
  </Transition>
</template>

<style scoped>
  .intro {
    display: none;
    position: fixed;
    inset: 0;
    z-index: 100;
    width: 100%;
    height: 100%;
    overflow: hidden;
    touch-action: none;
    background: radial-gradient(ellipse at 50% 45%, #eee8ff 0%, #d2c4ff 48%, #a78dff 100%);
  }

  .intro[data-intro-start] {
    display: grid;
    place-items: center;
    /* Leave the static page accessible even if the app bundle never arrives. */
    animation: uncover 6s step-end forwards;
  }

  .intro:active:enabled {
    transform: none;
  }

  .intro::before {
    content: "";
    position: absolute;
    inset: 0;
    --step: clamp(46px, 5vw, 75px);
    background-image:
      repeating-linear-gradient(-10deg, #ffffff59 0 1px, transparent 2px var(--step)),
      repeating-linear-gradient(80deg, #ffffff59 0 1px, transparent 2px var(--step));
    mask-image: radial-gradient(ellipse closest-side, transparent 10%, black 100%);
  }

  .scene {
    display: grid;
    justify-items: center;
    position: relative;
    /* Constrain the art by height when the phone is sideways. */
    width: min(98vw, 650px, 134svh);
  }

  .meter {
    display: flex;
    gap: 3px;
    width: 34%;
    height: clamp(15px, 3.4vw, 22px);
    padding: 4px;
    margin-top: 5%;
    border-radius: 8px;
    background: #282346;
    box-shadow: 0 3px 0 #ffffffa6;
  }

  .meter i {
    flex: 1;
    background: linear-gradient(#ffe96b 65%, #ffb941 65%);
    border-radius: 2px;
    animation:
      charge 160ms ease-out backwards,
      glint 1.6s linear infinite;
  }

  .intro-leave-active {
    transition: opacity 220ms ease-in;
  }

  .intro-leave-active .scene {
    transition: transform 220ms ease-in;
  }

  .intro-leave-to .scene {
    transform: scale(1.08);
  }

  .intro-leave-to {
    opacity: 0;
  }

  @keyframes charge {
    from {
      opacity: 0.14;
      transform: scale(0.7);
    }
  }

  @keyframes glint {
    70%,
    100% {
      opacity: 1;
    }
    85% {
      opacity: 0.55;
    }
  }

  @keyframes uncover {
    to {
      visibility: hidden;
    }
  }
</style>

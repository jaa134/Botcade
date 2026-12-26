// Keep the visible hand or board in place while Vue changes the surrounding
// prompts, scores and actions. Measure each update so manual scrolling still wins.
export function usePlayPosition() {
  const page = useTemplateRef<HTMLElement>("matchPage");
  const area = useTemplateRef<HTMLElement>("playArea");
  let previous: { element: HTMLElement; top: number } | undefined;

  onBeforeUpdate(() => {
    if (!area.value || window.scrollY <= 0) return;

    const controls = area.value.querySelector<HTMLElement>("[data-play-controls]");
    const bounds = controls?.getBoundingClientRect();
    const element = controls && bounds && bounds.top < innerHeight && bounds.bottom > 0 ? controls : area.value;

    previous = { element, top: element.getBoundingClientRect().top };
  });

  onUpdated(() => {
    const anchor = previous;
    previous = undefined;
    const container = page.value;
    if (!container) return;

    container.style.paddingBottom = "";
    if (!anchor?.element.isConnected) return;

    const change = anchor.element.getBoundingClientRect().top - anchor.top;
    const target = Math.max(0, window.scrollY + change);

    // A shorter page would otherwise clamp the scroll position at its new end.
    const missing = target + innerHeight - document.body.offsetHeight;
    if (missing > 0) container.style.paddingBottom = Math.ceil(missing) + "px";

    if (Math.abs(window.scrollY - target) >= 1) window.scrollTo({ top: target, behavior: "instant" });
  });

  function reset() {
    if (page.value) page.value.style.paddingBottom = "";
  }

  onMounted(() => window.addEventListener("resize", reset));
  onBeforeUnmount(() => window.removeEventListener("resize", reset));
}

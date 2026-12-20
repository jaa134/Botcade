import { newProfile, readProfile, storageKey } from "../../lib/profile";

export function usePlayerProfile() {
  const profile = reactive(newProfile());
  const ready = ref(false);
  const storageFailed = ref(false);

  onMounted(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) Object.assign(profile, readProfile(stored));
    } catch {
      storageFailed.value = true;
    }
    ready.value = true;
    watch(profile, () => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(profile));
        storageFailed.value = false;
      } catch {
        storageFailed.value = true;
      }
    });
  });

  return { profile, ready, storageFailed };
}

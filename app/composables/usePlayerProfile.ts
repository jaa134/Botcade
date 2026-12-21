import { newProfile } from "../../lib/profile";
import { fieldKey, fields, loadProfile, readEntry, saveKey } from "../../lib/storage/profileStore";

export function usePlayerProfile(onRemoteSave: (pair: string | null) => void) {
  const profile = reactive(newProfile());
  const ready = ref(false);
  const storageFailed = ref(false);
  let syncing = false;

  function persist(key: string, value: unknown) {
    if (syncing) return;

    try {
      if (value === undefined) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
      storageFailed.value = false;
    } catch {
      storageFailed.value = true;
    }
  }

  function synchronize(event: StorageEvent) {
    syncing = true;

    try {
      if (event.storageArea !== localStorage) return;

      if (event.key === null) {
        Object.assign(profile, newProfile());
        onRemoteSave(null);
      } else {
        // Read the latest value even if several events were queued in a background tab.
        const pair = readEntry(localStorage, profile, event.key);
        if (pair !== undefined) onRemoteSave(pair);
      }
    } catch {
      storageFailed.value = true;
    } finally {
      syncing = false;
    }
  }

  onMounted(() => {
    try {
      const loaded = loadProfile(localStorage);
      Object.assign(profile, loaded.profile);
      storageFailed.value = loaded.failed;
    } catch {
      storageFailed.value = true;
    }

    ready.value = true;

    // Synchronous watchers keep remote updates inside the synchronization guard.
    for (const field of fields) {
      watch(
        () => profile[field],
        (value) => persist(fieldKey(field), value),
        { deep: true, flush: "sync" },
      );
    }

    // Game states are replaced on commit. Never traverse or rewrite the other boards.
    watch(
      () => ({ ...profile.saves }),
      (next, prior) => {
        for (const key of new Set([...Object.keys(prior), ...Object.keys(next)])) {
          if (next[key] !== prior[key]) persist(saveKey(key), next[key]);
        }
      },
      { flush: "sync" },
    );

    window.addEventListener("storage", synchronize);
  });

  onUnmounted(() => window.removeEventListener("storage", synchronize));

  return { profile, ready, storageFailed };
}

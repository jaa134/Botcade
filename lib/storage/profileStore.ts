import { isSave, legacyStorageKey, newProfile, parseProfile, readProfile, removeSave, type Profile } from "../profile";

const prefix = "botcade.v2.";
const savePrefix = prefix + "save.";
export const saveKey = (pair: string) => savePrefix + pair;

export const fields = [
  "name",
  "color",
  "sound",
  "hints",
  "gameplaySpeed",
  "pauseAfterTrick",
  "history",
  "favorites",
] as const;

export const fieldKey = (field: (typeof fields)[number]) => prefix + field;

// Only remove the original once every entry has been written. If a quota error
// interrupted migration, the next visit fills gaps without rolling back newer data.
function migrate(storage: Storage, profile: Profile) {
  for (const key of fields) {
    if (storage.getItem(fieldKey(key)) === null) storage.setItem(fieldKey(key), JSON.stringify(profile[key]));
  }

  for (const [pair, save] of Object.entries(profile.saves)) {
    if (storage.getItem(saveKey(pair)) === null) storage.setItem(saveKey(pair), JSON.stringify(save));
  }

  storage.removeItem(legacyStorageKey);
}

export function readEntry(storage: Storage, profile: Profile, key: string) {
  if (key.startsWith(savePrefix)) {
    const pair = key.slice(savePrefix.length);
    const json = storage.getItem(key);

    if (json === null) removeSave(profile, pair);
    else {
      let value: unknown;

      try {
        value = JSON.parse(json);
      } catch {
        /* Only this save is damaged. */
      }

      if (isSave(pair, value)) profile.saves[pair] = value;
      else {
        removeSave(profile, pair);
        storage.removeItem(key);
      }
    }

    return pair;
  }

  const field = fields.find((name) => fieldKey(name) === key);
  if (!field) return;

  const json = storage.getItem(key);
  const source = json === null ? newProfile() : parseProfile({ [field]: JSON.parse(json) });

  Object.assign(profile, { [field]: source[field] });
}

export function loadProfile(storage: Storage) {
  let profile = newProfile();
  let failed = false;
  const legacy = storage.getItem(legacyStorageKey);

  if (legacy !== null) {
    try {
      profile = readProfile(legacy);
      migrate(storage, profile);
    } catch (error) {
      failed = true;
      if (error instanceof SyntaxError) storage.removeItem(legacyStorageKey);
    }
  }

  // Take a snapshot of keys first since a damaged entry may be removed.
  const keys = Array.from({ length: storage.length }, (_, index) => storage.key(index));

  for (const key of keys) {
    if (!key?.startsWith(prefix)) continue;

    try {
      readEntry(storage, profile, key);
    } catch {
      failed = true;
    }
  }

  return { profile, failed };
}

import { record, validState } from "./storage/validation";
import { games, isSolo } from "./catalog";
import { gameplaySpeeds, type GameplaySpeed } from "./gameplay";
import type { Match } from "./games";
import { isBotSkill, type BotSkill, type GameId, type Result } from "./games/types";

export type Opponent = BotSkill | typeof soloSeat;
export type RecordEntry = { id: GameId; bot: Opponent; result: NonNullable<Result> };
type Save = { state: Match; bot: Opponent };

export type Profile = {
  name: string;
  color: string;
  sound: boolean;
  hints: boolean;
  gameplaySpeed: GameplaySpeed;
  pauseAfterTrick: boolean;
  favorites: GameId[];
  history: RecordEntry[];
  saves: Record<string, Save>;
};

export const colors = ["#ffda66", "#ffab97", "#b5e8d2", "#b3d9ff", "#c9baff", "#ffb6d8"];
export const legacyStorageKey = "botcade.v1";

export function newProfile(): Profile {
  return {
    name: "You",
    color: colors[0]!,
    sound: true,
    hints: true,
    gameplaySpeed: "normal",
    pauseAfterTrick: false,
    favorites: [],
    history: [],
    saves: {},
  };
}

export const soloSeat = -2;
export const pairing = (id: GameId, skill: number) => (isSolo(id) ? id : id + "-" + skill);

export function removeSave(profile: Profile, key: string) {
  const { [key]: _removed, ...rest } = profile.saves;
  profile.saves = rest;
}

export function savedBot(profile: Profile, id: GameId) {
  return Object.values(profile.saves).find((s) => s.state.id === id)?.bot;
}

export function toggleFavorite(profile: Profile, id: GameId) {
  profile.favorites = profile.favorites.includes(id)
    ? profile.favorites.filter((game) => game !== id)
    : [...profile.favorites, id];
}

const knownGame = (id: unknown): id is GameId => games.some((game) => id === game.id);

const knownSeat = (id: GameId, index: unknown): index is Opponent =>
  isSolo(id) ? index === soloSeat : isBotSkill(index);

export function isSave(key: string, value: unknown): value is Save {
  if (!record(value) || !record(value.state)) return false;

  const { id, turn, result } = value.state;

  return (
    knownGame(id) &&
    typeof value.bot === "number" &&
    knownSeat(id, value.bot) &&
    key === pairing(id, value.bot) &&
    result === null &&
    (turn === 1 || (!isSolo(id) && turn === 2)) &&
    validState[id](value.state)
  );
}

// Keep usable fields when an older profile has incomplete preferences or obsolete games.
export function readProfile(json: string): Profile {
  return parseProfile(JSON.parse(json));
}

export function parseProfile(data: Partial<Profile> | null): Profile {
  const profile = newProfile();
  if (!data) return profile;

  if (typeof data.name === "string") profile.name = data.name.trim().slice(0, 16) || profile.name;
  if (data.color && colors.includes(data.color)) profile.color = data.color;
  if (typeof data.sound === "boolean") profile.sound = data.sound;
  if (typeof data.hints === "boolean") profile.hints = data.hints;
  if (data.gameplaySpeed && gameplaySpeeds.includes(data.gameplaySpeed)) profile.gameplaySpeed = data.gameplaySpeed;
  if (typeof data.pauseAfterTrick === "boolean") profile.pauseAfterTrick = data.pauseAfterTrick;
  if (Array.isArray(data.favorites)) profile.favorites = [...new Set(data.favorites.filter(knownGame))];

  if (Array.isArray(data.history)) {
    profile.history = data.history.filter(
      (entry) => knownGame(entry?.id) && knownSeat(entry.id, entry.bot) && [1, 2, "draw"].includes(entry.result),
    );
  }

  for (const [key, save] of Object.entries(data.saves ?? {})) {
    if (isSave(key, save)) profile.saves[key] = save;
  }

  return profile;
}

export function summarize(history: RecordEntry[], opponent: number) {
  const rows = games
    .filter((game) => opponent === -1 || isSolo(game.id) === (opponent === soloSeat))
    .map(({ id, title, color }) => ({ id, title, color, played: 0, wins: 0, losses: 0, draws: 0 }));

  const byGame = new Map(rows.map((row) => [row.id, row]));
  const totals = { played: 0, wins: 0, losses: 0, draws: 0 };

  for (const record of history) {
    if (opponent !== -1 && record.bot !== opponent) continue;

    const row = byGame.get(record.id)!;
    const column = record.result === 1 ? "wins" : record.result === 2 ? "losses" : "draws";

    row.played++;
    row[column]++;
    totals.played++;
    totals[column]++;
  }

  return { rows, totals };
}

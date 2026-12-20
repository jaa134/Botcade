import { games, isSolo } from "./catalog";
import type { Match } from "./games";
import { bots, type GameId, type Result } from "./games/types";

export type RecordEntry = { id: GameId; bot: number; result: NonNullable<Result> };
type Save = { state: Match; bot: number };
export type Profile = {
  name: string;
  color: string;
  sound: boolean;
  hints: boolean;
  pauseAfterTrick: boolean;
  favorites: GameId[];
  history: RecordEntry[];
  saves: Record<string, Save>;
};
export const colors = ["#ffda66", "#ffab97", "#b5e8d2", "#b3d9ff", "#c9baff", "#ffb6d8"];
export const storageKey = "botcade.v1";

export function newProfile(): Profile {
  return {
    name: "You",
    color: colors[0]!,
    sound: true,
    hints: true,
    pauseAfterTrick: false,
    favorites: [],
    history: [],
    saves: {},
  };
}

export const soloSeat = -2;
export const pairing = (id: GameId, skill: number) => (isSolo(id) ? id : id + "-" + skill);
export function savedBot(profile: Profile, id: GameId) {
  return Object.values(profile.saves).find((s) => s.state.id === id)?.bot;
}

export function toggleFavorite(profile: Profile, id: GameId) {
  profile.favorites = profile.favorites.includes(id)
    ? profile.favorites.filter((game) => game !== id)
    : [...profile.favorites, id];
}

const knownGame = (id: unknown): id is GameId => games.some((game) => id === game.id);
const knownSeat = (id: GameId, index: unknown) =>
  isSolo(id) ? index === soloSeat : bots.some((bot) => bot.skill === index);

// Keep usable fields when an older profile has incomplete preferences or obsolete games.
export function readProfile(json: string): Profile {
  const data: Partial<Profile> | null = JSON.parse(json);
  const profile = newProfile();
  if (!data) return profile;
  if (typeof data.name === "string") profile.name = data.name.trim().slice(0, 16) || profile.name;
  if (data.color && colors.includes(data.color)) profile.color = data.color;
  if (typeof data.sound === "boolean") profile.sound = data.sound;
  if (typeof data.hints === "boolean") profile.hints = data.hints;
  if (typeof data.pauseAfterTrick === "boolean") profile.pauseAfterTrick = data.pauseAfterTrick;
  if (Array.isArray(data.favorites)) profile.favorites = [...new Set(data.favorites.filter(knownGame))];
  if (Array.isArray(data.history)) {
    profile.history = data.history.filter(
      (entry) => knownGame(entry?.id) && knownSeat(entry.id, entry.bot) && [1, 2, "draw"].includes(entry.result),
    );
  }
  for (const [key, save] of Object.entries(data.saves ?? {})) {
    const state = save?.state;
    if (
      knownGame(state?.id) &&
      knownSeat(state.id, save.bot) &&
      key === pairing(state.id, save.bot) &&
      state.result === null &&
      (state.turn === 1 || (!isSolo(state.id) && state.turn === 2))
    ) {
      profile.saves[key] = save;
    }
  }
  return profile;
}

export function summarize(history: RecordEntry[], opponent: number) {
  const rows = games
    .filter((game) => opponent === -1 || isSolo(game.id) === (opponent === soloSeat))
    .map((game) => ({ ...game, played: 0, wins: 0, losses: 0, draws: 0 }));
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

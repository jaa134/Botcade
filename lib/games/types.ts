export type { GameId } from "../catalog";

export type Player = 1 | 2;
export type Result = Player | "draw" | null;
export type Cell = Player | 0;

export const winner = (one: number, two: number): NonNullable<Result> => (one === two ? "draw" : one > two ? 1 : 2);
export const other = (p: Player): Player => (p === 1 ? 2 : 1);
export const pick = <T>(a: T[]): T => a[Math.floor(Math.random() * a.length)]!;
export const belongs = (n: number, p: Player) => (p === 1 ? n > 0 : n < 0);

export const bots = [
  {
    id: "pip",
    name: "Pip",
    level: "Easy",
    style: "Curious",
    info: "Tries surprising moves, bids on hunches and takes chances at 21.",
    skill: 0,
    color: "#ffe59f",
    shell: "#ffc74b",
  },

  {
    id: "sprout",
    name: "Sprout",
    level: "Easy",
    style: "Cautious",
    info: "Guards high cards, bids low and often stands early.",
    skill: 1,
    color: "#c6ecd2",
    shell: "#73d898",
  },

  {
    id: "byte",
    name: "Byte",
    level: "Medium",
    style: "Balanced",
    info: "Balances attack and defense. Likes a steady 17 at Blackjack.",
    skill: 2,
    color: "#ded5ff",
    shell: "#a791ff",
  },

  {
    id: "dash",
    name: "Dash",
    level: "Medium",
    style: "Aggressive",
    info: "Leads with power, bids boldly and doubles down early.",
    skill: 3,
    color: "#ffd2c3",
    shell: "#ff8d6e",
  },

  {
    id: "nova",
    name: "Nova",
    level: "Hard",
    style: "Tactical",
    info: "Keeps pairs intact and saves strong cards for later tricks.",
    skill: 4,
    color: "#c0e6ff",
    shell: "#6abffa",
  },

  {
    id: "ace",
    name: "Ace",
    level: "Hard",
    style: "Precise",
    info: "Tracks threats, times a knock and adjusts to the dealer’s card.",
    skill: 5,
    color: "#ffcfe3",
    shell: "#ff88b9",
  },
] as const;

export type Bot = (typeof bots)[number];

export type BotSkill = Bot["skill"];

export const isBotSkill = (value: unknown): value is BotSkill => bots.some((bot) => bot.skill === value);

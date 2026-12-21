// Keep save checks independent of the game engines. Opening the library must not
// need to load chess, run a search, or deal a fresh hand to inspect a save.
import type { GameId } from "../catalog";

type Check = (input: unknown) => boolean;

export function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const fields = (checks: Record<string, Check>) => (value: unknown) =>
  record(value) && Object.entries(checks).every(([key, check]) => check(value[key]));

const either =
  (...options: unknown[]) =>
  (value: unknown) =>
    options.includes(value);

const nullable = (check: Check) => (value: unknown) => value === null || check(value);

const list =
  (check: Check, min = 0, max = min || Infinity) =>
  (value: unknown): value is unknown[] =>
    Array.isArray(value) && value.length >= min && value.length <= max && value.every(check);

const numberIn =
  (min: number, max = Number.MAX_SAFE_INTEGER) =>
  (value: unknown) =>
    typeof value === "number" && Number.isSafeInteger(value) && value >= min && value <= max;

const flag = (value: unknown) => typeof value === "boolean";
const text = (value: unknown) => typeof value === "string";
const count = numberIn(0);
const integer = numberIn(Number.MIN_SAFE_INTEGER);

const cell = numberIn(0, 2);
const player = either(1, 2);
const both = (check: Check) => fields({ 1: check, 2: check });

const seat = numberIn(0, 3);
const card = numberIn(0, 51);
const cards = list(card, 0, 52);
const hands = list(cards, 4);
const scores = list(integer, 4);
const plays = list(fields({ seat, card }), 0, 4);

const tile = list(numberIn(0, 6), 2);
const tiles = list(tile, 0, 28);

const dice = list(numberIn(1, 6), 5);
const sign = numberIn(0, 2);
const ocean = numberIn(0, 48);

const waters = fields({
  ships: (value) =>
    list(list(ocean, 2, 4), 3)(value) && value.every((ship, i) => Array.isArray(ship) && ship.length === i + 2),
  shots: list(ocean, 0, 49),
  scan: nullable(fields({ at: ocean, count: numberIn(0, 9) })),
});

const lines = (size: number) =>
  fields({
    cells: list(cell, size),
    line: list(numberIn(0, size - 1), 0, 4),
    last: numberIn(-1, size - 1),
  });

const patience = (free: boolean) => {
  const columns = free ? 8 : 7;

  return fields({
    columns: list(cards, columns),
    hidden: list(numberIn(0, free ? 0 : 6), columns),
    cells: list(nullable(card), free ? 4 : 0, free ? 4 : 0),
    foundations: list(cards, 4),
    stock: cards,
    waste: cards,
    moves: count,
  });
};

const trickTable = fields({
  seat,
  dealer: seat,
  hands,
  deal: count,
  trick: plays,
  previous: plays,
  scores,
  taken: list(count, 4),
  points: scores,
  bids: list(numberIn(-1, 5), 4),
  heartsBroken: flag,
  up: numberIn(-1, 51),
  trump: numberIn(-1, 3),
  maker: numberIn(-1, 3),
  alone: flag,
  passed: cards,
});

const tricks =
  (...phases: string[]) =>
  (s: Record<string, unknown>) => {
    if (!trickTable(s) || !either(...phases, "play", "collect", "round")(s.phase)) return false;
    if (s.id !== "hearts" && !card(s.up)) return false;
    if (s.id === "ohhell" && (!numberIn(0, 8)(s.deal) || !seat(s.trump))) return false;

    if (s.id === "euchre") {
      const bidding = s.phase === "order" || s.phase === "call";
      if (bidding ? s.maker !== -1 || s.trump !== -1 : !seat(s.maker) || !seat(s.trump)) return false;
    }

    if (s.phase === "play" && hands(s.hands) && typeof s.seat === "number" && !list(card, 1, 13)(s.hands[s.seat]))
      return false;
    if (s.phase === "discard" && s.seat !== s.dealer) return false;
    if (s.phase === "collect" && (!Array.isArray(s.trick) || s.trick.length !== (s.alone ? 3 : 4))) return false;
    return s.turn === (s.phase === "collect" ? 2 : s.phase === "round" || s.seat === 0 ? 1 : 2);
  };

const square = (value: unknown) => typeof value === "string" && /^[a-h][1-8]$/.test(value);

export const validState: Record<GameId, (s: Record<string, unknown>) => boolean> = {
  tic: lines(9),
  four: lines(42),

  checkers: fields({
    cells: list(numberIn(-2, 2), 64),
    forced: nullable(numberIn(0, 63)),
    last: list(numberIn(0, 63), 0, 64),
    positions: list(text),
  }),

  chess: fields({
    fen: (value) =>
      typeof value === "string" &&
      /^(?:[prnbqkPRNBQK1-8]+\/){7}[prnbqkPRNBQK1-8]+ [wb] [-KQkq]+ (?:-|[a-h][36]) \d+ \d+$/.test(value),
    last: list(square, 0, 2),
    moves: list(text),
    check: flag,
  }),

  boxes: fields({
    edges: list(cell, 40),
    owners: list(cell, 16),
    last: numberIn(-1, 39),
    completed: list(numberIn(0, 15), 0, 2),
  }),

  reversi: fields({
    cells: list(cell, 64),
    last: numberIn(-1, 63),
    flipped: list(numberIn(0, 63), 0, 64),
    passed: nullable(player),
  }),

  mancala: fields({
    pits: list(numberIn(0, 48), 14),
    last: nullable(fields({ player, from: numberIn(0, 13), path: list(numberIn(0, 13), 1, 48), captured: count })),
  }),

  fleet: fields({
    placing: flag,
    waters: both(waters),
    last: nullable(fields({ at: ocean, by: player, what: either("scan", "hit", "miss", "sunk") })),
  }),

  minesweeper: fields({
    open: list(flag, 81),
    mines: (value) => list(numberIn(0, 80), 0, 10)(value) && [0, 10].includes(value.length),
    flags: list(numberIn(0, 80), 0, 81),
    moves: count,
    exploded: either(null),
  }),

  dice: (s) =>
    fields({
      scores: both(list(nullable(count), 12)),
      dice: s.rolls === 0 ? list(count, 0, 0) : dice,
      kept: list(flag, 5),
      rolls: numberIn(0, 3),
      last: nullable(fields({ combo: numberIn(0, 11), pts: count, player, dice })),
    })(s),

  rps: (s) =>
    fields({
      rounds: list(fields({ human: sign, bot: sign, result: either(1, 2, "draw") })),
      score: list(count, 2),
      pending: s.turn === 1 ? either(null) : sign,
    })(s),

  dominoes: fields({
    hands: both(tiles),
    line: tiles,
    stock: tiles,
    passes: count,
    last: either(null, "left", "right"),
    drawn: count,
  }),

  eights: fields({
    hands: both(cards),
    discard: list(card, 1, 52),
    stock: cards,
    active: seat,
    passes: count,
    last: either("start", "draw", "pass", "play"),
  }),

  gin: (s) =>
    fields({
      phase: either("offer", "forced", "draw", "discard", "round"),
      deal: numberIn(1),
      hands: both(list(card, 10, 11)),
      stock: cards,
      discard: s.phase === "discard" ? cards : list(card, 1, 52),
      picked: nullable(card),
      scores: both(count),
      end: either(null, "Gin", "Knock", "Undercut", "Stock exhausted"),
      knocker: nullable(player),
      points: count,
      scorer: nullable(player),
    })(s),

  blackjack: (s) =>
    fields({
      phase: s.turn === 1 ? either("player", "round") : either("rival", "dealer"),
      deal: numberIn(1, 5),
      stock: cards,
      hands: both(list(card, 2, 21)),
      dealer: list(card, 2, 21),
      doubled: both(flag),
      scores: both(integer),
      points: both(integer),
    })(s),

  president: (s) =>
    s.turn === (s.seat === 0 ? 1 : 2) &&
    fields({
      phase: either("play", "round"),
      deal: numberIn(1),
      seat,
      hands,
      pile: list(card, 0, 4),
      leader: seat,
      passed: list(seat, 0, 4),
      order: list(seat, 0, 4),
      scores,
      ranks: (ranks) => list(seat, 0, 4)(ranks) && (ranks.length === 0 || new Set(ranks).size === 4),
      trade: (value) => value === undefined || fields({ gave: cards, received: cards, partner: seat })(value),
      last: nullable(fields({ seat, cards })),
    })(s),

  euchre: tricks("order", "call", "discard"),
  hearts: tricks("pass"),
  ohhell: tricks("predict"),

  solitaire: patience(false),
  freecell: patience(true),
};

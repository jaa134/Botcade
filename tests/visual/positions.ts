import type { Match } from "../../lib/games";
import type { Tricks } from "../../app/games/tricks/rules";
import { startDice } from "../../app/games/dice/rules";

// Freeze deals and rolls so comparisons isolate changes to rendering.
const euchre: Tricks = {
  id: "euchre",
  deal: 0,
  turn: 1,
  result: null,
  seat: 0,
  dealer: 3,
  hands: [
    [7, 8, 9, 10, 46],
    [20, 21, 33, 50, 51],
    [12, 23, 24, 35, 36],
    [22, 25, 47, 48, 49],
  ],
  phase: "order",
  trick: [],
  previous: [],
  scores: [0, 0, 0, 0],
  taken: [0, 0, 0, 0],
  points: [0, 0, 0, 0],
  heartsBroken: false,
  up: 37,
  bids: [-1, -1, -1, -1],
  trump: -1,
  maker: -1,
  alone: false,
  passed: [],
};

export const positions = {
  euchre,

  fleet: {
    id: "fleet",
    placing: false,
    turn: 1,
    result: null,
    waters: {
      1: {
        ships: [
          [8, 9],
          [13, 20, 27],
          [36, 37, 38, 39],
        ],
        shots: [0, 14, 8, 30, 20],
        scan: null,
      },
      2: {
        ships: [
          [15, 16],
          [25, 26, 27],
          [1, 2, 3, 4],
        ],
        shots: [15, 16, 32, 25],
        scan: { at: 25, count: 2 },
      },
    },
    last: { at: 20, by: 2, what: "hit" },
  },

  dice: {
    ...startDice(),
    rolls: 2,
    dice: [5, 1, 3, 5, 5],
    kept: [true, false, false, true, false],
  },

  solitaire: {
    id: "solitaire",
    turn: 1,
    result: null,
    columns: [
      [7],
      [29, 31],
      [34, 46, 21],
      [43, 4, 37, 20],
      [22, 38, 1, 12, 16],
      [14, 50, 6, 41, 49, 19],
      [13, 10, 36, 15, 27, 44, 23],
    ],
    hidden: [0, 1, 2, 3, 4, 5, 6],
    cells: [],
    foundations: [[], [], [], []],
    stock: [42, 17, 0, 35, 5, 11, 28, 30, 9, 24, 3, 39, 33, 18, 25, 45, 40, 51, 47, 2, 8, 32, 48],
    waste: [26],
    moves: 1,
  },

  freecell: {
    id: "freecell",
    turn: 1,
    result: null,
    columns: [
      [32, 4, 49, 9, 40, 45, 29],
      [8, 43, 50, 51, 0, 21, 22],
      [37, 33, 25, 20, 2, 47, 10],
      [34, 44, 11, 27, 17, 15, 19],
      [31, 38, 30, 6, 26, 13],
      [1, 42, 24, 5, 48, 14],
      [12, 46, 36, 28, 23, 16],
      [3, 39, 41, 7, 35, 18],
    ],
    hidden: [0, 0, 0, 0, 0, 0, 0, 0],
    cells: [null, null, null, null],
    foundations: [[], [], [], []],
    stock: [],
    waste: [],
    moves: 0,
  },

  president: {
    id: "president",
    deal: 1,
    turn: 2,
    result: null,
    phase: "play",
    seat: 1,
    hands: [
      [15, 18, 31, 19, 32, 20, 48, 36, 49, 37, 38, 51],
      [14, 27, 2, 28, 41, 29, 17, 30, 5, 45, 33, 46, 25],
      [40, 4, 43, 6, 21, 34, 47, 9, 10, 23, 24, 50, 12],
      [3, 16, 42, 44, 7, 8, 22, 35, 11, 0, 13, 26, 39],
    ],
    pile: [1],
    leader: 0,
    passed: [],
    order: [],
    scores: [0, 0, 0, 0],
    ranks: [],
    last: { seat: 0, cards: [1] },
  },
} satisfies Record<string, Match>;

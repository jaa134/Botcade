import { best, erratic } from "../../../lib/games/cards";
import { other, pick, type Player, type Result } from "../../../lib/games/types";

export const vessels = ["Skiff", "Cutter", "Flagship"];
export const ocean = Array.from({ length: 49 }, (_, i) => i);
export const position = (i: number) => "ABCDEFG"[i % 7]! + (Math.floor(i / 7) + 1);

const nearby = (a: number, b: number) =>
  Math.max(Math.abs((a % 7) - (b % 7)), Math.abs(Math.floor(a / 7) - Math.floor(b / 7))) <= 1;

type Waters = { ships: number[][]; shots: number[]; scan: { at: number; count: number } | null };

export type Fleet = {
  id: "fleet";
  turn: Player;
  result: Result;
  placing: boolean;
  waters: Record<Player, Waters>;
  last: null | { at: number; by: Player; what: "scan" | "hit" | "miss" | "sunk" };
};

export function layout(ships: number[][], ship: number, start: number, vertical: boolean): number[] | null {
  if (!vessels[ship] || !ocean.includes(start)) return null;

  const cells = Array.from({ length: ship + 2 }, (_, i) => start + i * (vertical ? 7 : 1));
  if (cells.at(-1)! >= 49 || (!vertical && (start % 7) + ship + 2 > 7)) return null;
  if (ships.some((parts, i) => i !== ship && parts.some((p) => cells.includes(p)))) return null;
  return cells;
}

export function randomWaters(): Waters {
  const ships: number[][] = [[], [], []];

  for (const i of [2, 1, 0]) {
    const options = ocean
      .flatMap((at) => [layout(ships, i, at, false), layout(ships, i, at, true)])
      .filter((v): v is number[] => !!v);

    ships[i] = pick(options);
  }

  return { ships, shots: [], scan: null };
}

export function startFleet(): Fleet {
  return {
    id: "fleet",
    turn: 1,
    result: null,
    placing: true,
    waters: { 1: randomWaters(), 2: randomWaters() },
    last: null,
  };
}

export function fleetReady(s: Fleet): Fleet {
  return s.placing ? { ...s, placing: false } : s;
}

export function setShip(s: Fleet, ship: number, start: number, vertical: boolean): Fleet {
  const waters = s.waters[1];
  const cells = layout(waters.ships, ship, start, vertical);

  if (!s.placing || !cells) return s;

  const ships = waters.ships.slice();
  ships[ship] = cells;

  return { ...s, waters: { ...s.waters, 1: { ...waters, ships } } };
}

export const sunk = (w: Waters) => w.ships.filter((ship) => ship.every((p) => w.shots.includes(p)));
export const hits = (w: Waters) => w.shots.filter((p) => w.ships.some((ship) => ship.includes(p)));
export const scanArea = (at: number) => ocean.filter((p) => nearby(p, at));

export function fire(s: Fleet, at: number, scan = false): Fleet {
  const target = other(s.turn);
  const w = s.waters[target];

  if (s.placing || s.result || !ocean.includes(at) || (scan ? w.scan : w.shots.includes(at))) return s;

  const next = { ...w };
  let what: NonNullable<Fleet["last"]>["what"] = "scan";

  if (scan) next.scan = { at, count: w.ships.flat().filter((p) => nearby(p, at)).length };
  else {
    next.shots = [...w.shots, at];
    const ship = w.ships.find((parts) => parts.includes(at));
    what = ship ? (ship.every((i) => next.shots.includes(i)) ? "sunk" : "hit") : "miss";
  }

  return {
    ...s,
    turn: target,
    waters: { ...s.waters, [target]: next },
    last: { at, by: s.turn, what },
    result: sunk(next).length === 3 ? s.turn : null,
  };
}

// The search receives only the revealed hits, misses, wrecks and sonar report.
function targetCell(shots: number[], known: number[], wrecks: number[], scan: Waters["scan"], skill: number) {
  const open = ocean.filter((i) => !shots.includes(i));
  if (erratic(skill)) return pick(open);

  const exposed = known.filter((i) => !wrecks.includes(i));
  const remaining = scan ? scan.count - known.filter((p) => nearby(p, scan.at)).length : 0;
  const adjacent = (a: number, b: number) => nearby(a, b) && (a % 7 === b % 7 || Math.abs(a - b) === 1);

  return best(open, (i) => {
    let score = i % 2 ? 1 : 0;
    if (scan && nearby(i, scan.at)) score += remaining ? 6 : -100;

    for (const p of exposed) {
      if (!adjacent(i, p)) continue;

      score += 10;
      if (skill >= 3 && exposed.includes(2 * p - i) && adjacent(p, 2 * p - i)) score += 16;
    }

    return score;
  });
}

export function fleetBot(s: Fleet, skill: number) {
  const w = s.waters[1];
  if (!w.scan && !w.shots.length && skill >= 2) return fire(s, pick([8, 12, 24, 36, 40]), true);
  return fire(s, targetCell(w.shots, hits(w), sunk(w).flat(), w.scan, skill));
}

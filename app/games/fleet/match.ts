import { type Fleet, position } from "./rules";
import { tableLabels } from "../../../lib/tableInfo";

export { startFleet as start } from "./rules";

export function prompt(s: Fleet, skill: number): [string, string] {
  const { name, end, thinking } = tableLabels(s, skill);
  if (s.placing) return ["Place your fleet", "Choose a ship and set its starting square, or launch as is."];

  const last = s.last;

  const report = last
    ? (last.by === 1 ? "You" : name) +
      " · " +
      position(last.at) +
      " · " +
      (last.what === "scan" ? "Sonar" : last.what === "sunk" ? "Ship sunk" : last.what === "hit" ? "Hit" : "Miss")
    : "Pick a square in " + name + "’s waters.";

  return [s.result ? end : s.turn === 1 ? "Your turn" : thinking, report];
}

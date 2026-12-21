import { bots, type Result } from "./games/types";

export function tableLabels(s: { result: Result }, skill: number) {
  const name = bots[skill]!.name;
  const thinking = name + " is thinking…";
  const end = s.result === "draw" ? "It’s a draw" : s.result === 1 ? "You won!" : name + " won";

  return { name, thinking, end };
}

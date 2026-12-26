import { registry, type Match } from "./index";

export async function botStep(state: Match, skill: number, maxDepth?: number): Promise<Match> {
  if (state.result || state.turn !== 2) return state;

  const opponent = registry[state.id].bot;
  return opponent ? opponent(state, skill, maxDepth) : state;
}

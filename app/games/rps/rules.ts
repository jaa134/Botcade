import { pick, type Result } from "../../../lib/games/types";

export const signs = ["Rock", "Paper", "Scissors"];

type Throw = { human: number; bot: number; result: NonNullable<Result> };

export type Rps = ({ turn: 1; pending: null } | { turn: 2; pending: number }) & {
  id: "rps";
  result: Result;
  rounds: Throw[];
  score: number[];
};

export function startRps(): Rps {
  return { id: "rps", turn: 1, result: null, rounds: [], pending: null, score: [0, 0] };
}

export function throwSign(s: Rps, sign: number): Rps {
  if (s.turn !== 1 || s.result || !signs[sign]) return s;
  return { ...s, turn: 2, pending: sign };
}

// Only completed rounds are available to the predictor. The pending throw stays private.
export function predict(rounds: Throw[], skill: number) {
  const last = rounds.at(-1);
  const options = [0, 1, 2];

  if (!last || Math.random() < [1, 0.8, 0.55, 0.35, 0.2, 0.1][skill]!) return pick(options);

  let sample = rounds;

  if (skill >= 3) {
    const responses = rounds.filter((_, i) => rounds[i - 1]?.human === last.human);
    if (responses.length) sample = responses;
  }

  const counts = options.map((sign) => sample.filter((r) => r.human === sign).length);
  const guess = pick(options.filter((i) => counts[i] === Math.max(...counts)));

  return (guess + 1) % 3;
}

export function resolveThrow(s: Rps, bot: number): Rps {
  if (s.pending === null || s.result || !signs[bot]) return s;

  const human = s.pending;
  const result = human === bot ? "draw" : (bot + 1) % 3 === human ? 1 : 2;
  const score = s.score.slice();

  if (result !== "draw") score[result - 1] = score[result - 1]! + 1;

  return {
    ...s,
    turn: 1,
    pending: null,
    rounds: [...s.rounds, { human, bot, result }],
    score,
    result: score.includes(3) ? result : null,
  };
}

export function signTurn(s: Rps, skill: number) {
  return resolveThrow(s, predict(s.rounds, skill));
}

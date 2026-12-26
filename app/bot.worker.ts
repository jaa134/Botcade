import { botStep } from "../lib/games/bots";

self.onmessage = async ({ data }) => {
  try {
    const next = await botStep(data.state, data.skill);

    // A rejected move returns the original position. Detect it before the
    // worker boundary clones it and makes it look like a new turn.
    self.postMessage(next === data.state ? null : next);
  } catch (error) {
    console.error(error);
    self.postMessage(null);
  }
};

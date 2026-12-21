import { botStep } from "../lib/games/bots";

self.onmessage = async ({ data }) => {
  try {
    self.postMessage(await botStep(data.state, data.skill));
  } catch (error) {
    console.error(error);
    self.postMessage(null);
  }
};

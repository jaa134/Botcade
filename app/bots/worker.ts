import type { Match } from "../../lib/games";

const timeout = 15_000;

// A strategy import can also hang in a browser that doesn't support workers.
export function withTimeout<T>(pending: Promise<T>, signal: AbortSignal) {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => fail(new Error("Bot timed out")), timeout);
    const cancel = () => fail(signal.reason);

    function cleanup() {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
    }

    function fail(reason: unknown) {
      cleanup();
      reject(reason);
    }

    signal.addEventListener("abort", cancel, { once: true });

    pending.then((value) => {
      cleanup();
      resolve(value);
    }, fail);

    if (signal.aborted) cancel();
  });
}

export async function workerMove(state: Match, skill: number, signal: AbortSignal) {
  const worker = new Worker(new URL("../bot.worker.ts", import.meta.url), { type: "module" });

  try {
    const reply = new Promise<Match>((resolve, reject) => {
      worker.onerror = (event) => {
        event.preventDefault();
        reject(new Error(event.message));
      };

      worker.onmessageerror = () => reject(new Error("Unreadable bot reply"));

      worker.onmessage = ({ data }: MessageEvent<Match | null>) => {
        if (!data || data.id !== state.id) reject(new Error("Invalid bot reply"));
        else resolve(data);
      };

      worker.postMessage({ state, skill });
    });

    return await withTimeout(reply, signal);
  } finally {
    worker.terminate();
  }
}

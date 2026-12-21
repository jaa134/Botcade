import type { Profile } from "../../lib/profile";
import type { Player, Result } from "../../lib/games/types";

export function useGameSound(profile: Profile) {
  let audio: AudioContext | undefined;

  function audioReady() {
    if (!profile.sound || !window.AudioContext) return;

    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
  }

  function chime(pitches: number[]) {
    if (!profile.sound || !audio) return;

    const context = audio;

    pitches.forEach((hz, i) => {
      const osc = context.createOscillator(),
        gain = context.createGain();

      const when = context.currentTime + i * 0.105;

      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.058, when);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.19);
      osc.connect(gain).connect(context.destination);
      osc.start(when);
      osc.stop(when + 0.2);
    });
  }

  function sound() {
    profile.sound = !profile.sound;
    audioReady();
    chime([530, 700]);
  }

  function playMove(player: Player, result: Result) {
    if (result) chime(result === 1 ? [440, 554, 659, 880] : [494, 370, 330]);
    else chime(player === 1 ? [530] : [410]);
  }

  onBeforeUnmount(() => {
    void audio?.close();
  });

  return { audioReady, sound, playMove };
}

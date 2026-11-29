/** Lightweight Web Audio chimes for the Summon and Exorcise rituals. No audio files, no network. */

type RitualSound = "summon" | "exorcise";

const NOTES: Record<RitualSound, readonly number[]> = {
  summon: [196, 261.63], // low, ominous rise
  exorcise: [523.25, 659.25, 783.99], // bright C major arpeggio
};

let context: AudioContext | null = null;
let muted = false;

export function isRitualSoundMuted(): boolean {
  return muted;
}

export function setRitualSoundMuted(value: boolean): void {
  muted = value;
}

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  context ??= new Ctor();
  return context;
}

/** Plays a short chime. Safe to call anywhere: silently does nothing if muted or unsupported. */
export function playRitualSound(sound: RitualSound): void {
  if (muted) return;
  try {
    const ctx = getContext();
    if (!ctx) return;
    if (ctx.state === "suspended") void ctx.resume();
    const start = ctx.currentTime + 0.01;
    NOTES[sound].forEach((frequency, index) => {
      const at = start + index * 0.11;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = sound === "summon" ? "triangle" : "sine";
      oscillator.frequency.setValueAtTime(frequency, at);
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.12, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.45);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(at);
      oscillator.stop(at + 0.5);
    });
  } catch {
    // Audio is decorative; never let it break the ritual.
  }
}

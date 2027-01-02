// A plucked string when a thread moves. Off until someone asks for it, and made here, so there's nothing to download.

let context: AudioContext | null = null;
let on = false;
const listeners = new Set<() => void>();

export const soundOn = () => on;
export const soundOnServer = () => false;
export function watchSound(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function setSound(next: boolean) {
  on = next;
  // Only a press can start it, and this is always one.
  if (on) {
    context ??= new AudioContext();
    void context.resume();
    pluck([0, 2]);
  } else void context?.suspend();
  listeners.forEach((l) => l());
}

/** D, F, G, A, C and up: any of them sound right together. */
const NOTES = [146.83, 174.61, 196, 220, 261.63, 293.66, 349.23, 392];

/** One string: a burst of noise going round a loop that softens it each time. */
export function string(at: BaseAudioContext, hz: number) {
  const rate = at.sampleRate;
  const loop = Math.round(rate / hz);
  const buffer = at.createBuffer(1, Math.round(rate * 1.6), rate);
  const out = buffer.getChannelData(0);
  for (let i = 0; i < out.length; i++) {
    out[i] = i < loop ? (Math.random() * 2 - 1) * 0.5 : (out[i - loop] + out[Math.max(0, i - loop - 1)]) * 0.4975;
  }
  const play = at.createBufferSource();
  play.buffer = buffer;
  return play;
}

/** Plucks these notes (places in NOTES), one just after another. */
export function pluck(notes: readonly number[]) {
  if (!on || !context) return;
  const soft = context.createBiquadFilter();
  soft.type = "lowpass";
  soft.frequency.value = 1500;
  const level = context.createGain();
  level.gain.value = 0.16;
  soft.connect(level).connect(context.destination);
  notes.forEach((n, i) => {
    const s = string(context!, NOTES[n % NOTES.length]);
    s.connect(soft);
    s.start(context!.currentTime + i * 0.07);
  });
}

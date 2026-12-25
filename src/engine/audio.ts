import type { SoundName } from './types';

interface Tone {
  type: OscillatorType;
  from: number;
  to: number;
  duration: number;
  gain: number;
  delay?: number;
}

/** Efectos sintetizados con Web Audio: no hay archivos de sonido que descargar. */
const SOUNDS: Record<SoundName, Tone[]> = {
  eat: [{ type: 'square', from: 420, to: 640, duration: 0.06, gain: 0.05 }],
  power: [
    { type: 'square', from: 330, to: 660, duration: 0.12, gain: 0.07 },
    { type: 'square', from: 660, to: 990, duration: 0.16, gain: 0.07, delay: 0.1 },
  ],
  shoot: [{ type: 'sawtooth', from: 900, to: 220, duration: 0.09, gain: 0.04 }],
  hit: [{ type: 'square', from: 520, to: 180, duration: 0.09, gain: 0.06 }],
  bounce: [{ type: 'triangle', from: 300, to: 340, duration: 0.05, gain: 0.12 }],
  explode: [{ type: 'sawtooth', from: 200, to: 40, duration: 0.35, gain: 0.1 }],
  punch: [
    { type: 'square', from: 190, to: 55, duration: 0.1, gain: 0.14 },
    { type: 'sawtooth', from: 900, to: 120, duration: 0.05, gain: 0.05 },
  ],
  block: [{ type: 'triangle', from: 240, to: 130, duration: 0.07, gain: 0.16 }],
  swing: [{ type: 'triangle', from: 520, to: 150, duration: 0.08, gain: 0.05 }],
  special: [
    { type: 'sawtooth', from: 180, to: 760, duration: 0.2, gain: 0.07 },
    { type: 'square', from: 760, to: 240, duration: 0.18, gain: 0.05, delay: 0.16 },
  ],
  bell: [
    { type: 'triangle', from: 1180, to: 1160, duration: 0.5, gain: 0.14 },
    { type: 'triangle', from: 1770, to: 1750, duration: 0.3, gain: 0.06 },
  ],
  skid: [{ type: 'sawtooth', from: 720, to: 560, duration: 0.12, gain: 0.025 }],
  turbo: [{ type: 'sawtooth', from: 120, to: 900, duration: 0.45, gain: 0.07 }],
  pass: [{ type: 'triangle', from: 640, to: 960, duration: 0.09, gain: 0.08 }],
  levelUp: [523, 659, 784, 1047].map((f, i) => ({
    type: 'square' as const,
    from: f,
    to: f,
    duration: 0.1,
    gain: 0.06,
    delay: i * 0.09,
  })),
  lose: [440, 349, 262, 175].map((f, i) => ({
    type: 'square' as const,
    from: f,
    to: f * 0.94,
    duration: 0.16,
    gain: 0.07,
    delay: i * 0.14,
  })),
};

let context: AudioContext | null = null;
let muted = false;

/** Los navegadores solo permiten sonido tras un gesto: llamar desde un clic. */
export function unlockAudio() {
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume().catch(() => {});
  } catch {
    context = null;
  }
}

export function setMuted(value: boolean) {
  muted = value;
}

export function playSound(name: SoundName) {
  if (!context || muted || context.state !== 'running') return;
  for (const tone of SOUNDS[name]) {
    const start = context.currentTime + (tone.delay ?? 0);
    const end = start + tone.duration;
    const osc = context.createOscillator();
    const amp = context.createGain();
    osc.type = tone.type;
    osc.frequency.setValueAtTime(tone.from, start);
    osc.frequency.exponentialRampToValueAtTime(tone.to, end);
    amp.gain.setValueAtTime(tone.gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(amp).connect(context.destination);
    osc.start(start);
    osc.stop(end);
  }
}

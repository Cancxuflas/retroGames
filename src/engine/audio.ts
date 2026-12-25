import type { SoundName } from './types';

interface Tone {
  /** `noise` es ruido filtrado: golpes de bobina, gomas y metal. */
  type: OscillatorType | 'noise';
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
  flipper: [
    { type: 'noise', from: 1900, to: 300, duration: 0.045, gain: 0.3 },
    { type: 'triangle', from: 150, to: 60, duration: 0.06, gain: 0.2 },
  ],
  bumper: [
    { type: 'noise', from: 3200, to: 500, duration: 0.05, gain: 0.3 },
    { type: 'triangle', from: 210, to: 70, duration: 0.09, gain: 0.28 },
    { type: 'sine', from: 1320, to: 1300, duration: 0.18, gain: 0.05 },
  ],
  sling: [
    { type: 'noise', from: 2600, to: 400, duration: 0.05, gain: 0.28 },
    { type: 'triangle', from: 260, to: 90, duration: 0.06, gain: 0.18 },
  ],
  drop: [
    { type: 'noise', from: 1400, to: 250, duration: 0.07, gain: 0.32 },
    { type: 'sine', from: 660, to: 640, duration: 0.14, gain: 0.07 },
  ],
  spinner: [{ type: 'noise', from: 5200, to: 2600, duration: 0.022, gain: 0.14 }],
  ramp: [
    { type: 'noise', from: 900, to: 2600, duration: 0.3, gain: 0.07 },
    { type: 'sine', from: 520, to: 1040, duration: 0.24, gain: 0.07 },
  ],
  rollover: [{ type: 'sine', from: 1180, to: 1170, duration: 0.12, gain: 0.08 }],
  plunger: [
    { type: 'noise', from: 700, to: 160, duration: 0.12, gain: 0.34 },
    { type: 'sine', from: 190, to: 70, duration: 0.14, gain: 0.2 },
  ],
  knocker: [
    { type: 'noise', from: 2400, to: 180, duration: 0.09, gain: 0.5 },
    { type: 'triangle', from: 120, to: 45, duration: 0.13, gain: 0.36 },
  ],
  drain: [
    { type: 'noise', from: 500, to: 120, duration: 0.3, gain: 0.2 },
    { type: 'sine', from: 330, to: 110, duration: 0.5, gain: 0.1 },
  ],
  switch: [
    { type: 'noise', from: 2800, to: 900, duration: 0.018, gain: 0.3 },
    { type: 'triangle', from: 420, to: 260, duration: 0.03, gain: 0.12 },
  ],
  motor: [{ type: 'triangle', from: 92, to: 84, duration: 0.1, gain: 0.07 }],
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
let noiseBuffer: AudioBuffer | null = null;
let master: GainNode | null = null;
let muted = false;
let volume = 1;

/** Los navegadores solo permiten sonido tras un gesto: llamar desde un clic. */
export function unlockAudio() {
  try {
    if (!context) {
      context = new AudioContext();
      master = context.createGain();
      master.connect(context.destination);
      applyLevel();
    }
    if (context.state === 'suspended') void context.resume().catch(() => {});
  } catch {
    context = null;
  }
}

function applyLevel() {
  if (master) master.gain.value = muted ? 0 : volume;
}

export function setMuted(value: boolean) {
  muted = value;
  applyLevel();
}

/** Volumen general, de 0 a 1. */
export function setVolume(value: number) {
  volume = value;
  applyLevel();
}

/** Para sonidos hechos a medida; `null` si ahora no se puede o no se debe sonar. */
export function audioOutput(): { audio: AudioContext; out: AudioNode } | null {
  return context && master && !muted && context.state === 'running' ? { audio: context, out: master } : null;
}

export function noiseSource(audio: AudioContext): AudioBufferSourceNode {
  if (!noiseBuffer) {
    noiseBuffer = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate);
    const samples = noiseBuffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const source = audio.createBufferSource();
  source.buffer = noiseBuffer;
  return source;
}

export function playSound(name: SoundName) {
  const output = audioOutput();
  if (!output) return;
  const { audio: context, out } = output;
  for (const tone of SOUNDS[name]) {
    const start = context.currentTime + (tone.delay ?? 0);
    const end = start + tone.duration;
    const amp = context.createGain();
    let source: AudioScheduledSourceNode;
    let pitch: AudioParam;
    let output: AudioNode;
    if (tone.type === 'noise') {
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      source = noiseSource(context);
      source.connect(filter);
      pitch = filter.frequency;
      output = filter;
    } else {
      const osc = context.createOscillator();
      osc.type = tone.type;
      source = output = osc;
      pitch = osc.frequency;
    }
    pitch.setValueAtTime(tone.from, start);
    pitch.exponentialRampToValueAtTime(tone.to, end);
    amp.gain.setValueAtTime(tone.gain, start);
    amp.gain.exponentialRampToValueAtTime(0.0001, end);
    output.connect(amp).connect(out);
    source.start(start);
    source.stop(end);
  }
}

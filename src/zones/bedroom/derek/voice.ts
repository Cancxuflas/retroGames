import { audioOutput, noiseSource } from '../../../engine/audio';
import { type CatSound, PURR_SECONDS } from './brain';

/**
 * Un maullido de verdad, medido cada 7 centésimas: su tono en hercios y la fuerza de cada
 * armónico. El «mi-a-u» está en cómo la voz pasa del segundo al tercero y acaba en el primero.
 * Medido sobre «Meow of a pleading cat», de Heismark (Wikimedia Commons, dominio público).
 */
const PITCH = [598, 597, 601, 603, 595, 593, 588, 583, 580, 579, 576, 569, 564, 560, 550, 539];
const HARMONICS = [
  [2, 3, 2, 2, 5, 9, 10, 8, 1, 0, 0, 3, 8, 11, 10, 2],
  [4, 11, 18, 22, 22, 19, 12, 3, 4, 6, 4, 8, 9, 5, 2, 2],
  [2, 11, 17, 33, 24, 32, 34, 34, 65, 47, 50, 100, 35, 13, 9, 4],
  [0, 1, 4, 13, 11, 5, 6, 10, 10, 5, 5, 4, 0, 0, 0, 0],
  [0, 0, 0, 1, 5, 11, 17, 19, 13, 14, 13, 1, 1, 1, 1, 0],
  [0, 0, 0, 0, 1, 4, 5, 6, 8, 8, 11, 7, 12, 6, 1, 0],
];
/** Lo que dura el original. */
const LENGTH = 1.05;

export function meow(audio: BaseAudioContext, out: AudioNode) {
  const start = audio.currentTime + 0.01;
  // Derek es un macho robusto: algo más grave que el original, y nunca dos veces igual.
  const tone = 0.86 + Math.random() * 0.12;
  const length = LENGTH * (0.72 + Math.random() * 0.2);
  const throat = audio.createGain();
  throat.gain.value = 0.34;
  throat.connect(out);

  // La garganta tiembla un poco; sin esto suena a máquina.
  const tremor = noiseSource(audio);
  tremor.loop = true;
  const slow = audio.createBiquadFilter();
  slow.type = 'lowpass';
  slow.frequency.value = 28;
  const cents = audio.createGain();
  cents.gain.value = 320;
  tremor.connect(slow).connect(cents);

  const sources: AudioScheduledSourceNode[] = [tremor];
  const voice = (levels: readonly number[], k: number) => {
    const string = audio.createOscillator();
    string.frequency.setValueCurveAtTime(PITCH.map((hz) => hz * tone * k), start, length);
    cents.connect(string.detune);
    const level = audio.createGain();
    level.gain.value = 0;
    level.gain.setValueCurveAtTime([0, ...levels.map((v) => v / 100), 0], start, length);
    string.connect(level).connect(throat);
    sources.push(string);
  };
  HARMONICS.forEach((levels, i) => voice(levels, i + 1));
  // La grabación no pasaba de 4 kHz: los dos siguientes prolongan la caída.
  const last = HARMONICS.at(-1)!;
  voice(last.map((v) => v * 0.6), 7);
  voice(last.map((v) => v * 0.35), 8);

  // Aire que se escapa con la voz.
  const air = noiseSource(audio);
  air.loop = true;
  const lips = audio.createBiquadFilter();
  lips.type = 'bandpass';
  lips.frequency.value = 2400;
  lips.Q.value = 0.8;
  const breath = audio.createGain();
  breath.gain.value = 0;
  breath.gain.setValueCurveAtTime([0, 0.04, 0.09, 0.09, 0.06, 0.03, 0], start, length);
  air.connect(lips).connect(breath).connect(throat);
  sources.push(air);

  for (const source of sources) {
    source.start(start);
    source.stop(start + length);
  }
}

/** Ronroneo: ruido grave que late unas 26 veces por segundo, al compás de la respiración. */
function purr(audio: AudioContext, out: AudioNode) {
  const start = audio.currentTime;
  const end = start + PURR_SECONDS;
  const rumble = noiseSource(audio);
  rumble.loop = true;
  const chest = audio.createBiquadFilter();
  chest.type = 'lowpass';
  chest.frequency.value = 260;
  const flutter = audio.createGain();
  flutter.gain.value = 0.5;
  const beat = audio.createOscillator();
  beat.frequency.value = 26;
  const depth = audio.createGain();
  depth.gain.value = 0.5;
  beat.connect(depth).connect(flutter.gain);
  const breath = audio.createGain();
  breath.gain.setValueAtTime(0.0001, start);
  for (let t = 0, inhale = true; t < PURR_SECONDS - 0.7; t += 0.7, inhale = !inhale) {
    breath.gain.linearRampToValueAtTime(inhale ? 0.55 : 0.36, start + t + 0.25);
    breath.gain.linearRampToValueAtTime(0.2, start + t + 0.7);
  }
  breath.gain.linearRampToValueAtTime(0.0001, end);
  rumble.connect(chest).connect(flutter).connect(breath).connect(out);
  for (const source of [rumble, beat]) {
    source.start(start);
    source.stop(end);
  }
  return end;
}

let purringUntil = 0;

export function speak(sound: CatSound) {
  const output = audioOutput();
  if (!output) return;
  const { audio, out } = output;
  if (sound === 'meow') meow(audio, out);
  // Acariciarlo muy seguido no debe apilar ronroneos.
  else if (audio.currentTime > purringUntil - 0.5) purringUntil = purr(audio, out);
}

import { audioOutput, noiseSource } from '../../../engine/audio';
import { PURR_SECONDS } from './brain';

let purringUntil = 0;

/** Ronroneo: ruido grave que late unas 26 veces por segundo, al compás de la respiración. */
export function purr() {
  const output = audioOutput();
  if (!output) return;
  const { audio, out } = output;
  const start = audio.currentTime;
  // Acariciarlo muy seguido no debe apilar ronroneos.
  if (start <= purringUntil - 0.5) return;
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
  purringUntil = end;
}

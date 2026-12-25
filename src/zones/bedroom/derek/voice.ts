import { audioOutput, noiseSource } from '../../../engine/audio';
import { type CatSound, PURR_SECONDS } from './brain';

/** Maullido: una nota que sube y cae, con el timbre de una boca que se abre y se cierra. */
function meow(audio: AudioContext, out: AudioNode) {
  const start = audio.currentTime;
  const length = 0.55 + Math.random() * 0.25;
  const pitch = 560 + Math.random() * 90;
  const throat = audio.createOscillator();
  throat.type = 'sawtooth';
  throat.frequency.setValueAtTime(pitch * 0.8, start);
  throat.frequency.linearRampToValueAtTime(pitch * 1.18, start + length * 0.3);
  throat.frequency.linearRampToValueAtTime(pitch * 0.72, start + length);
  const amp = audio.createGain();
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.linearRampToValueAtTime(0.42, start + length * 0.22);
  amp.gain.linearRampToValueAtTime(0.32, start + length * 0.6);
  amp.gain.linearRampToValueAtTime(0.0001, start + length);
  // «mi-a-u»: cada filtro es una resonancia de la boca.
  for (const [closed, open, end, gain] of [[500, 1050, 600, 1], [2300, 1700, 1000, 0.5]] as const) {
    const mouth = audio.createBiquadFilter();
    mouth.type = 'bandpass';
    mouth.Q.value = 4;
    mouth.frequency.setValueAtTime(closed, start);
    mouth.frequency.linearRampToValueAtTime(open, start + length * 0.45);
    mouth.frequency.linearRampToValueAtTime(end, start + length);
    const level = audio.createGain();
    level.gain.value = gain;
    throat.connect(mouth).connect(level).connect(amp);
  }
  amp.connect(out);
  throat.start(start);
  throat.stop(start + length);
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

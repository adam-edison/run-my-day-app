import type { SpeechFile } from '../speech-preparation/speech-preparation.domain';
import { toWaveFile } from '../speech-preparation/wave-file.helpers';
import type { DecodedSound } from './default-sound.domain';

const LONGEST_SECONDS = 6;
const FADE_OUT_SECONDS = 1;

export function toOwnSoundFile({ channels, samplesPerSecond }: DecodedSound): SpeechFile {
  const longestCount = LONGEST_SECONDS * samplesPerSecond;
  const isTooLong = channels.some(channel => channel.length > longestCount);
  const heard = channels.map(channel => channel.subarray(0, longestCount));
  const mixed = toOneChannel(heard);
  const samples = isTooLong ? withFadeOut(mixed, FADE_OUT_SECONDS * samplesPerSecond) : mixed;
  return toWaveFile({ samples, samplesPerSecond });
}

function toOneChannel(channels: Float32Array[]): Float32Array {
  const [first = new Float32Array()] = channels;
  return first.map((_, index) => {
    const total = channels.reduce((sum, channel) => sum + (channel[index] ?? 0), 0);
    return total / channels.length;
  });
}

function withFadeOut(samples: Float32Array, fadeCount: number): Float32Array {
  return samples.map((sample, index) => {
    const leftCount = samples.length - index;
    return sample * Math.min(1, leftCount / fadeCount);
  });
}

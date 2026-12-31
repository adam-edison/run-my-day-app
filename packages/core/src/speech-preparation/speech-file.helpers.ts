import type { SpeechFile, SpokenAudio } from './speech-preparation.domain';
import { toWaveFile } from './wave-file.helpers';

const HEARD_LEVEL = 0.01;
const KEPT_BEFORE_SECONDS = 0.02;
const KEPT_AFTER_SECONDS = 0.1;

export function toSpeechFile({ samples, samplesPerSecond }: SpokenAudio): SpeechFile {
  const heard = withoutSilentEnds(samples, samplesPerSecond);
  return toWaveFile({ samples: heard, samplesPerSecond });
}

function withoutSilentEnds(samples: Float32Array, samplesPerSecond: number): Float32Array {
  const keptBefore = Math.round(KEPT_BEFORE_SECONDS * samplesPerSecond);
  const keptAfter = Math.round(KEPT_AFTER_SECONDS * samplesPerSecond);
  const first = samples.findIndex(isHeard);
  const last = samples.findLastIndex(isHeard);
  const start = Math.max(0, first - keptBefore);
  return samples.subarray(start, last + 1 + keptAfter);
}

function isHeard(sample: number): boolean {
  return Math.abs(sample) >= HEARD_LEVEL;
}

import type { SpeechFile, SpokenAudio } from './speech-preparation.domain';

const HEARD_LEVEL = 0.01;
const KEPT_BEFORE_SECONDS = 0.02;
const KEPT_AFTER_SECONDS = 0.1;
const HEADER_BYTES = 44;
const FORMAT_BYTES = 16;
const BYTES_PER_SAMPLE = 2;
const BITS_PER_SAMPLE = 16;
const PCM_FORMAT = 1;
const CHANNEL_COUNT = 1;
const LARGEST_SAMPLE = 32_767;
const MILLISECONDS_PER_SECOND = 1000;

export function toSpeechFile({ samples, samplesPerSecond }: SpokenAudio): SpeechFile {
  const heard = withoutSilentEnds(samples, samplesPerSecond);
  const bytes = new ArrayBuffer(HEADER_BYTES + heard.length * BYTES_PER_SAMPLE);
  const view = new DataView(bytes);
  writeHeader(view, heard.length, samplesPerSecond);
  heard.forEach((sample, index) => {
    const value = toWholeSample(sample);
    view.setInt16(HEADER_BYTES + index * BYTES_PER_SAMPLE, value, true);
  });
  const milliseconds = Math.ceil((heard.length / samplesPerSecond) * MILLISECONDS_PER_SECOND);
  return { bytes, milliseconds };
}

function withoutSilentEnds(samples: Float32Array, samplesPerSecond: number): Float32Array {
  const keptBefore = Math.round(KEPT_BEFORE_SECONDS * samplesPerSecond);
  const keptAfter = Math.round(KEPT_AFTER_SECONDS * samplesPerSecond);
  const first = samples.findIndex(isHeard);
  const last = samples.findLastIndex(isHeard);
  const start = Math.max(0, first - keptBefore);
  return samples.subarray(start, last + 1 + keptAfter);
}

function toWholeSample(sample: number): number {
  const level = clamp(sample);
  return Math.round(level * LARGEST_SAMPLE);
}

function clamp(sample: number): number {
  const atLeast = Math.max(-1, sample);
  return Math.min(1, atLeast);
}

function isHeard(sample: number): boolean {
  return Math.abs(sample) >= HEARD_LEVEL;
}

function writeHeader(view: DataView, sampleCount: number, samplesPerSecond: number): void {
  const dataBytes = sampleCount * BYTES_PER_SAMPLE;
  writeText(view, 0, 'RIFF');
  view.setUint32(4, HEADER_BYTES - 8 + dataBytes, true);
  writeText(view, 8, 'WAVEfmt ');
  view.setUint32(16, FORMAT_BYTES, true);
  view.setUint16(20, PCM_FORMAT, true);
  view.setUint16(22, CHANNEL_COUNT, true);
  view.setUint32(24, samplesPerSecond, true);
  view.setUint32(28, samplesPerSecond * BYTES_PER_SAMPLE, true);
  view.setUint16(32, BYTES_PER_SAMPLE, true);
  view.setUint16(34, BITS_PER_SAMPLE, true);
  writeText(view, 36, 'data');
  view.setUint32(40, dataBytes, true);
}

function writeText(view: DataView, offset: number, text: string): void {
  for (const [index, character] of [...text].entries()) {
    const code = character.charCodeAt(0);
    view.setUint8(offset + index, code);
  }
}

const SAMPLES_PER_SECOND = 8000;
const SOUND_SECONDS = 10;
const TONE_HERTZ = 200;
const LOUDEST_SAMPLE = 32_767;
const QUIET_SHARE = 0.001;
const BYTES_PER_SAMPLE = 2;
const HEADER_BYTES = 44;

export function toQuietSound(): Blob {
  const count = SAMPLES_PER_SECOND * SOUND_SECONDS;
  const samples = Int16Array.from({ length: count }, (_, index) => {
    const turns = (TONE_HERTZ * index) / SAMPLES_PER_SECOND;
    return Math.round(LOUDEST_SAMPLE * QUIET_SHARE * Math.sin(2 * Math.PI * turns));
  });
  const header = toWaveHeader(count * BYTES_PER_SAMPLE);
  return new Blob([header, samples], { type: 'audio/wav' });
}

function toWaveHeader(soundBytes: number): ArrayBuffer {
  const header = new DataView(new ArrayBuffer(HEADER_BYTES));
  writeText(header, 0, 'RIFF');
  header.setUint32(4, HEADER_BYTES - 8 + soundBytes, true);
  writeText(header, 8, 'WAVEfmt ');
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true);
  header.setUint16(22, 1, true);
  header.setUint32(24, SAMPLES_PER_SECOND, true);
  header.setUint32(28, SAMPLES_PER_SECOND * BYTES_PER_SAMPLE, true);
  header.setUint16(32, BYTES_PER_SAMPLE, true);
  header.setUint16(34, BYTES_PER_SAMPLE * 8, true);
  writeText(header, 36, 'data');
  header.setUint32(40, soundBytes, true);
  return header.buffer;
}

function writeText(header: DataView<ArrayBuffer>, start: number, text: string): void {
  new TextEncoder().encode(text).forEach((byte, index) => header.setUint8(start + index, byte));
}

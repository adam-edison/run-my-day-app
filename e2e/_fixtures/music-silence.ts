export const SAMPLES_PER_FRAME = 32_768;

const FRAME_START = [0xff, 0xf8, 0x79, 0x18];
const SILENT_CHANNELS = Buffer.alloc(6);

export function createSilence(sampleCount: number): Buffer {
  const frameCount = Math.ceil(sampleCount / SAMPLES_PER_FRAME);
  const frames = Array.from({ length: frameCount }, (_, index) => {
    const samplesLeft = sampleCount - index * SAMPLES_PER_FRAME;
    return createFrame(index, Math.min(samplesLeft, SAMPLES_PER_FRAME));
  });
  return Buffer.concat(frames);
}

function createFrame(index: number, frameSamples: number): Buffer {
  const lastSample = Buffer.alloc(2);
  lastSample.writeUInt16BE(frameSamples - 1);
  const number = Buffer.from(String.fromCodePoint(index));
  const header = Buffer.concat([Buffer.from(FRAME_START), number, lastSample]);
  const headerCheck = Buffer.from([readCheck(header, 8, 0x07)]);
  const frame = Buffer.concat([header, headerCheck, SILENT_CHANNELS]);
  const frameCheck = Buffer.alloc(2);
  frameCheck.writeUInt16BE(readCheck(frame, 16, 0x8005));
  return Buffer.concat([frame, frameCheck]);
}

function readCheck(content: Buffer, bitCount: 8 | 16, divisor: number): number {
  const highestBit = 1 << (bitCount - 1);
  const mask = (1 << bitCount) - 1;
  return content.reduce((check, byte) => {
    let rest = check ^ (byte << (bitCount - 8));
    for (let bit = 0; bit < 8; bit += 1) {
      rest = ((rest & highestBit) === 0 ? rest << 1 : (rest << 1) ^ divisor) & mask;
    }
    return rest;
  }, 0);
}

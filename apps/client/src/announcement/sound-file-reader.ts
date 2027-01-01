import { toOwnSoundFile } from '@run-my-day/core/announcement';
import type { SpeechFile } from '@run-my-day/core/speech-preparation';

const FIRST_PART_BYTES = [1_000_000, 5_000_000];
const HEARD_SECONDS = 6;
const SAMPLES_PER_SECOND = 44_100;

export async function readSoundFile(file: Blob): Promise<SpeechFile | null> {
  const decoded = (await decodeFirstPart(file)) ?? (await decode(file));

  if (decoded === null || decoded.length === 0) {
    return null;
  }

  const { numberOfChannels, sampleRate: samplesPerSecond } = decoded;
  const channels = Array.from({ length: numberOfChannels }, (_, channel) =>
    decoded.getChannelData(channel)
  );
  return toOwnSoundFile({ channels, samplesPerSecond });
}

async function decodeFirstPart(file: Blob): Promise<AudioBuffer | null> {
  for (const partBytes of FIRST_PART_BYTES.filter(size => size < file.size)) {
    const firstPart = file.slice(0, partBytes);
    const decoded = await decode(firstPart);

    if (decoded !== null && decoded.duration > HEARD_SECONDS) {
      return decoded;
    }
  }

  return null;
}

async function decode(part: Blob): Promise<AudioBuffer | null> {
  const context = new OfflineAudioContext(1, 1, SAMPLES_PER_SECOND);

  try {
    const bytes = await part.arrayBuffer();
    return await context.decodeAudioData(bytes);
  } catch {
    return null;
  }
}

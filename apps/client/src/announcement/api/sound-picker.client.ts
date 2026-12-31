import { toOwnSoundFile } from '@run-my-day/core/announcement';

import { pickFile } from '../../form/pick-file';
import type { PickedFile, SoundPickerInterface } from '../default-sound.domain';

const ACCEPTED_FILES = 'audio/*,.mp3,.m4a,.aac,.wav,.aif,.aiff,.flac,.ogg,.opus';
const FIRST_PART_BYTES = 5_000_000;
const HEARD_SECONDS = 6;
const SAMPLES_PER_SECOND = 44_100;

export class SoundPickerClient implements SoundPickerInterface {
  async pickSound(): Promise<PickedFile | null> {
    const file = await pickFile(ACCEPTED_FILES);
    return file === null ? null : readSound(file);
  }
}

async function readSound(file: File): Promise<PickedFile> {
  const decoded = (await decodeFirstPart(file)) ?? (await decode(file));

  if (decoded === null || decoded.length === 0) {
    return { type: 'notASound' };
  }

  const { numberOfChannels, sampleRate: samplesPerSecond } = decoded;
  const channels = Array.from({ length: numberOfChannels }, (_, channel) =>
    decoded.getChannelData(channel)
  );
  const sound = toOwnSoundFile({ channels, samplesPerSecond });
  return { type: 'sound', sound: { ...sound, name: file.name } };
}

async function decodeFirstPart(file: File): Promise<AudioBuffer | null> {
  if (file.size <= FIRST_PART_BYTES) {
    return null;
  }

  const firstPart = file.slice(0, FIRST_PART_BYTES);
  const decoded = await decode(firstPart);
  return decoded !== null && decoded.duration > HEARD_SECONDS ? decoded : null;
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

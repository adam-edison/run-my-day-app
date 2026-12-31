import type { PlayableSound } from '@run-my-day/core/announcement';

import type {
  SoundFiles,
  SoundLoudness,
  SoundReadiness,
  SoundSource,
  TriedSound,
  TryableSound,
} from '../announcement.domain';
import type { ChosenSound } from '../default-sound.domain';
import { firstDefaultSound } from '../default-sound.helpers';
import { toBufferKey } from './player-sound.helpers';
import { SoundBuffersClient } from './sound-buffers.client';

export class ReadySoundsClient {
  private readonly buffers: SoundBuffersClient;
  private defaultSound: ChosenSound = firstDefaultSound;

  constructor(files: SoundFiles, onLoaded: () => void) {
    this.buffers = new SoundBuffersClient(files, onLoaded);
  }

  get defaultSoundMilliseconds(): number {
    return this.defaultSound.milliseconds;
  }

  changeDefaultSound(sound: ChosenSound): 'changed' | 'unchanged' {
    const isSameSound = toBufferKey(sound) === toBufferKey(this.defaultSound);
    this.defaultSound = sound;
    return isSameSound ? 'unchanged' : 'changed';
  }

  keepOnly(context: AudioContext, sources: SoundSource[]): void {
    this.buffers.keepOnly(context, [this.defaultSound, ...sources]);
  }

  forgetFiles(): void {
    this.buffers.forgetFiles();
  }

  readTried({ sound }: TriedSound): SoundReadiness {
    const buffer = this.buffers.read(sound);
    const loudness = toTriedLoudness(sound);
    return buffer === null
      ? { type: 'waiting' }
      : { type: 'ready', ready: { buffer, loudness, isVibration: false } };
  }

  readPlanned(sound: PlayableSound, isLate: boolean): SoundReadiness {
    if (sound.type === 'default') {
      return this.readDefault();
    }

    const buffer = this.buffers.read(sound);

    if (buffer !== null) {
      const isVibration = sound.type === 'vibration';
      const loudness = sound.type === 'speech' ? 'voice' : 'full';
      return { type: 'ready', ready: { buffer, loudness, isVibration } };
    }

    if (!isLate && !this.buffers.isMissing(sound)) {
      return { type: 'waiting' };
    }

    return sound.type === 'speech' ? this.readDefault() : { type: 'skipped' };
  }

  private readDefault(): SoundReadiness {
    const buffer = this.buffers.read(this.defaultSound);
    return buffer === null
      ? { type: 'waiting' }
      : { type: 'ready', ready: { buffer, loudness: 'defaultSound', isVibration: false } };
  }
}

function toTriedLoudness({ type }: TryableSound): SoundLoudness {
  if (type === 'testSentence') {
    return 'voice';
  }

  return type === 'app' || type === 'own' ? 'defaultSound' : 'full';
}

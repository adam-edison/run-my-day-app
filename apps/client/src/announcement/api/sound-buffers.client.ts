import { VIBRATION_MILLISECONDS } from '@run-my-day/core/announcement';

import type { SoundFiles, SoundSource } from '../announcement.domain';
import { MILLISECONDS_PER_SECOND, toAppAddress, toBufferKey } from './player-sound.helpers';

export class SoundBuffersClient {
  private readonly files: SoundFiles;
  private readonly onLoaded: () => void;
  private readonly buffers = new Map<string, AudioBuffer | 'loading' | 'missing'>();

  constructor(files: SoundFiles, onLoaded: () => void) {
    this.files = files;
    this.onLoaded = onLoaded;
  }

  read(source: SoundSource): AudioBuffer | null {
    const key = toBufferKey(source);
    const buffer = this.buffers.get(key);
    return typeof buffer === 'object' ? buffer : null;
  }

  isMissing(source: SoundSource): boolean {
    const key = toBufferKey(source);
    return this.buffers.get(key) === 'missing';
  }

  keepOnly(context: AudioContext, sources: SoundSource[]): void {
    const usedKeys = sources.map(toBufferKey);
    const used = new Set(usedKeys);
    const unused = [...this.buffers.keys()].filter(key => !used.has(key));
    unused.forEach(key => this.buffers.delete(key));
    sources.forEach(source => void this.load(context, source));
  }

  forgetFiles(): void {
    const files = [...this.buffers.keys()].filter(key => key.startsWith('file:'));
    files.forEach(key => this.buffers.delete(key));
  }

  private async load(context: AudioContext, source: SoundSource): Promise<void> {
    const key = toBufferKey(source);

    if (this.buffers.has(key)) {
      return;
    }

    if (source.type === 'vibration') {
      const still = toStillBuffer(context);
      this.buffers.set(key, still);
      return;
    }

    this.buffers.set(key, 'loading');

    try {
      const bytes = await this.readBytes(source);
      const loaded = bytes === null ? 'missing' : await context.decodeAudioData(bytes);

      if (this.buffers.has(key)) {
        this.buffers.set(key, loaded);
        this.onLoaded();
      }
    } catch {
      this.buffers.delete(key);
    }
  }

  private async readBytes(
    source: Exclude<SoundSource, { type: 'vibration' }>
  ): Promise<ArrayBuffer | null> {
    if (source.type === 'speech') {
      return this.files.speechLibrary.read(source.text);
    }

    if (source.type === 'own') {
      return this.files.ownSounds.readOwnSound(source.id);
    }

    if (source.type === 'ownSound') {
      return this.files.soundFiles.readSoundFile(source.ownSoundId);
    }

    if (source.type === 'track') {
      return this.files.trackSounds.readTrackSound(source);
    }

    const address = toAppAddress(source);
    const response = await fetch(address);
    return response.arrayBuffer();
  }
}

function toStillBuffer(context: AudioContext): AudioBuffer {
  const seconds = VIBRATION_MILLISECONDS / MILLISECONDS_PER_SECOND;
  return context.createBuffer(1, seconds * context.sampleRate, context.sampleRate);
}

import type { SoundSource, SpeechLibraryInterface } from '../announcement.domain';
import { DEFAULT_SOUND_ADDRESS } from '../default-sound';
import { toBufferKey } from './player-sound.helpers';

export class SoundBuffersClient {
  private readonly speechLibrary: SpeechLibraryInterface;
  private readonly onLoaded: (context: AudioContext) => void;
  private readonly buffers = new Map<string, AudioBuffer | null>();

  constructor(speechLibrary: SpeechLibraryInterface, onLoaded: (context: AudioContext) => void) {
    this.speechLibrary = speechLibrary;
    this.onLoaded = onLoaded;
  }

  read(source: SoundSource): AudioBuffer | null {
    const key = toBufferKey(source);
    return this.buffers.get(key) ?? null;
  }

  keepOnly(context: AudioContext, sources: SoundSource[]): void {
    const usedKeys = sources.map(toBufferKey);
    const used = new Set(usedKeys);
    const unused = [...this.buffers.keys()].filter(key => !used.has(key));
    unused.forEach(key => this.buffers.delete(key));
    sources.forEach(source => void this.load(context, source));
  }

  private async load(context: AudioContext, source: SoundSource): Promise<void> {
    const key = toBufferKey(source);

    if (this.buffers.has(key)) {
      return;
    }

    this.buffers.set(key, null);

    try {
      const bytes = await this.readBytes(source);
      const buffer = await context.decodeAudioData(bytes);

      if (this.buffers.has(key)) {
        this.buffers.set(key, buffer);
        this.onLoaded(context);
      }
    } catch {
      this.buffers.delete(key);
    }
  }

  private async readBytes({ sound, text }: SoundSource): Promise<ArrayBuffer> {
    const speech = sound === 'speech' ? await this.speechLibrary.read(text) : null;

    if (speech !== null) {
      return speech;
    }

    const response = await fetch(DEFAULT_SOUND_ADDRESS);
    return response.arrayBuffer();
  }
}

import type {
  SpeechFile,
  SpeechStoreInterface,
  SpokenAudio,
  VoiceDownload,
  VoiceInterface,
} from '../../../src/speech-preparation/speech-preparation.domain';

const SAMPLES_PER_SECOND = 1000;

export class FakeVoice implements VoiceInterface {
  readonly spokenTexts: string[] = [];
  readonly refusedTexts = new Set<string>();
  isOnThisDevice = false;
  isOpen = false;
  isStartRefused = false;
  openings: PromiseWithResolvers<void>[] = [];
  heldSpeech: Promise<void> = Promise.resolve();
  report: (download: VoiceDownload) => void = () => undefined;

  async isOnDevice(): Promise<boolean> {
    return this.isOnThisDevice;
  }

  async open(onProgress: (download: VoiceDownload) => void): Promise<void> {
    this.report = onProgress;

    if (!this.isOnThisDevice) {
      const opening = Promise.withResolvers<void>();
      this.openings.push(opening);
      await opening.promise;
    }

    if (this.isStartRefused) {
      throw new Error('Not enough memory');
    }

    this.isOpen = true;
  }

  async speak(text: string): Promise<SpokenAudio> {
    this.spokenTexts.push(text);
    await this.heldSpeech;

    if (this.refusedTexts.has(text)) {
      throw new Error('This text cannot be spoken');
    }

    const samples = new Float32Array(text.length * 100).fill(0.5);
    return { samples, samplesPerSecond: SAMPLES_PER_SECOND };
  }

  close(): void {
    this.isOpen = false;
  }
}

export class MemorySpeechStore implements SpeechStoreInterface {
  readonly lengths: Map<string, number>;

  constructor(lengths: Record<string, number> = {}) {
    this.lengths = new Map(Object.entries(lengths));
  }

  async readLengths(): Promise<Map<string, number>> {
    return new Map(this.lengths);
  }

  async save(text: string, file: SpeechFile): Promise<void> {
    this.lengths.set(text, file.milliseconds);
  }

  async remove(texts: string[]): Promise<void> {
    texts.forEach(text => this.lengths.delete(text));
  }
}

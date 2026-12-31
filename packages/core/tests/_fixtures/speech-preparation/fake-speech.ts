import type {
  SavedSpeech,
  SpeechFile,
  SpeechStoreInterface,
  SpokenAudio,
  VoiceDownload,
  VoiceInterface,
} from '../../../src/speech-preparation/speech-preparation.domain';

const SAMPLES_PER_SECOND = 1000;
const HEADER_BYTES = 44;
const LOWEST_LIMIT_BYTES = 400_000_000;
const BYTES_PER_MILLISECOND = 2;

export class FakeVoice implements VoiceInterface {
  readonly spokenTexts: string[] = [];
  readonly refusedTexts = new Set<string>();
  fullBytes = 350_000_000;
  isOnThisDevice = false;
  isOpen = false;
  isStartRefused = false;
  openings: PromiseWithResolvers<void>[] = [];
  heldSpeech: Promise<void> = Promise.resolve();
  report: (download: VoiceDownload) => void = () => undefined;

  async isOnDevice(): Promise<boolean> {
    return this.isOnThisDevice;
  }

  async readSavedBytes(): Promise<number> {
    return this.isOnThisDevice || this.isOpen ? this.fullBytes : 0;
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
  mostBytes = 0;

  constructor(lengths: Record<string, number> = {}) {
    this.lengths = new Map(Object.entries(lengths));
  }

  get byteCount(): number {
    return [...this.lengths.values()].reduce((sum, length) => sum + toFileBytes(length), 0);
  }

  async readSavedSpeech(): Promise<Map<string, SavedSpeech>> {
    const saved = [...this.lengths].map(
      ([text, milliseconds]) =>
        [text, { milliseconds, byteCount: toFileBytes(milliseconds) }] as const
    );
    return new Map(saved);
  }

  async save(text: string, file: SpeechFile): Promise<void> {
    this.lengths.set(text, file.milliseconds);
    this.mostBytes = Math.max(this.mostBytes, this.byteCount);
  }

  async remove(texts: string[]): Promise<void> {
    texts.forEach(text => this.lengths.delete(text));
  }
}

export function toVoiceThatLeaves(speechBytes: number): FakeVoice {
  const voice = new FakeVoice();
  voice.isOnThisDevice = true;
  voice.fullBytes = LOWEST_LIMIT_BYTES - speechBytes;
  return voice;
}

function toFileBytes(milliseconds: number): number {
  return HEADER_BYTES + milliseconds * BYTES_PER_MILLISECOND;
}

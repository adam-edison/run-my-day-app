import type {
  SpokenAudio,
  VoiceDownload,
  VoiceInterface,
} from '@run-my-day/core/speech-preparation';

export class VoiceFake implements VoiceInterface {
  readonly spokenTexts: string[] = [];
  fullBytes = 350_000_000;
  isStartRefused = false;
  speechWait: Promise<void> = Promise.resolve();
  private readonly downloads: Promise<void>[];
  private readonly download: VoiceDownload | null;

  constructor(downloads: Promise<void>[] = [], download: VoiceDownload | null = null) {
    this.downloads = downloads;
    this.download = download;
  }

  async isOnDevice(): Promise<boolean> {
    return this.downloads.length === 0;
  }

  async readSavedBytes(): Promise<number> {
    return this.downloads.length === 0 ? this.fullBytes : 0;
  }

  async open(onProgress: (download: VoiceDownload) => void): Promise<void> {
    if (this.download !== null) {
      onProgress(this.download);
    }

    await this.downloads.shift();

    if (this.isStartRefused) {
      throw new Error('Not enough memory');
    }
  }

  async speak(text: string): Promise<SpokenAudio> {
    this.spokenTexts.push(text);
    await this.speechWait;
    return { samples: new Float32Array(1000).fill(0.5), samplesPerSecond: 1000 };
  }

  close(): void {
    return undefined;
  }
}

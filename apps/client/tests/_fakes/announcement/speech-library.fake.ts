import type { SavedSpeech, SpeechFile } from '@run-my-day/core/speech-preparation';

import type { SpeechLibraryInterface } from '../../../src/announcement/announcement.domain';

export class SpeechLibraryFake implements SpeechLibraryInterface {
  private readonly files = new Map<string, SpeechFile>();

  async readSavedSpeech(): Promise<Map<string, SavedSpeech>> {
    const saved = [...this.files].map(
      ([text, { milliseconds, bytes }]) =>
        [text, { milliseconds, byteCount: bytes.byteLength }] as const
    );
    return new Map(saved);
  }

  async read(text: string): Promise<ArrayBuffer | null> {
    return this.files.get(text)?.bytes ?? null;
  }

  async save(text: string, file: SpeechFile): Promise<void> {
    this.files.set(text, file);
  }

  async remove(texts: string[]): Promise<void> {
    texts.forEach(text => this.files.delete(text));
  }
}

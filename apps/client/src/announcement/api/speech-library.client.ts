import type { SavedSpeech } from '@run-my-day/core/speech-preparation';

import type { SpeechLibraryInterface } from '../announcement.domain';

export class SpeechLibraryClient implements SpeechLibraryInterface {
  async readSavedSpeech(): Promise<Map<string, SavedSpeech>> {
    return new Map();
  }

  async read(): Promise<ArrayBuffer | null> {
    return null;
  }

  async save(): Promise<void> {
    return undefined;
  }

  async remove(): Promise<void> {
    return undefined;
  }
}

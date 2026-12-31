import type { SpeechLibraryInterface } from '../announcement.domain';

export class SpeechLibraryClient implements SpeechLibraryInterface {
  async readLengths(): Promise<Map<string, number>> {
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

import type { SpeechTextApiInterface } from '../../../src/announcement/announcement.domain';

export class SpeechTextApiFake implements SpeechTextApiInterface {
  private readonly texts: string[];

  constructor(texts: string[] = []) {
    this.texts = texts;
  }

  async listRunnableTexts(): Promise<string[]> {
    return this.texts;
  }
}

import type { SpokenAudio, VoiceInterface } from '@run-my-day/core/speech-preparation';

export class VoiceClient implements VoiceInterface {
  async isOnDevice(): Promise<boolean> {
    return true;
  }

  async open(): Promise<void> {
    return undefined;
  }

  async speak(): Promise<SpokenAudio> {
    throw new Error('This platform has no voice yet');
  }

  close(): void {
    return undefined;
  }
}

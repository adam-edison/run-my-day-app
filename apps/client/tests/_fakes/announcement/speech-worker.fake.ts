import type { VoiceAnswer, VoiceRequest } from '../../../src/announcement/announcement.domain';

export class SpeechWorkerFake {
  static opened: SpeechWorkerFake[] = [];
  readonly requests: VoiceRequest[] = [];
  isTerminated = false;
  onmessage: ((event: { data: VoiceAnswer }) => void) | null = null;
  onerror: (() => void) | null = null;

  constructor() {
    SpeechWorkerFake.opened.push(this);
  }

  postMessage(request: VoiceRequest): void {
    this.requests.push(request);
  }

  answer(answer: VoiceAnswer): void {
    this.onmessage?.({ data: answer });
  }

  terminate(): void {
    this.isTerminated = true;
  }
}

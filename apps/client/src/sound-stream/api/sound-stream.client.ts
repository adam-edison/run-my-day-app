import type { SoundStreamInterface } from '../sound-stream.domain';

export class SoundStreamClient implements SoundStreamInterface {
  private context: AudioContext | null = null;

  get isOpen(): boolean {
    return this.context !== null;
  }

  open(): AudioContext {
    this.context ??= new AudioContext();
    return this.context;
  }
}

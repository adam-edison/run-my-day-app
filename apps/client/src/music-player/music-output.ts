import type { SoundStreamInterface } from '../sound-stream/sound-stream.domain';
import { FadingVolume } from './fading-volume';

const LONGEST_HOLD_MILLISECONDS = 1000;

export class MusicOutput {
  readonly element: HTMLAudioElement;
  readonly volume: FadingVolume;
  freed: Promise<void> = Promise.resolve();
  private readonly soundStream: SoundStreamInterface;
  private isConnected = false;
  private endHold: (() => void) | null = null;

  constructor(element: HTMLAudioElement, soundStream: SoundStreamInterface) {
    this.element = element;
    this.volume = new FadingVolume(element);
    this.soundStream = soundStream;
  }

  connect(): void {
    if (!this.isConnected) {
      const context = this.soundStream.open();
      context.createMediaElementSource(this.element).connect(context.destination);
      this.isConnected = true;
    }
  }

  hold(): Promise<void> {
    return new Promise(resolve => {
      const timer = setTimeout(resolve, LONGEST_HOLD_MILLISECONDS);
      this.endHold = () => {
        clearTimeout(timer);
        resolve();
      };
    });
  }

  letGo(): void {
    this.endHold?.();
    this.endHold = null;
  }
}

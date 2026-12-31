import { LARGEST_VOLUME } from '@run-my-day/core/announcement';

import type { ClockClientInterface } from '../../clock/clock.domain';
import type {
  AudioMoment,
  PlacedSound,
  ReadySound,
  SoundOutputInput,
} from '../announcement.domain';
import { MILLISECONDS_PER_SECOND } from './player-sound.helpers';

const BUZZ_MILLISECONDS = 400;

export class SoundOutputClient {
  private readonly clock: ClockClientInterface;
  private readonly onRunning: () => void;
  private readonly onEnded: () => void;
  private context: AudioContext | null = null;
  private defaultSounds: GainNode | null = null;
  private loudness = 1;

  constructor({ clock, onRunning, onEnded }: SoundOutputInput) {
    this.clock = clock;
    this.onRunning = onRunning;
    this.onEnded = onEnded;
  }

  open(): AudioContext {
    this.context ??= this.createContext();
    return this.context;
  }

  isRunning(): boolean {
    return this.context?.state === 'running';
  }

  readMoment(): AudioMoment {
    const now = this.clock.now().getTime();
    const currentTime = this.context?.currentTime ?? 0;
    return { now, currentTime, clockOffset: now - currentTime * MILLISECONDS_PER_SECOND };
  }

  changeVolume(volume: number): void {
    this.loudness = volume / LARGEST_VOLUME;

    if (this.defaultSounds !== null) {
      this.defaultSounds.gain.value = this.loudness;
    }
  }

  place(
    placed: PlacedSound,
    { buffer, isAtVolume, isVibration }: ReadySound,
    startsAt: number
  ): void {
    const context = this.open();
    const output = isAtVolume ? this.defaultSounds : null;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(output ?? context.destination);
    source.addEventListener('ended', this.onEnded);
    source.start(startsAt);
    placed.source = isVibration ? withBuzz(source, startsAt - context.currentTime) : source;
    placed.startsAt = startsAt;
    placed.endsAt = startsAt + buffer.duration;
  }

  wake(): void {
    if (this.context !== null && !this.isRunning()) {
      void this.context.resume().catch(() => undefined);
    }
  }

  rest(): void {
    void this.context?.suspend();
  }

  private createContext(): AudioContext {
    const context = new AudioContext();
    this.defaultSounds = context.createGain();
    this.defaultSounds.gain.value = this.loudness;
    this.defaultSounds.connect(context.destination);
    context.addEventListener('statechange', () => {
      if (context.state === 'running') {
        this.onRunning();
      }
    });
    return context;
  }
}

function withBuzz(source: AudioBufferSourceNode, waitSeconds: number): PlacedSound['source'] {
  const waitMilliseconds = waitSeconds * MILLISECONDS_PER_SECOND;
  const timer = setTimeout(() => navigator.vibrate(BUZZ_MILLISECONDS), waitMilliseconds);
  return {
    stop: () => {
      clearTimeout(timer);
      source.stop();
    },
  };
}

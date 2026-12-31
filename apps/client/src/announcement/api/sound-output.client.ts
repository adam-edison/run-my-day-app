import { type AnnouncementVolumes, LARGEST_VOLUME } from '@run-my-day/core/announcement';

import type { ClockClientInterface } from '../../clock/clock.domain';
import type {
  AudioMoment,
  PlacedSound,
  ReadySound,
  SoundOutputInput,
} from '../announcement.domain';
import { MILLISECONDS_PER_SECOND } from './player-sound.helpers';

export class SoundOutputClient {
  private readonly clock: ClockClientInterface;
  private readonly onRunning: () => void;
  private readonly onEnded: () => void;
  private context: AudioContext | null = null;
  private outputs: Record<keyof AnnouncementVolumes, GainNode> | null = null;
  private volumes: AnnouncementVolumes = { voice: LARGEST_VOLUME, defaultSound: LARGEST_VOLUME };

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

  changeVolumes(volumes: AnnouncementVolumes): void {
    this.volumes = volumes;

    if (this.outputs !== null) {
      this.outputs.voice.gain.value = toGain(volumes.voice);
      this.outputs.defaultSound.gain.value = toGain(volumes.defaultSound);
    }
  }

  place(placed: PlacedSound, { buffer, isSpeech }: ReadySound, startsAt: number): void {
    const context = this.open();
    const output = isSpeech ? this.outputs?.voice : this.outputs?.defaultSound;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(output ?? context.destination);
    source.addEventListener('ended', this.onEnded);
    source.start(startsAt);
    placed.source = source;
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
    this.outputs = {
      voice: createOutput(context, this.volumes.voice),
      defaultSound: createOutput(context, this.volumes.defaultSound),
    };
    context.addEventListener('statechange', () => {
      if (context.state === 'running') {
        this.onRunning();
      }
    });
    return context;
  }
}

function createOutput(context: AudioContext, volume: number): GainNode {
  const output = context.createGain();
  output.gain.value = toGain(volume);
  output.connect(context.destination);
  return output;
}

function toGain(volume: number): number {
  return volume / LARGEST_VOLUME;
}

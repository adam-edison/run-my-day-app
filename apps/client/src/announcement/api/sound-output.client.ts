import {
  type AnnouncementVolumes,
  LARGEST_VOLUME,
  VIBRATION_MILLISECONDS,
} from '@run-my-day/core/announcement';

import type { ClockClientInterface } from '../../clock/clock.domain';
import type { SoundStreamInterface } from '../../sound-stream/sound-stream.domain';
import type {
  AudioMoment,
  OpenedOutput,
  PlacedSound,
  ReadySound,
  SoundOutputInput,
} from '../announcement.domain';
import { MILLISECONDS_PER_SECOND } from './player-sound.helpers';

const FADE_SECONDS = 0.01;

export class SoundOutputClient {
  private readonly clock: ClockClientInterface;
  private readonly soundStream: SoundStreamInterface;
  private readonly onRunning: () => void;
  private readonly onEnded: () => void;
  private opened: OpenedOutput | null = null;
  private volumes: AnnouncementVolumes = { voice: LARGEST_VOLUME, defaultSound: LARGEST_VOLUME };

  constructor({ clock, soundStream, onRunning, onEnded }: SoundOutputInput) {
    this.clock = clock;
    this.soundStream = soundStream;
    this.onRunning = onRunning;
    this.onEnded = onEnded;
  }

  open(): OpenedOutput {
    this.opened ??= this.createOutput();
    return this.opened;
  }

  isRunning(): boolean {
    return this.opened?.context.state === 'running';
  }

  readMoment(): AudioMoment {
    const now = this.clock.now().getTime();
    const currentTime = this.opened?.context.currentTime ?? 0;
    return { now, currentTime, clockOffset: now - currentTime * MILLISECONDS_PER_SECOND };
  }

  changeVolumes(volumes: AnnouncementVolumes): void {
    this.volumes = volumes;

    if (this.opened !== null) {
      fadeTo(this.opened.voice, volumes.voice);
      fadeTo(this.opened.defaultSound, volumes.defaultSound);
    }
  }

  place(
    placed: PlacedSound,
    { buffer, loudness, isVibration }: ReadySound,
    startsAt: number
  ): void {
    const { context, voice, defaultSound } = this.open();
    const outputs = { voice, defaultSound, full: context.destination };
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(outputs[loudness]);
    source.addEventListener('ended', this.onEnded);
    source.start(startsAt);
    placed.source = isVibration ? withBuzz(source, startsAt - context.currentTime) : source;
    placed.startsAt = startsAt;
    placed.endsAt = startsAt + buffer.duration;
  }

  wake(): void {
    if (this.soundStream.isOpen && !this.isRunning()) {
      const { context } = this.open();
      void context.resume().catch(() => undefined);
    }
  }

  rest(): void {
    void this.opened?.context.suspend();
  }

  private createOutput(): OpenedOutput {
    const context = this.soundStream.open();
    context.addEventListener('statechange', () => {
      if (context.state === 'running') {
        this.onRunning();
      }
    });
    return {
      context,
      voice: createGain(context, this.volumes.voice),
      defaultSound: createGain(context, this.volumes.defaultSound),
    };
  }
}

function withBuzz(source: AudioBufferSourceNode, waitSeconds: number): PlacedSound['source'] {
  const waitMilliseconds = waitSeconds * MILLISECONDS_PER_SECOND;
  const timer = setTimeout(() => navigator.vibrate(VIBRATION_MILLISECONDS), waitMilliseconds);
  return {
    stop: () => {
      clearTimeout(timer);
      source.stop();
    },
  };
}

function createGain(context: AudioContext, volume: number): GainNode {
  const output = context.createGain();
  output.gain.value = toGain(volume);
  output.connect(context.destination);
  return output;
}

function fadeTo({ gain, context }: GainNode, volume: number): void {
  const target = toGain(volume);
  gain.setTargetAtTime(target, context.currentTime, FADE_SECONDS);
}

function toGain(volume: number): number {
  return volume / LARGEST_VOLUME;
}

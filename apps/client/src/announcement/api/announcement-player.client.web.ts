import { ANNOUNCEMENT_GAP_MILLISECONDS, type PlannedSound } from '@run-my-day/core/announcement';

import type { ClockClientInterface } from '../../clock/clock.domain';
import type {
  AnnouncementPlayerInterface,
  PlayerClients,
  PlayerPlan,
  QueuedSound,
  SoundSource,
} from '../announcement.domain';
import { DEFAULT_SOUND_MILLISECONDS } from '../default-sound';
import {
  DEFAULT_SOUND,
  isSameSound,
  listWaiting,
  MILLISECONDS_PER_SECOND,
  toQueuedSound,
} from './player-sound.helpers';
import { SoundBuffersClient } from './sound-buffers.client';

const LATEST_SPEECH_MILLISECONDS = 1000;
const LATEST_SOUND_MILLISECONDS = 5000;
const PLAN_AHEAD_MILLISECONDS = 90_000;
const CHECK_MILLISECONDS = 1000;
const LARGEST_DRIFT_MILLISECONDS = 50;
const GAP_SECONDS = ANNOUNCEMENT_GAP_MILLISECONDS / MILLISECONDS_PER_SECOND;
const gestures = ['click', 'touchend', 'keydown'] as const;

export class AnnouncementPlayerClient implements AnnouncementPlayerInterface {
  readonly defaultSoundMilliseconds = DEFAULT_SOUND_MILLISECONDS;
  private readonly clock: ClockClientInterface;
  private readonly buffers: SoundBuffersClient;
  private readonly queue = new Map<string, QueuedSound>();
  private context: AudioContext | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextSpeech: SoundSource[] = [];
  private isRunGoing = false;

  constructor({ speechLibrary, clock }: PlayerClients) {
    this.clock = clock;
    this.buffers = new SoundBuffersClient(speechLibrary, context => this.lineUp(context));
    gestures.forEach(gesture =>
      document.addEventListener(gesture, () => this.wake(), { capture: true })
    );
    document.addEventListener('visibilitychange', () => {
      this.wake();
      this.rest();
    });
  }

  follow({ sounds, nextTexts, isRunGoing }: PlayerPlan): void {
    this.context ??= this.createContext();
    this.nextSpeech = nextTexts.map(text => ({ sound: 'speech', text }));
    this.isRunGoing = isRunGoing;
    this.changeQueue(sounds);
    this.lineUp(this.context);

    if (this.isSoundAhead()) {
      this.timer ??= setInterval(() => this.keepOnTime(), CHECK_MILLISECONDS);
      this.wake();
    } else {
      this.rest();
    }
  }

  private changeQueue(sounds: PlannedSound[]): void {
    const entries = sounds.map(sound => [sound.key, sound] as const);
    const planned = new Map(entries);
    const changed = [...this.queue].filter(([key, { planned: before }]) => {
      const after = planned.get(key);
      return after === undefined || !isSameSound(before, after);
    });

    for (const [key, { source }] of changed) {
      source?.stop();
      this.queue.delete(key);
    }

    const earliest = this.clock.now().getTime() - LATEST_SPEECH_MILLISECONDS;
    const added = sounds.filter(
      ({ key, startsAt }) => !this.queue.has(key) && startsAt >= earliest
    );
    added.map(toQueuedSound).forEach(queued => this.queue.set(queued.planned.key, queued));

    if (changed.length > 0 || added.length > 0) {
      this.takeBack(({ startsAt }, currentTime) => startsAt > currentTime);
    }
  }

  private takeBack(isTaken: (queued: QueuedSound, currentTime: number) => boolean): void {
    const currentTime = this.context?.currentTime ?? 0;

    for (const queued of this.queue.values()) {
      if (queued.source !== null && isTaken(queued, currentTime)) {
        queued.source.stop();
        queued.source = null;
      }
    }
  }

  private loadNextSounds(context: AudioContext): void {
    const latest = this.clock.now().getTime() + PLAN_AHEAD_MILLISECONDS;
    const soon = listWaiting(this.queue).filter(({ planned }) => planned.startsAt <= latest);
    const planned = soon.map(({ planned }) => planned);
    this.buffers.keepOnly(context, [DEFAULT_SOUND, ...planned, ...this.nextSpeech]);
  }

  private lineUp(context: AudioContext): void {
    this.dropLateSounds();
    this.loadNextSounds(context);
    const latest = this.clock.now().getTime() + PLAN_AHEAD_MILLISECONDS;

    for (const queued of listWaiting(this.queue)) {
      const buffer = this.readBuffer(queued.planned);

      if (context.state !== 'running' || buffer === null || queued.planned.startsAt > latest) {
        return;
      }

      this.place(context, queued, buffer);
    }
  }

  private dropLateSounds(): void {
    const earliest = this.clock.now().getTime() - LATEST_SOUND_MILLISECONDS;
    const late = listWaiting(this.queue).filter(({ planned }) => planned.startsAt < earliest);
    late.forEach(({ planned }) => this.queue.delete(planned.key));
  }

  private readBuffer(planned: PlannedSound): AudioBuffer | null {
    const isLate = this.clock.now().getTime() - planned.startsAt > LATEST_SPEECH_MILLISECONDS;
    return this.buffers.read(planned) ?? (isLate ? this.buffers.read(DEFAULT_SOUND) : null);
  }

  private place(context: AudioContext, queued: QueuedSound, buffer: AudioBuffer): void {
    queued.clockOffset = this.readClockOffset(context);
    const dueAt = (queued.planned.startsAt - queued.clockOffset) / MILLISECONDS_PER_SECOND;
    const freeAt = this.toFreeAt();
    queued.startsAt = Math.max(context.currentTime, dueAt, freeAt);
    queued.endsAt = queued.startsAt + buffer.duration;
    queued.source = this.play(context, buffer, queued.startsAt);
  }

  private toFreeAt(): number {
    const placed = [...this.queue.values()].filter(({ source }) => source !== null);
    const freeTimes = placed.map(({ endsAt }) => endsAt + GAP_SECONDS);
    return Math.max(0, ...freeTimes);
  }

  private play(context: AudioContext, buffer: AudioBuffer, startsAt: number) {
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.addEventListener('ended', () => this.rest());
    source.start(startsAt);
    return source;
  }

  private keepOnTime(): void {
    const { context } = this;

    if (context?.state === 'running') {
      const clockOffset = this.readClockOffset(context);
      this.takeBack(({ startsAt, clockOffset: before }, currentTime) => {
        const isDrifted = Math.abs(clockOffset - before) > LARGEST_DRIFT_MILLISECONDS;
        return startsAt > currentTime && isDrifted;
      });
      this.lineUp(context);
    }

    this.rest();
  }

  private readClockOffset({ currentTime }: AudioContext): number {
    return this.clock.now().getTime() - currentTime * MILLISECONDS_PER_SECOND;
  }

  private createContext(): AudioContext {
    const context = new AudioContext();
    context.addEventListener('statechange', () => {
      if (context.state === 'running') {
        this.rest();
        this.takeBack(({ endsAt }, currentTime) => endsAt > currentTime);
        this.lineUp(context);
      }
    });
    return context;
  }

  private isSoundAhead(): boolean {
    const now = this.clock.now().getTime();
    const currentTime = this.context?.currentTime ?? 0;
    const isAhead = [...this.queue.values()].some(({ planned, source, endsAt }) =>
      source === null ? planned.startsAt + LATEST_SOUND_MILLISECONDS > now : endsAt > currentTime
    );
    return this.isRunGoing || isAhead;
  }

  private isNeeded(): boolean {
    return document.visibilityState === 'visible' || this.isSoundAhead();
  }

  private wake(): void {
    const { context } = this;

    if (context !== null && context.state !== 'running' && this.isNeeded()) {
      void context.resume().catch(() => undefined);
    }
  }

  private rest(): void {
    if (!this.isSoundAhead()) {
      clearInterval(this.timer ?? undefined);
      this.timer = null;
    }

    if (!this.isNeeded()) {
      void this.context?.suspend();
    }
  }
}

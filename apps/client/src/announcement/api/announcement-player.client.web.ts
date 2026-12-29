import type { PlannedSound } from '@run-my-day/core/announcement';

import type { ClockClientInterface } from '../../clock/clock.domain';
import type {
  AnnouncementPlayerInterface,
  PlayerClients,
  PlayerPlan,
  ScheduledSound,
  SpeechLibraryInterface,
} from '../announcement.domain';
import { DEFAULT_SOUND_ADDRESS, DEFAULT_SOUND_MILLISECONDS } from '../default-sound';

const MILLISECONDS_PER_SECOND = 1000;
const LATEST_START_MILLISECONDS = 1000;
const SAME_START_MILLISECONDS = 20;
const gestures = ['click', 'touchend', 'keydown'] as const;

export class AnnouncementPlayerClient implements AnnouncementPlayerInterface {
  readonly defaultSoundMilliseconds = DEFAULT_SOUND_MILLISECONDS;
  private readonly speechLibrary: SpeechLibraryInterface;
  private readonly clock: ClockClientInterface;
  private readonly scheduled = new Map<string, ScheduledSound>();
  private readonly buffers = new Map<string, Promise<AudioBuffer>>();
  private context: AudioContext | null = null;
  private hasRun = false;
  private starting: Promise<void> = Promise.resolve();
  private plan: PlayerPlan = { sounds: [], isRunGoing: false };

  constructor({ speechLibrary, clock }: PlayerClients) {
    this.speechLibrary = speechLibrary;
    this.clock = clock;
    gestures.forEach(gesture =>
      document.addEventListener(gesture, () => this.wake(), { capture: true })
    );
  }

  follow(plan: PlayerPlan): void {
    this.context ??= this.createContext();
    this.plan = plan;
    this.dropChangedSounds();
    this.dropUnusedBuffers();

    if (this.isNeeded()) {
      this.wake();
      this.scheduleMissing();
    } else {
      this.rest();
    }
  }

  private isNeeded(): boolean {
    const soon = this.clock.now().getTime() + SAME_START_MILLISECONDS;
    const sounds = [...this.plan.sounds, ...this.scheduled.values()];
    return this.plan.isRunGoing || sounds.some(({ endsAt }) => endsAt > soon);
  }

  private wake(): void {
    const { context } = this;

    if (context !== null && context.state !== 'running' && (!this.hasRun || this.isNeeded())) {
      void context.resume().catch(() => undefined);
    }
  }

  private createContext(): AudioContext {
    const context = new AudioContext();
    context.addEventListener('statechange', () => {
      if (context.state === 'running') {
        this.hasRun = true;
        this.rest();
        this.scheduleAgain();
      }
    });
    return context;
  }

  private rest(): void {
    if (!this.isNeeded()) {
      void this.context?.suspend();
    }
  }

  private dropChangedSounds(): void {
    const entries = this.plan.sounds.map(sound => [sound.key, sound] as const);
    const planned = new Map(entries);

    for (const [key, { planned: before, source }] of this.scheduled) {
      const after = planned.get(key);

      if (after === undefined || !isSameSound(before, after)) {
        source?.stop();
        this.scheduled.delete(key);
      }
    }
  }

  private dropUnusedBuffers(): void {
    const usedKeys = this.plan.sounds.map(toBufferKey);
    const used = new Set(usedKeys);
    const unused = [...this.buffers.keys()].filter(key => !used.has(key));
    unused.forEach(key => this.buffers.delete(key));
  }

  private scheduleAgain(): void {
    this.scheduled.forEach(({ source }) => source?.stop());
    this.scheduled.clear();
    this.scheduleMissing();
  }

  private scheduleMissing(): void {
    const { context } = this;
    const earliest = this.clock.now().getTime() - LATEST_START_MILLISECONDS;
    const missing = this.plan.sounds.filter(
      ({ key, startsAt }) => !this.scheduled.has(key) && startsAt >= earliest
    );

    for (const planned of missing) {
      const buffer = context === null ? null : this.readBuffer(context, planned);

      if (context?.state === 'running' && buffer !== null) {
        const scheduled: ScheduledSound = { planned, source: null, endsAt: 0 };
        this.scheduled.set(planned.key, scheduled);
        this.starting = this.starting
          .then(() => buffer)
          .then(audio => this.start(context, scheduled, audio))
          .catch(() => undefined);
      }
    }
  }

  private start(context: AudioContext, scheduled: ScheduledSound, audio: AudioBuffer): void {
    const { key, startsAt } = scheduled.planned;
    const now = this.clock.now().getTime();

    if (this.scheduled.get(key) !== scheduled || startsAt < now - LATEST_START_MILLISECONDS) {
      return;
    }

    const earlier = [...this.scheduled.values()].filter(other => other.planned.startsAt < startsAt);
    const heardAt = Math.max(now, startsAt, ...earlier.map(({ endsAt }) => endsAt));
    const source = context.createBufferSource();
    source.buffer = audio;
    source.connect(context.destination);
    source.addEventListener('ended', () => this.rest());
    source.start(context.currentTime + (heardAt - now) / MILLISECONDS_PER_SECOND);
    scheduled.source = source;
    scheduled.endsAt = heardAt + audio.duration * MILLISECONDS_PER_SECOND;
  }

  private readBuffer(context: AudioContext, planned: PlannedSound): Promise<AudioBuffer> {
    const key = toBufferKey(planned);
    const known = this.buffers.get(key);

    if (known !== undefined) {
      return known;
    }

    const buffer = this.readSound(planned).then(bytes => context.decodeAudioData(bytes));
    buffer.catch(() => this.buffers.delete(key));
    this.buffers.set(key, buffer);
    return buffer;
  }

  private async readSound({ sound, text }: PlannedSound): Promise<ArrayBuffer> {
    const speech = sound === 'speech' ? await this.speechLibrary.read(text) : null;

    if (speech !== null) {
      return speech;
    }

    const response = await fetch(DEFAULT_SOUND_ADDRESS);
    return response.arrayBuffer();
  }
}

function toBufferKey({ sound, text }: PlannedSound): string {
  return sound === 'speech' ? `speech:${text}` : 'default';
}

function isSameSound(before: PlannedSound, after: PlannedSound): boolean {
  const [keyBefore, keyAfter] = [before, after].map(toBufferKey);
  const movedMilliseconds = Math.abs(before.startsAt - after.startsAt);
  return keyBefore === keyAfter && movedMilliseconds < SAME_START_MILLISECONDS;
}

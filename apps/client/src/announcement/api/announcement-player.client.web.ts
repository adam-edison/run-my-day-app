import type {
  AnnouncementPlayerInterface,
  PlacedSound,
  PlayerClients,
  PlayerPlan,
  SoundSource,
  TriedSound,
} from '../announcement.domain';
import type { ChosenSound } from '../default-sound.domain';
import {
  LATEST_SOUND_MILLISECONDS,
  MILLISECONDS_PER_SECOND,
  GAP_SECONDS,
  toFreeAt,
  toSources,
} from './player-sound.helpers';
import { ReadySoundsClient } from './ready-sounds.client';
import { SoundOutputClient } from './sound-output.client';
import { SoundQueueClient } from './sound-queue.client';
import { TriedSoundClient } from './tried-sound.client';

const LATEST_START_MILLISECONDS = 1000;
const PLAN_AHEAD_MILLISECONDS = 90_000;
const CHECK_MILLISECONDS = 1000;
const LARGEST_DRIFT_MILLISECONDS = 50;
const gestures = ['click', 'touchend', 'keydown'] as const;

export class AnnouncementPlayerClient implements AnnouncementPlayerInterface {
  private readonly sounds: ReadySoundsClient;
  private readonly queue = new SoundQueueClient();
  private readonly tried = new TriedSoundClient();
  private readonly output: SoundOutputClient;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextSounds: SoundSource[] = [];
  private isRunGoing = false;
  readonly canVibrate = 'vibrate' in navigator && navigator.userAgent.includes('Android');

  constructor({ clock, ...files }: PlayerClients) {
    this.output = new SoundOutputClient({
      clock,
      onRunning: () => this.startAgain(),
      onEnded: () => this.rest(),
    });
    this.sounds = new ReadySoundsClient(files, () => this.lineUp());
    gestures.forEach(gesture =>
      document.addEventListener(gesture, () => this.wake(), { capture: true })
    );
    document.addEventListener('visibilitychange', () => {
      this.wake();
      this.rest();
    });
  }

  get defaultSoundMilliseconds(): number {
    return this.sounds.defaultSoundMilliseconds;
  }

  follow({ sounds, nextTexts, nextSounds = [], isRunGoing }: PlayerPlan): void {
    const nextSpeech = nextTexts.map(text => ({ type: 'speech' as const, text }));
    this.nextSounds = [...nextSpeech, ...nextSounds];
    this.isRunGoing = isRunGoing;
    const earliest = this.output.readMoment().now - LATEST_START_MILLISECONDS;
    const changedKeys = this.queue.change(sounds, earliest);

    if (changedKeys.length > 0) {
      this.takeBackNext();
    }

    this.lineUp();
    this.wakeOrRest();
  }

  changeDefaultSound(sound: ChosenSound, volume: number): void {
    const change = this.sounds.changeDefaultSound(sound);
    this.output.changeVolume(volume);

    if (change === 'changed') {
      this.takeBackNext();
      this.lineUp();
    }
  }

  tryOut(sound: TriedSound['sound']): void {
    const moment = this.output.readMoment();
    this.tried.press(sound, moment);
    this.lineUp();
    this.wakeOrRest();
  }

  reloadFiles(): void {
    const { now } = this.output.readMoment();
    this.sounds.forgetFiles();
    this.queue.restoreSkipped(now);
    this.takeBackNext();
    this.lineUp();
  }

  private takeBackNext(): void {
    const { currentTime } = this.output.readMoment();
    this.queue.takeBack(({ startsAt }) => startsAt > currentTime);
  }

  private loadNextSounds(): void {
    const { now, currentTime } = this.output.readMoment();
    const next = this.queue
      .listSounds()
      .filter(
        ({ planned, source, startsAt }) =>
          planned.startsAt <= now + PLAN_AHEAD_MILLISECONDS &&
          (source === null || startsAt > currentTime)
      );
    const planned = next.map(({ planned }) => planned);
    const sources = toSources(planned);
    const tried = this.tried.listSounds().map(({ sound }) => sound);
    const context = this.output.open();
    this.sounds.keepOnly(context, [...tried, ...sources, ...this.nextSounds]);
  }

  private lineUp(): void {
    const moment = this.output.readMoment();
    this.queue.dropBefore(this.tried.readBusySince(moment) - LATEST_SOUND_MILLISECONDS);
    this.loadNextSounds();

    if (this.output.isRunning()) {
      this.placeTried();
      this.placeWaiting();
    }
  }

  private placeTried(): void {
    const moment = this.output.readMoment();

    for (const tried of this.tried.listWaiting(moment)) {
      const readiness = this.sounds.readTried(tried);

      if (readiness.type === 'ready') {
        this.takeBackNext();
        const freeAt = this.readFreeAt(tried);
        const startsAt = Math.max(moment.currentTime, freeAt);
        this.output.place(tried, readiness.ready, startsAt);
        tried.busyUntil =
          moment.clockOffset + (tried.endsAt + GAP_SECONDS) * MILLISECONDS_PER_SECOND;
      }
    }
  }

  private placeWaiting(): void {
    const { now, currentTime, clockOffset } = this.output.readMoment();

    for (const queued of this.queue.listWaiting()) {
      const listStartsAt = this.queue.readListStart(queued);
      const dueAt = (listStartsAt - clockOffset) / MILLISECONDS_PER_SECOND;
      const freeAt = this.readFreeAt(queued);
      const startsAt = Math.max(dueAt, freeAt);
      const lateMilliseconds = (currentTime - startsAt) * MILLISECONDS_PER_SECOND;
      const isLate = lateMilliseconds > LATEST_START_MILLISECONDS;
      const readiness = this.sounds.readPlanned(queued.planned.sound, isLate);

      if (listStartsAt > now + PLAN_AHEAD_MILLISECONDS || readiness.type === 'waiting') {
        return;
      }

      if (readiness.type === 'ready') {
        queued.clockOffset = clockOffset;
        const placedAt = Math.max(currentTime, startsAt);
        this.output.place(queued, readiness.ready, placedAt);
      } else {
        queued.isSkipped = true;
      }
    }
  }

  private readFreeAt({ listKey }: Pick<PlacedSound, 'listKey'>): number {
    const sounds = [...this.queue.listSounds(), ...this.tried.listSounds()];
    return toFreeAt(sounds, listKey);
  }

  private keepOnTime(): void {
    if (this.output.isRunning()) {
      const { currentTime, clockOffset } = this.output.readMoment();
      this.queue.takeBack(({ startsAt, clockOffset: before }) => {
        const isDrifted = Math.abs(clockOffset - before) > LARGEST_DRIFT_MILLISECONDS;
        return startsAt > currentTime && isDrifted;
      });
      this.lineUp();
    }

    this.rest();
  }

  private startAgain(): void {
    const { currentTime } = this.output.readMoment();
    this.rest();
    this.queue.takeBack(({ endsAt }) => endsAt > currentTime);
    this.lineUp();
  }

  private isSoundAhead(): boolean {
    const moment = this.output.readMoment();
    return this.isRunGoing || this.queue.isAhead(moment) || this.tried.isAhead(moment);
  }

  private isNeeded(): boolean {
    return document.visibilityState === 'visible' || this.isSoundAhead();
  }

  private wakeOrRest(): void {
    if (this.isSoundAhead()) {
      this.timer ??= setInterval(() => this.keepOnTime(), CHECK_MILLISECONDS);
      this.wake();
    } else {
      this.rest();
    }
  }

  private wake(): void {
    if (this.isNeeded()) {
      this.output.wake();
    }
  }

  private rest(): void {
    if (!this.isSoundAhead()) {
      clearInterval(this.timer ?? undefined);
      this.timer = null;
    }

    if (!this.isNeeded()) {
      this.output.rest();
    }
  }
}

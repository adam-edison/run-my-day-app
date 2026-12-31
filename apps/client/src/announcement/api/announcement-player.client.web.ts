import { ANNOUNCEMENT_GAP_MILLISECONDS, type PlannedSound } from '@run-my-day/core/announcement';

import type {
  AnnouncementPlayerInterface,
  PlayerClients,
  PlayerPlan,
  ReadySound,
  SoundSource,
} from '../announcement.domain';
import { followGestures } from '../../sound-stream/page-gestures';
import type { ChosenSound } from '../default-sound.domain';
import { firstDefaultSound } from '../default-sound.helpers';
import {
  LATEST_SOUND_MILLISECONDS,
  MILLISECONDS_PER_SECOND,
  toBufferKey,
  toSpeechSources,
} from './player-sound.helpers';
import { SoundBuffersClient } from './sound-buffers.client';
import { SoundOutputClient } from './sound-output.client';
import { SoundQueueClient } from './sound-queue.client';
import { TriedSoundClient } from './tried-sound.client';

const LATEST_SPEECH_MILLISECONDS = 1000;
const PLAN_AHEAD_MILLISECONDS = 90_000;
const CHECK_MILLISECONDS = 1000;
const LARGEST_DRIFT_MILLISECONDS = 50;
const GAP_SECONDS = ANNOUNCEMENT_GAP_MILLISECONDS / MILLISECONDS_PER_SECOND;

export class AnnouncementPlayerClient implements AnnouncementPlayerInterface {
  private readonly buffers: SoundBuffersClient;
  private readonly queue = new SoundQueueClient();
  private readonly tried = new TriedSoundClient();
  private readonly output: SoundOutputClient;
  private readonly music: PlayerClients['musicSound'];
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextSpeech: SoundSource[] = [];
  private isRunGoing = false;
  private defaultSound: ChosenSound = firstDefaultSound;

  constructor({ clock, soundStream, musicSound, ...files }: PlayerClients) {
    this.music = musicSound;
    this.output = new SoundOutputClient({
      clock,
      soundStream,
      onRunning: () => this.startAgain(),
      onEnded: () => this.rest(),
    });
    this.buffers = new SoundBuffersClient(files, () => this.lineUp());
    followGestures(() => this.wake());
    document.addEventListener('visibilitychange', () => this.wakeIfNeeded());
    musicSound.followSounding(() => this.wakeIfNeeded());
  }

  get defaultSoundMilliseconds(): number {
    return this.defaultSound.milliseconds;
  }

  follow({ sounds, nextTexts, isRunGoing }: PlayerPlan): void {
    this.nextSpeech = nextTexts.map(text => ({ type: 'speech', text }));
    this.isRunGoing = isRunGoing;
    const earliest = this.output.readMoment().now - LATEST_SPEECH_MILLISECONDS;
    const changedKeys = this.queue.change(sounds, earliest);

    if (changedKeys.length > 0) {
      this.takeBackNext();
    }

    this.lineUpAwake();
  }

  changeDefaultSound(sound: ChosenSound, volume: number): void {
    const isOtherSound = toBufferKey(sound) !== toBufferKey(this.defaultSound);
    this.defaultSound = sound;
    this.output.changeVolume(volume);

    if (isOtherSound) {
      this.takeBackNext();
      this.lineUp();
    }
  }

  tryOut(sound: ChosenSound): void {
    const moment = this.output.readMoment();
    this.tried.press(sound, moment);
    this.lineUpAwake();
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
    const speech = toSpeechSources(planned);
    const tried = this.tried.listSounds().map(({ sound }) => sound);
    const context = this.output.open();
    this.buffers.keepOnly(context, [this.defaultSound, ...tried, ...speech, ...this.nextSpeech]);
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
      const buffer = this.buffers.read(tried.sound);

      if (buffer !== null) {
        this.takeBackNext();
        const startsAt = this.toStart(moment.currentTime);
        this.output.place(tried, { buffer, isSpeech: false }, startsAt);
        tried.busyUntil =
          moment.clockOffset + (tried.endsAt + GAP_SECONDS) * MILLISECONDS_PER_SECOND;
      }
    }
  }

  private placeWaiting(): void {
    const { now, clockOffset } = this.output.readMoment();

    for (const queued of this.queue.listWaiting()) {
      const ready = this.readSound(queued.planned);

      if (ready === null || queued.planned.startsAt > now + PLAN_AHEAD_MILLISECONDS) {
        return;
      }

      queued.clockOffset = clockOffset;
      const dueAt = (queued.planned.startsAt - clockOffset) / MILLISECONDS_PER_SECOND;
      const startsAt = this.toStart(dueAt);
      this.output.place(queued, ready, startsAt);
    }
  }

  private readSound({ sound, text, startsAt }: PlannedSound): ReadySound | null {
    const speech: SoundSource = { type: 'speech', text };
    const spoken = sound === 'speech' ? this.buffers.read(speech) : null;

    if (spoken !== null) {
      return { buffer: spoken, isSpeech: true };
    }

    const isLate = this.output.readMoment().now - startsAt > LATEST_SPEECH_MILLISECONDS;
    const isUnavailable = sound === 'default' || isLate || this.buffers.isMissing(speech);
    const buffer = isUnavailable ? this.buffers.read(this.defaultSound) : null;
    return buffer === null ? null : { buffer, isSpeech: false };
  }

  private toStart(dueAt: number): number {
    const { currentTime } = this.output.readMoment();
    const sounds = [...this.queue.listSounds(), ...this.tried.listSounds()];
    const placed = sounds.filter(({ source }) => source !== null);
    const freeTimes = placed.map(({ endsAt }) => endsAt + GAP_SECONDS);
    return Math.max(currentTime, dueAt, ...freeTimes);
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
    return document.visibilityState === 'visible' || this.music.isSounding || this.isSoundAhead();
  }

  private lineUpAwake(): void {
    this.lineUp();

    if (this.isSoundAhead()) {
      this.timer ??= setInterval(() => this.keepOnTime(), CHECK_MILLISECONDS);
      this.wake();
    } else {
      this.rest();
    }
  }

  private wakeIfNeeded(): void {
    this.wake();
    this.rest();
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

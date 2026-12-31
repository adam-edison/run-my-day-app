import {
  type AnnouncedDay,
  closedDay,
  followDay,
  followRuns,
  listPlannedSounds,
  type PlannedSound,
  type RunQueues,
  toFollowedRuns,
} from '../../../src/announcement/announcement';
import type { RunListActor } from '../../../src/routine-run/routine-run';

export class BackgroundListener {
  announcesFreeTime: boolean;
  private readonly actor: RunListActor;
  private readonly openedAt = Date.now();
  private readonly heard = new Map<string, string>();
  private day: AnnouncedDay = closedDay;
  private queues: RunQueues = new Map();
  private planned: PlannedSound[] = [];
  private readonly speechMilliseconds = new Map<string, number>();

  constructor(actor: RunListActor, announcesFreeTime = false) {
    this.announcesFreeTime = announcesFreeTime;
    this.actor = actor;
    this.follow();
    actor.subscribe(() => this.follow());
  }

  addSpeech(text: string): void {
    this.speechMilliseconds.set(text, 1000);
    this.follow();
  }

  readHeard(): string[] {
    this.hear(sound => sound.startsAt <= Date.now());
    return [...this.heard.values()];
  }

  readPlanned(): string[] {
    return this.planned.map(toLine);
  }

  private follow(): void {
    const now = Date.now();
    this.hear(sound => sound.startsAt < now);
    const snapshot = this.actor.getSnapshot();
    const { announcesFreeTime } = this;
    this.day = followDay(this.day, snapshot, { now, announcesFreeTime });
    const followed = toFollowedRuns(snapshot, this.day);
    const { speechMilliseconds } = this;
    const sounds = { speechMilliseconds, defaultSoundMilliseconds: 1000 };
    this.queues = followRuns(this.queues, followed, { openedAt: this.openedAt, now, sounds });
    this.planned = listPlannedSounds(this.queues);
  }

  private hear(isHeard: (sound: PlannedSound) => boolean): void {
    this.planned.filter(isHeard).forEach(sound => this.heard.set(sound.key, toLine(sound)));
  }
}

function toLine({ startsAt, text }: PlannedSound): string {
  return `${new Date(startsAt).toISOString().slice(11, 19)} ${text}`;
}

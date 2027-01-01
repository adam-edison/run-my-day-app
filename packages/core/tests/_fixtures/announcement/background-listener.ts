import {
  type AnnouncedDay,
  openingDay,
  followDay,
  followRuns,
  listPlannedSounds,
  type PlannedSound,
  type RunQueues,
  toFollowedRuns,
} from '../../../src/announcement/announcement';
import type { RunListActor } from '../../../src/routine-run/routine-run';

class EverySpeech extends Map<string, number> {
  override get(): number {
    return 1000;
  }
}

const sounds = { speechMilliseconds: new EverySpeech(), defaultSoundMilliseconds: 1000 };

export class BackgroundListener {
  announcesFreeTime: boolean;
  private readonly actor: RunListActor;
  private readonly openedAt = Date.now();
  private readonly heard = new Map<string, string>();
  private day: AnnouncedDay = openingDay;
  private queues: RunQueues = new Map();
  private planned: PlannedSound[] = [];

  constructor(actor: RunListActor, announcesFreeTime = false) {
    this.announcesFreeTime = announcesFreeTime;
    this.actor = actor;
    this.follow();
    actor.subscribe(() => this.follow());
  }

  readHeard(): string[] {
    this.hear(sound => sound.startsAt <= Date.now());
    return [...this.heard.values()];
  }

  readPlanned(): string[] {
    return this.planned.map(toLine);
  }

  readSettings(text: string) {
    return this.listAnnouncements().find(announcement => announcement.text === text);
  }

  readAnnouncementMusic(): string[] {
    return this.listAnnouncements().map(
      ({ text, announcementMusic }) => `${text}: ${announcementMusic}`
    );
  }

  readQueues(): RunQueues {
    return this.queues;
  }

  private listAnnouncements() {
    return [...this.queues.values()].flatMap(queue => queue.announcements);
  }

  private follow(): void {
    const now = Date.now();
    this.hear(sound => sound.startsAt < now);
    const snapshot = this.actor.getSnapshot();
    const { announcesFreeTime } = this;
    this.day = followDay(this.day, snapshot, { now, announcesFreeTime });
    const followed = toFollowedRuns(snapshot, this.day);
    this.queues = followRuns(this.queues, followed, { openedAt: this.openedAt, now, sounds });
    this.planned = listPlannedSounds(this.queues);
  }

  private hear(isHeard: (sound: PlannedSound) => boolean): void {
    this.planned.filter(isHeard).forEach(sound => this.heard.set(sound.key, toLine(sound)));
  }
}

function toLine({ startsAt, sound }: PlannedSound): string {
  const text = sound.type === 'speech' ? sound.text : sound.type;
  return `${new Date(startsAt).toISOString().slice(11, 19)} ${text}`;
}

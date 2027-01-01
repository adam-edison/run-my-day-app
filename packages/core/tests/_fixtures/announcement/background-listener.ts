import {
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
  private readonly actor: RunListActor;
  private readonly openedAt = Date.now();
  private readonly heard = new Map<string, string>();
  private queues: RunQueues = new Map();
  private planned: PlannedSound[] = [];

  constructor(actor: RunListActor) {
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

  private follow(): void {
    const now = Date.now();
    this.hear(sound => sound.startsAt < now);
    const snapshot = this.actor.getSnapshot();
    const followed = toFollowedRuns(snapshot);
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

import {
  followRuns,
  listPlannedSounds,
  type PlannedSound,
  type RunQueues,
} from '../../../src/announcement/announcement';
import { listRunStates, type RunListActor } from '../../../src/routine-run/routine-run';

const sounds = { speechMilliseconds: new Map<string, number>(), defaultSoundMilliseconds: 1000 };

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
    const runs = listRunStates(snapshot);
    const { background } = snapshot.context;
    this.queues = followRuns(
      this.queues,
      { runs, background },
      { openedAt: this.openedAt, now, sounds }
    );
    this.planned = listPlannedSounds(this.queues);
  }

  private hear(isHeard: (sound: PlannedSound) => boolean): void {
    this.planned.filter(isHeard).forEach(sound => this.heard.set(sound.key, toLine(sound)));
  }
}

function toLine({ startsAt, text }: PlannedSound): string {
  return `${new Date(startsAt).toISOString().slice(11, 19)} ${text}`;
}

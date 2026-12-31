import { vi } from 'vitest';

import {
  type AnnouncementQueue,
  followRun,
  openAnnouncementQueue,
  type QueuedAnnouncement,
} from '../../../src/announcement/announcement';
import type { Routine } from '../../../src/routine/routine';
import { type RunListActor, toRoutineRunState } from '../../../src/routine-run/routine-run';
import type { Step, Task } from '../../../src/task/task';
import { toTask } from '../routine-editor/ready-routine-editor';
import { startRunOf, toMarkedDone } from '../routine-run/routine-run';

type NamedStep = Pick<Step, 'title' | 'estimateSeconds'> & Partial<Step>;

export function toTaskWithSteps(title: string, steps: NamedStep[]): Task {
  const plain = { loopCount: 1, waitForDone: false, groupId: null };
  const progress = { timeSpentSeconds: null, finishedRounds: 0, finishedLoops: 0 };
  return {
    ...toTask(title, 60),
    steps: steps.map(step => ({
      ...plain,
      ...progress,
      status: 'ready',
      id: crypto.randomUUID(),
      ...step,
    })),
  };
}

export async function startAnnouncedRun(routine: Routine, speechSeconds: Record<string, number>) {
  const getRoutine = vi.fn().mockResolvedValue({ type: 'loaded', routine });
  const markStepDone = toMarkedDone(toTask('Shower', 60));
  const actor = startRunOf(routine, { getRoutine, markStepDone });
  const listener = new RunListener(actor, speechSeconds);
  await vi.advanceTimersByTimeAsync(0);
  return { actor, listener };
}

export class RunListener {
  private queue: AnnouncementQueue = openAnnouncementQueue(Date.now());
  private readonly actor: RunListActor;
  private readonly speechMilliseconds: Map<string, number>;

  constructor(actor: RunListActor, speechSeconds: Record<string, number>) {
    const lengths = Object.entries(speechSeconds);
    this.actor = actor;
    this.speechMilliseconds = new Map(lengths.map(([text, seconds]) => [text, seconds * 1000]));
    actor.subscribe(() => this.follow());
  }

  addSpeech(text: string, seconds: number): void {
    this.speechMilliseconds.set(text, seconds * 1000);
    this.follow();
  }

  readPlanned(): string[] {
    return this.queue.announcements.map(toSoundLine);
  }

  readPlayed(): string[] {
    const now = Date.now();
    const played = this.queue.announcements.filter(
      ({ play }) => (play?.startsAt ?? now + 1) <= now
    );
    return played.map(toSoundLine);
  }

  private follow(): void {
    const run = toRoutineRunState(this.actor.getSnapshot());
    const { speechMilliseconds } = this;
    const sounds = { speechMilliseconds, defaultSoundMilliseconds: 1000 };
    this.queue = followRun(this.queue, run, { now: Date.now(), sounds });
  }
}

function toSoundLine({ text, play }: QueuedAnnouncement): string {
  if (play === null) {
    return `waits: ${text}`;
  }

  const clock = new Date(play.startsAt).toISOString().slice(11, 19);
  return `${clock} ${play.sound === 'speech' ? text : 'default sound'}`;
}

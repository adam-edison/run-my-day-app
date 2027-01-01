import { toRoutine } from '../routine-editor/ready-routine-editor';
import { vi } from 'vitest';

import type {
  PlayableSound,
  TimedSound,
  Voice,
} from '../../../src/announcement/announcement.domain';
import {
  type AnnouncementQueue,
  followRun,
  openAnnouncementQueue,
  type QueuedAnnouncement,
  type RunQueues,
} from '../../../src/announcement/announcement';
import type { Routine } from '../../../src/routine/routine';
import { type RunListActor, toRoutineRunState } from '../../../src/routine-run/routine-run';
import { toMusicMoment } from '../../../src/run-music/run-music';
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

export function toWorkout(steps: Parameters<typeof toTaskWithSteps>[1]): Routine {
  const workout = toTaskWithSteps('Workout', steps);
  return { ...toRoutine('Workout', [workout]), announcesStart: false };
}

export async function startAnnouncedRun(
  routine: Routine,
  speechSeconds: Record<string, number>,
  device: ListenerDevice = {}
) {
  const getRoutine = vi.fn().mockResolvedValue({ type: 'loaded', routine });
  const markStepDone = toMarkedDone(toTask('Shower', 60));
  const actor = startRunOf(routine, { getRoutine, markStepDone });
  const listener = new RunListener(actor, speechSeconds, device);
  await vi.advanceTimersByTimeAsync(0);
  return { actor, listener };
}

interface ListenerDevice {
  fileSeconds?: Record<string, number>;
  canVibrate?: boolean;
}

export class RunListener {
  private queue: AnnouncementQueue = openAnnouncementQueue(Date.now());
  private readonly actor: RunListActor;
  private readonly speechMilliseconds: Map<string, number>;
  private readonly fileMilliseconds: Map<string, number>;
  private readonly canVibrate: boolean;

  constructor(
    actor: RunListActor,
    speechSeconds: Record<string, number>,
    { fileSeconds = {}, canVibrate = false }: ListenerDevice = {}
  ) {
    this.actor = actor;
    this.speechMilliseconds = toMilliseconds(speechSeconds);
    this.fileMilliseconds = toMilliseconds(fileSeconds);
    this.canVibrate = canVibrate;
    actor.subscribe(() => this.follow());
  }

  addSpeech(text: string, seconds: number): void {
    this.speechMilliseconds.set(text, seconds * 1000);
    this.follow();
  }

  readPlanned(): string[] {
    return this.queue.announcements.map(toSoundLine);
  }

  readQueues(): RunQueues {
    return new Map([['run', this.queue]]);
  }

  readVoice(): Voice | null {
    const input = { queues: this.readQueues(), musicChangesAt: Number.POSITIVE_INFINITY };
    return toMusicMoment(input, Date.now()).voice;
  }

  readPlayed(): string[] {
    const now = Date.now();
    const played = this.queue.announcements.filter(
      ({ play }) => (play?.startsAt ?? now + 1) <= now
    );
    return played.map(toSoundLine);
  }

  readPlayedSounds(): string[] {
    const now = Date.now();
    const timed = this.queue.announcements.flatMap(({ play }) => play?.sounds ?? []);
    return timed.filter(({ startsAt }) => startsAt <= now).map(toTimedSoundLine);
  }

  private follow(): void {
    const run = toRoutineRunState(this.actor.getSnapshot());
    const { speechMilliseconds, fileMilliseconds, canVibrate } = this;
    const files = { fileMilliseconds, canVibrate };
    const sounds = { speechMilliseconds, defaultSoundMilliseconds: 1000, ...files };
    this.queue = followRun(this.queue, run, { now: Date.now(), sounds });
  }
}

function toSoundLine({ text, play }: QueuedAnnouncement): string {
  if (play === null) {
    return `waits: ${text}`;
  }

  const clock = new Date(play.startsAt).toISOString().slice(11, 19);
  const isDefault = play.sounds.some(({ sound }) => sound.type === 'default');
  return `${clock} ${isDefault ? 'default sound' : text}`;
}

function toTimedSoundLine({ sound, startsAt }: TimedSound): string {
  const clock = new Date(startsAt).toISOString().slice(11, 21);
  return `${clock} ${toPlayedText(sound)}`;
}

function toPlayedText(sound: PlayableSound): string {
  if (sound.type === 'speech') {
    return `"${sound.text}"`;
  }

  if (sound.type === 'builtInSound') {
    return sound.name;
  }

  return 'id' in sound && sound.type !== 'vibration' ? sound.id : sound.type;
}

function toMilliseconds(seconds: Record<string, number>): Map<string, number> {
  const lengths = Object.entries(seconds);
  return new Map(lengths.map(([key, length]) => [key, length * 1000]));
}

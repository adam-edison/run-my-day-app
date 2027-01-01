import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { savedRunSchema } from '../../src/routine-run/saved-run.domain';
import { toMusicMoment } from '../../src/run-music/run-music';
import { startAnnouncedRun, toTaskWithSteps } from '../_fixtures/announcement/announced-run';
import { BackgroundListener } from '../_fixtures/announcement/background-listener';
import { followAt, followDayAt, toOneStepRun } from '../_fixtures/announcement/one-step-run';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { startRoutine } from '../_fixtures/routine-run/background-run';
import { reopenKeptRun, startKeptRunOf, toRunStore } from '../_fixtures/routine-run/routine-run';
import { openMusicRun, toMusicRoutine, toMusicTask } from '../_fixtures/run-music/music-run';

const noMusicChange = { musicChangesAt: Number.POSITIVE_INFINITY };

const silentEnds = { announcesStart: false, announcesEnd: false };

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(Date.parse('2026-12-16T09:00:00.000Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the routine that decides what the music does', () => {
  it('is the routine that holds the step', async () => {
    const makeBed = toTaskWithSteps('Make bed', [{ title: 'Make bed', estimateSeconds: 60 }]);
    const sweep = toTaskWithSteps('Sweep floor', [{ title: 'Sweep floor', estimateSeconds: 60 }]);
    const cleaning = { ...toRoutine('Cleaning', [sweep]), announcementMusic: 'lower' as const };
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 60 }]);
    const morning = {
      ...toRoutine('Morning routine', [makeBed, cleaning, shower]),
      announcementMusic: 'pause' as const,
    };

    const { listener } = await startAnnouncedRun(morning, {});
    const [queue] = listener.readQueues().values();

    expect(
      queue?.announcements.map(({ text, announcementMusic }) => [text, announcementMusic])
    ).toEqual([
      ['Morning routine', 'pause'],
      ['Make bed', 'pause'],
      ['Cleaning', 'lower'],
      ['Sweep floor', 'lower'],
      ['Cleaning complete', 'lower'],
      ['Shower', 'pause'],
      ['Morning routine complete', 'pause'],
    ]);
  });

  it('pauses the music from the end of "Cleaning complete" until the end of "Shower"', async () => {
    const sweep = toTaskWithSteps('Sweep floor', [{ title: 'Sweep floor', estimateSeconds: 60 }]);
    const cleaning = { ...toRoutine('Cleaning', [sweep]), announcementMusic: 'lower' as const };
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 60 }]);
    const morning = {
      ...toRoutine('Morning routine', [cleaning, shower]),
      announcementMusic: 'pause' as const,
    };
    const { listener } = await startAnnouncedRun(morning, { 'Cleaning complete': 2, Shower: 1 });
    await vi.advanceTimersByTimeAsync(60_000);
    const sweepEndsAt = Date.now();
    const input = { queues: listener.readQueues(), ...noMusicChange };

    const levels = [-1000, 0, 1999, 2000, 2400, 2500, 3499, 3500].map(
      after => toMusicMoment(input, sweepEndsAt + after).levelPercent
    );

    expect(levels).toEqual([100, 40, 40, 0, 0, 0, 0, 100]);
  });

  it('is the routine that holds a background step, also while you do another step', async () => {
    const laundry = toMusicTask('Laundry', [
      ['Wash', 5, undefined, 'background'],
      ['Dry', 5, undefined, 'background'],
    ]);
    const vacuum = toMusicTask('Vacuum', [['Vacuum', 20]]);
    const chores = { ...toMusicRoutine('Chores', 'No music', [laundry]), rewindsMusic: true };
    const housework = {
      ...toMusicRoutine('Housework', 'Calm', [
        { ...chores, announcementMusic: 'pause' as const },
        vacuum,
      ]),
      announcementMusic: 'lower' as const,
    };
    const actor = await openMusicRun([housework]);
    const listener = new BackgroundListener(actor);

    await startRoutine(actor, 'Housework');

    expect(listener.readAnnouncementMusic()).toContain('Dry: pause');
    expect(listener.readAnnouncementMusic()).toContain('Vacuum: lower');
  });

  it('is the routine that you do now for a background step whose routine you stopped', async () => {
    const laundry = toMusicTask('Laundry', [
      ['Wash', 5, undefined, 'background'],
      ['Dry', 5, undefined, 'background'],
    ]);
    const sweep = toMusicTask('Sweep', [['Sweep', 20]]);
    const cook = toMusicTask('Cook dinner', [['Cook dinner', 20]]);
    const actor = await openMusicRun([
      toMusicRoutine('Housework', 'Calm', [laundry, sweep]),
      { ...toMusicRoutine('Evening', 'Rock', [cook]), announcementMusic: 'pause' },
    ]);
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Housework');

    actor.send({ type: 'stopConfirmed' });
    await startRoutine(actor, 'Evening');

    expect(listener.readAnnouncementMusic()).toContain('Dry: pause');
  });

  it('is the routine of the current step when the app says that a block starts', () => {
    const step = toOneStepRun({ routineName: 'Cleaning', stepTitle: 'Dishes', startedAt: 0 });
    const state = { ...step, announcementMusic: 'pause' as const };
    const blockStart = { key: 'work', text: 'Work', dueAt: 5000 };

    const queues = followDayAt([{ runId: 'cleaning', state }], [blockStart], 5000);

    expect(queues.get('day')?.announcements).toMatchObject([
      { text: 'Work', announcementMusic: 'pause' },
    ]);
  });

  it('is no routine for a task that you start by itself', () => {
    const run = toOneStepRun({ routineName: 'Dishes', stepTitle: 'Dishes', startedAt: 0 });
    const queues = followAt(new Map(), [{ runId: 'dishes', state: run }], 0);

    const { levelPercent, voice } = toMusicMoment({ queues, ...noMusicChange }, 0);

    expect(levelPercent).toBe(40);
    expect(voice).toMatchObject({ announcementMusic: 'lower', rewindsMusic: false });
  });
});

describe('a run that already started', () => {
  it('keeps the settings of the routine after a reload', async () => {
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 60 }]);
    const settings = {
      announcementMusic: 'pause' as const,
      loweredMusicPercent: 25,
      rewindsMusic: true,
    };
    const cleaning = { ...toRoutine('Cleaning', [shower]), ...settings };
    const runStore = toRunStore();
    const { actor } = startKeptRunOf(toRoutine('Morning routine', [cleaning]), runStore);
    await vi.advanceTimersByTimeAsync(1000);
    actor.stop();
    const [saved] = runStore.saveRun.mock.calls.at(-1) ?? [];

    const { actor: reopened } = reopenKeptRun(runStore);
    await vi.advanceTimersByTimeAsync(0);
    const listener = new BackgroundListener(reopened);

    expect(savedRunSchema.safeParse(saved).success).toBe(true);
    expect(listener.readSettings('Cleaning complete')).toMatchObject(settings);
    expect(listener.readSettings('Morning routine complete')).toMatchObject({
      announcementMusic: undefined,
    });
  });

  it('keeps the old choice when you change it during the run, and the next run uses the new one', async () => {
    const vacuum = toMusicTask('Vacuum', [
      ['Vacuum', 1],
      ['Dust', 1],
    ]);
    const housework = { ...toMusicRoutine('Housework', 'Calm', [vacuum]), ...silentEnds };
    const routines = [{ ...housework, announcementMusic: 'lower' as 'lower' | 'pause' }];
    const actor = await openMusicRun(routines);
    const listener = new BackgroundListener(actor);
    await startRoutine(actor, 'Housework');

    routines[0]!.announcementMusic = 'pause';
    const duringRun = listener.readAnnouncementMusic();
    await vi.advanceTimersByTimeAsync(3 * 60_000);
    await startRoutine(actor, 'Housework');

    expect(duringRun).toEqual(['Vacuum: lower', 'Dust: lower']);
    expect(listener.readAnnouncementMusic()).toContain('Dust: pause');
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toSecondsAfterVoice } from '../../src/music-player/music-player';
import { savedRunSchema } from '../../src/routine-run/saved-run.domain';
import { toMusicMoment, toRewindMilliseconds } from '../../src/run-music/run-music';
import { startAnnouncedRun, toTaskWithSteps } from '../_fixtures/announcement/announced-run';
import { BackgroundListener } from '../_fixtures/announcement/background-listener';
import { followAt, toOneStepRun } from '../_fixtures/announcement/one-step-run';
import { toQueues } from '../_fixtures/announcement/played-queues';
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

describe('"Rock" at 1:20.0 while the app speaks for 2.5 seconds', () => {
  it.each([
    { announcementMusic: 'pause' as const, rewindsMusic: false, level: 0, goesOnFrom: 80 },
    { announcementMusic: 'pause' as const, rewindsMusic: true, level: 0, goesOnFrom: 77.5 },
    { announcementMusic: 'lower' as const, rewindsMusic: false, level: 40, goesOnFrom: 82.5 },
    { announcementMusic: 'lower' as const, rewindsMusic: true, level: 40, goesOnFrom: 80 },
  ])(
    'goes on from second $goesOnFrom with $announcementMusic and rewind $rewindsMusic',
    ({ announcementMusic, rewindsMusic, level, goesOnFrom }) => {
      const settings = { announcementMusic, rewindsMusic, loweredMusicPercent: 40 };
      const play = { sound: 'speech' as const, startsAt: 80_000, endsAt: 82_500 };
      const input = { queues: toQueues([play], settings), ...noMusicChange };

      const during = toMusicMoment(input, 80_000);
      const after = toMusicMoment(input, 82_500);
      const rewind = toRewindMilliseconds(during.voice!, { now: 82_500, isRunPaused: false });
      const stoppedAt = announcementMusic === 'pause' ? 80 : 82.5;

      expect(during.levelPercent).toBe(level);
      expect(after.levelPercent).toBe(100);
      expect(toSecondsAfterVoice({ stoppedAt, earliest: 0 }, rewind / 1000)).toBe(goesOnFrom);
    }
  );
});

describe('the level of the music while the app speaks', () => {
  it.each([0, 25, 100])('is %i% when the routine is set to it', percent => {
    const play = { sound: 'speech' as const, startsAt: 1000, endsAt: 2000 };
    const queues = toQueues([play], { loweredMusicPercent: percent });

    expect(toMusicMoment({ queues, ...noMusicChange }, 1000).levelPercent).toBe(percent);
  });

  it('comes back between two announcements that are half a second apart', () => {
    const queues = toQueues([
      { sound: 'speech', startsAt: 1000, endsAt: 2000 },
      { sound: 'speech', startsAt: 2500, endsAt: 3000 },
    ]);
    const input = { queues, ...noMusicChange };

    const levels = [1000, 2000, 2425, 3000].map(at => toMusicMoment(input, at).levelPercent);

    expect(levels).toEqual([40, 100, 40, 100]);
  });
});

describe('the rewind after an announcement', () => {
  it('is the length of each of two announcements in a row', () => {
    const queues = toQueues(
      [
        { sound: 'speech', startsAt: 1000, endsAt: 2000 },
        { sound: 'speech', startsAt: 2500, endsAt: 5500 },
      ],
      { rewindsMusic: true }
    );
    const input = { queues, ...noMusicChange };
    const first = toMusicMoment(input, 1000).voice!;
    const second = toMusicMoment(input, 2500).voice!;

    expect(toRewindMilliseconds(first, { now: 2000, isRunPaused: false })).toBe(1000);
    expect(toRewindMilliseconds(second, { now: 5500, isRunPaused: false })).toBe(3000);
  });

  it('never goes before the beginning of the track', () => {
    expect(toSecondsAfterVoice({ stoppedAt: 1, earliest: 0 }, 3)).toBe(0);
  });

  it('adds both parts together when you pause the run while the app speaks', async () => {
    const stretch = toTaskWithSteps('Stretch', [{ title: 'Plank', estimateSeconds: 60 }]);
    const workout = { ...toRoutine('Workout', [stretch]), ...silentEnds, rewindsMusic: true };
    const { actor, listener } = await startAnnouncedRun(workout, { Plank: 3 });
    const first = listener.readVoice();

    await vi.advanceTimersByTimeAsync(1000);
    actor.send({ type: 'paused' });
    const atPause = toRewindMilliseconds(first!, { now: Date.now(), isRunPaused: true });
    const whilePaused = listener.readVoice();
    await vi.advanceTimersByTimeAsync(10_000);
    actor.send({ type: 'resumed' });
    const again = listener.readVoice();
    await vi.advanceTimersByTimeAsync(3000);
    const after = toRewindMilliseconds(again!, { now: Date.now(), isRunPaused: false });

    expect(atPause).toBe(0);
    expect(whilePaused).toBeNull();
    expect(after).toBe(4000);
  });

  it('is the part that the app said when you stop the run while the app speaks', () => {
    const play = { sound: 'speech' as const, startsAt: 1000, endsAt: 4000 };
    const queues = toQueues([play], { rewindsMusic: true });
    const voice = toMusicMoment({ queues, ...noMusicChange }, 1000).voice!;

    expect(toRewindMilliseconds(voice, { now: 2500, isRunPaused: false })).toBe(1500);
  });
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

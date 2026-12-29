import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { startAnnouncedRun, toTaskWithSteps } from '../_fixtures/announcement/announced-run';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';
import { toTabata } from '../_fixtures/routine-run/tabata';

const SECOND = 1000;
const MINUTE = 60 * SECOND;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-16T07:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('what a run announces', () => {
  it('says "Morning routine" and "Shower, 10 minutes" at 07:00, and "Morning routine complete" at 07:15', async () => {
    const shower = toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 600 }]);
    const dress = toTaskWithSteps('Get dressed', [{ title: 'Dress', estimateSeconds: 300 }]);
    const { actor, listener } = await startAnnouncedRun(
      toRoutine('Morning routine', [shower, dress]),
      {
        'Morning routine': 2,
        'Shower, 10 minutes': 2,
        'Dress, 5 minutes': 2,
        'Morning routine complete': 2,
      }
    );

    await vi.advanceTimersByTimeAsync(15 * MINUTE);

    expect(listener.readPlayed()).toEqual([
      '07:00:00 Morning routine',
      '07:00:02 Shower, 10 minutes',
      '07:10:00 Dress, 5 minutes',
      '07:15:00 Morning routine complete',
    ]);
    actor.stop();
  });

  it('plays "Put weights down" silently in the workout, between "Squats" and "Lunges"', async () => {
    const workout = toTaskWithSteps('Workout', [
      { title: 'Squats', estimateSeconds: 300 },
      { title: 'Put weights down', estimateSeconds: 30, announcesStart: false },
      { title: 'Lunges', estimateSeconds: 300 },
    ]);
    const routine = {
      ...toRoutine('Workout routine', [workout]),
      announcesStart: false,
      announcesEnd: false,
    };
    const { actor, listener } = await startAnnouncedRun(routine, {
      'Squats, 5 minutes': 2,
      'Lunges, 5 minutes': 2,
    });

    await vi.advanceTimersByTimeAsync(11 * MINUTE);

    expect(listener.readPlayed()).toEqual([
      '07:00:00 Squats, 5 minutes',
      '07:05:30 Lunges, 5 minutes',
    ]);
    actor.stop();
  });

  it('says the start of a step in each of its loops', async () => {
    const routine = toRoutine('Workout', [toTabata(2, { work: 0, rest: 0 })]);
    const { actor, listener } = await startAnnouncedRun(routine, {
      Workout: 1,
      'Work, 20 seconds': 1,
      'Rest, 10 seconds': 1,
      'Set break, 1 minute': 1,
      'Workout complete': 1,
    });

    await vi.advanceTimersByTimeAsync(2 * MINUTE);

    expect(listener.readPlayed()).toEqual([
      '07:00:00 Workout',
      '07:00:01 Work, 20 seconds',
      '07:00:20 Rest, 10 seconds',
      '07:00:30 Work, 20 seconds',
      '07:00:50 Rest, 10 seconds',
      '07:01:00 Set break, 1 minute',
      '07:02:00 Workout complete',
    ]);
    actor.stop();
  });

  it('says the end of one inner routine, the start of the next, "Resuming", and the step at one moment', async () => {
    const wipe = toTaskWithSteps('Wipe', [{ title: 'Wipe', estimateSeconds: 60 }]);
    const report = toTaskWithSteps('Write report', [
      { title: 'Outline', estimateSeconds: 600, status: 'done', timeSpentSeconds: 600 },
      { title: 'Draft', estimateSeconds: 5400 },
      { title: 'Review', estimateSeconds: 90 },
    ]);
    const { actor, listener } = await startAnnouncedRun(
      toRoutine('Morning', [toRoutine('Cleaning', [wipe]), toRoutine('Work', [report])]),
      {
        Morning: 1,
        Cleaning: 1,
        'Wipe, 1 minute': 1,
        'Cleaning complete': 1,
        Work: 1,
        'Resuming Write report': 1,
        'Draft, 1 hour 30 minutes': 1,
        'Review, 1 minute 30 seconds': 1,
        'Work complete': 1,
        'Morning complete': 1,
      }
    );

    expect(listener.readPlanned()).toEqual([
      '07:00:00 Morning',
      '07:00:01 Cleaning',
      '07:00:02 Wipe, 1 minute',
      '07:01:00 Cleaning complete',
      '07:01:01 Work',
      '07:01:02 Resuming Write report',
      '07:01:03 Draft, 1 hour 30 minutes',
      '08:31:00 Review, 1 minute 30 seconds',
      '08:32:30 Work complete',
      '08:32:31 Morning complete',
    ]);
    actor.stop();
  });

  it('leaves out the end of a routine and the "Resuming" of a task that have them off', async () => {
    const report = toTaskWithSteps('Write report', [
      { title: 'Outline', estimateSeconds: 600, status: 'done', timeSpentSeconds: 600 },
      { title: 'Draft', estimateSeconds: 60 },
    ]);
    const routine = toRoutine('Work', [{ ...report, announcesResuming: false }]);
    const { actor, listener } = await startAnnouncedRun(
      { ...routine, announcesEnd: false },
      { Work: 1, 'Draft, 1 minute': 1 }
    );

    expect(listener.readPlanned()).toEqual(['07:00:00 Work', '07:00:01 Draft, 1 minute']);
    actor.stop();
  });

  it('announces nothing when no task of the routine can run', async () => {
    const archived = {
      ...toTaskWithSteps('Shower', [{ title: 'Shower', estimateSeconds: 600 }]),
      status: 'archived' as const,
    };
    const { actor, listener } = await startAnnouncedRun(toRoutine('Morning', [archived]), {
      Morning: 1,
      'Morning complete': 1,
    });

    expect(listener.readPlanned()).toEqual([]);
    actor.stop();
  });
});

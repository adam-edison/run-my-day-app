import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState } from '../../src/routine-run/routine-run';
import {
  openRunAt,
  playUntil,
  readBackground,
  readCurrent,
  startRoutine,
  toLaundry,
  toStepTask,
  toWashingTask,
} from '../_fixtures/routine-run/background-run';
import { toRunStore } from '../_fixtures/routine-run/routine-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a background step while the app is closed', () => {
  it('starts Load dryer at 10:05, when Vacuum ends, with the app closed from 09:20 to 10:07', async () => {
    const runStore = toRunStore();
    const routines = { Housework: [toLaundry(), toStepTask('Vacuum', [['Vacuum', 60]])] };
    const { actor } = await openRunAt('09:00', routines, runStore);
    await startRoutine(actor, 'Housework');
    await playUntil('09:20');
    actor.send({ type: 'closed' });
    actor.stop();

    const { actor: reopened } = await openRunAt('10:07', routines, runStore);
    await playUntil('10:08');
    const opened = readCurrent(reopened);
    const { currentEndsAt } = toRoutineRunState(reopened.getSnapshot());

    expect(opened).toBe('Housework: Load dryer, running');
    expect(new Date(currentEndsAt).toISOString()).toBe('2026-12-16T10:10:00.000Z');
    reopened.stop();
  });

  it('starts Load dryer at 09:50, when Wash ends, although Vacuum was done at 09:25', async () => {
    const runStore = toRunStore();
    const routines = { Housework: [toWashingTask(), toStepTask('Vacuum', [['Vacuum', 20]])] };
    const { actor } = await openRunAt('09:00', routines, runStore);
    await startRoutine(actor, 'Housework');
    await playUntil('09:20');
    actor.stop();

    const { actor: reopened } = await openRunAt('09:52', routines, runStore);
    await playUntil('09:53');
    const opened = readCurrent(reopened);
    const { currentEndsAt } = toRoutineRunState(reopened.getSnapshot());

    expect(opened).toBe('Housework: Load dryer, running');
    expect(new Date(currentEndsAt).toISOString()).toBe('2026-12-16T09:55:00.000Z');
    reopened.stop();
  });

  it('starts and ends Wash while the app is closed, and completes the run at 09:55', async () => {
    const runStore = toRunStore();
    const routines = { Housework: [toWashingTask(), toStepTask('Vacuum', [['Vacuum', 20]])] };
    const { actor } = await openRunAt('09:00', routines, runStore);
    await startRoutine(actor, 'Housework');
    await playUntil('09:02');
    actor.stop();

    const { actor: reopened, runLogApi } = await openRunAt('11:00', routines, runStore);
    await playUntil('11:01');

    const [record] = runLogApi.recordRunEnd.mock.calls.map(([end]) => end);
    expect(record).toMatchObject({ outcome: 'complete', endedAt: '2026-12-16T09:55:00.000Z' });
    expect(record?.stepRuns.map(({ startedAt }) => startedAt.slice(11, 16)).sort()).toEqual([
      '09:00',
      '09:05',
      '09:05',
      '09:50',
    ]);
    reopened.stop();
  });

  it('starts Load dryer at 10:00, when Stretch ends, while Housework waits behind Stretch', async () => {
    const runStore = toRunStore();
    const routines = {
      Housework: [toWashingTask()],
      Stretch: [toStepTask('Stretch', [['Hamstrings', 50]])],
    };
    const { actor } = await openRunAt('09:00', routines, runStore);
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    await startRoutine(actor, 'Stretch');
    await playUntil('09:20');
    actor.stop();

    const { actor: reopened } = await openRunAt('10:02', routines, runStore);
    await playUntil('10:03');
    const opened = readCurrent(reopened);
    const { currentEndsAt } = toRoutineRunState(reopened.getSnapshot());

    expect(opened).toBe('Stretch: Load dryer, running');
    expect(new Date(currentEndsAt).toISOString()).toBe('2026-12-16T10:05:00.000Z');
    reopened.stop();
  });

  it('returns two tasks one after the other, each when its background step ended', async () => {
    const runStore = toRunStore();
    const towels = toStepTask('Towels', [
      ['Soak', 90, 'background'],
      ['Hang up', 10],
    ]);
    const routines = { Housework: [toWashingTask(), towels] };
    const { actor } = await openRunAt('09:00', routines, runStore);
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    actor.stop();

    const { actor: reopened } = await openRunAt('10:40', routines, runStore);
    await playUntil('10:41');
    const opened = readCurrent(reopened);
    const { currentEndsAt } = toRoutineRunState(reopened.getSnapshot());

    expect(opened).toBe('Housework: Hang up, running');
    expect(new Date(currentEndsAt).toISOString()).toBe('2026-12-16T10:45:00.000Z');
    reopened.stop();
  });

  it('shows 20 min left of Wash when the app opens again at 09:30', async () => {
    const runStore = toRunStore();
    const routines = { Housework: [toLaundry()] };
    const { actor } = await openRunAt('09:00', routines, runStore);
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    actor.send({ type: 'closed' });
    actor.stop();

    const { actor: reopened } = await openRunAt('09:30', routines, runStore);
    const opened = [readCurrent(reopened), ...readBackground(reopened)];
    await playUntil('09:50');
    const back = readCurrent(reopened);

    expect(opened).toEqual(['Housework: nothing, waiting', 'Wash, 20 min']);
    expect(back).toBe('Housework: Load dryer, running');
    reopened.stop();
  });
});

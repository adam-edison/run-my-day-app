import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState, toRunPositionText } from '../../src/routine-run/routine-run';
import {
  endByHand,
  openRunAt,
  playUntil,
  readBackground,
  readCurrent,
  readOpenedLines,
  startByHand,
  startRoutine,
  toSoakTask,
  toStepTask,
  toWashingTask,
} from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the whole task of a step in the background that you skip', () => {
  it('ends Housework without Load dryer, and records both steps as skipped', async () => {
    const laundry = toWashingTask();
    const { actor, runLogApi, markStepDone } = await openRunAt('09:00', { Housework: [laundry] });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');

    endByHand(actor, 'backgroundTaskSkipped');
    await playUntil('09:11');

    const [washer, wash, dryer] = laundry.steps.map(({ id }) => id);
    expect([readCurrent(actor), ...readBackground(actor)]).toEqual([
      'Housework: nothing, complete',
    ]);
    expect(markStepDone.mock.calls.map(([{ stepId }]) => stepId)).toEqual([washer]);
    expect(runLogApi.recordRunEnd.mock.calls[0]?.[0].stepRuns).toMatchObject([
      { stepId: washer, outcome: 'done' },
      { stepId: wash, outcome: 'skipped', realSeconds: 0 },
      { stepId: dryer, outcome: 'skipped', realSeconds: 0 },
    ]);
    actor.stop();
  });

  it('goes on waiting for Wash after you skip Curtains, which has 2 loops of Soak', async () => {
    const { actor } = await openRunAt('09:00', { Cooking: [toSoakTask(), toWashingTask()] });
    await startRoutine(actor, 'Cooking');
    await playUntil('09:06');

    endByHand(actor, 'backgroundTaskSkipped');

    expect([readCurrent(actor), ...readBackground(actor)]).toEqual([
      'Cooking: nothing, waiting',
      'Wash, 44 min',
    ]);
    expect(readOpenedLines(actor)).toEqual([
      'Curtains, skipped',
      'Soak, skipped',
      'Laundry, left',
      'Load washer, done',
      'Wash, background',
      'Load dryer, left',
      'Curtains, skipped',
      'Rinse, skipped',
    ]);
    actor.stop();
  });

  it('keeps Rinse in the steps of the run as skipped, and counts it', async () => {
    const curtains = toStepTask('Curtains', [
      ['Soak', 10, 'background'],
      ['Rinse', 5],
    ]);
    const { actor, runLogApi } = await openRunAt('09:00', {
      Cooking: [curtains, toWashingTask()],
    });
    await startRoutine(actor, 'Cooking');
    await playUntil('09:06');

    endByHand(actor, 'backgroundTaskSkipped');
    await playUntil('09:51');

    expect(readOpenedLines(actor)).toEqual([
      'Curtains, skipped',
      'Soak, skipped',
      'Laundry, done',
      'Load washer, done',
      'Wash, done',
      'Curtains, skipped',
      'Rinse, skipped',
      'Laundry, left',
      'Load dryer, current',
    ]);
    expect(toRunPositionText(toRoutineRunState(actor.getSnapshot()))).toBe('Step 5 of 5');
    await playUntil('09:56');
    const stepRuns = runLogApi.recordRunEnd.mock.calls[0]?.[0].stepRuns ?? [];
    expect(stepRuns.map(({ place }) => place.position)).toEqual([1, 0, 3, 2, 4]);
    actor.stop();
  });

  it('skips Load dryer also when you press it just after the time of Wash ran out', async () => {
    const { actor, runLogApi } = await openRunAt('09:00', { Housework: [toWashingTask()] });
    await startRoutine(actor, 'Housework');
    await playUntil('09:49');
    vi.setSystemTime(new Date('2026-12-16T09:51:00.000Z'));

    endByHand(actor, 'backgroundTaskSkipped');
    await vi.advanceTimersByTimeAsync(0);

    const record = runLogApi.recordRunEnd.mock.calls[0]?.[0];
    expect(readCurrent(actor)).toBe('Housework: nothing, complete');
    expect(record?.stepRuns).toMatchObject([
      { outcome: 'done', realSeconds: 300 },
      { outcome: 'done', realSeconds: 2700 },
      { outcome: 'skipped', realSeconds: 0 },
    ]);
    actor.stop();
  });

  it('ends the run of Laundry that you started from the task itself', async () => {
    const laundry = toWashingTask();
    const { actor } = await openRunAt('09:00', { Housework: [laundry] });
    await startByHand(actor, { type: 'task', id: laundry.id });
    await playUntil('09:10');

    endByHand(actor, 'backgroundTaskSkipped');

    expect(readCurrent(actor)).toBe('Laundry: nothing, complete');
    actor.stop();
  });
});

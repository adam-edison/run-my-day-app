import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  endByHand,
  openRunAt,
  playUntil,
  readBackground,
  readCurrent,
  startByHand,
  startRoutine,
  toSoakTask,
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

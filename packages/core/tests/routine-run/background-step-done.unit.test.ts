import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  endByHand,
  openRunAt,
  playUntil,
  readBackground,
  readCurrent,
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

describe('a step in the background that you mark done', () => {
  it('records 35 minutes for Wash, and plays Load dryer after Vacuum', async () => {
    const laundry = toWashingTask();
    const { actor, runLogApi, markStepDone } = await openRunAt('09:00', {
      Housework: [laundry, toStepTask('Vacuum', [['Vacuum', 40]])],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:40');

    endByHand(actor, 'backgroundDone');
    const afterDone = [readCurrent(actor), ...readBackground(actor)];
    await playUntil('09:45');
    const afterVacuum = readCurrent(actor);
    await playUntil('09:51');

    const washId = laundry.steps[1]?.id;
    expect(afterDone).toEqual(['Housework: Vacuum, running']);
    expect(afterVacuum).toBe('Housework: Load dryer, running');
    expect(markStepDone.mock.calls.map(([request]) => request)).toContainEqual(
      expect.objectContaining({ stepId: washId, timeSpentSeconds: 2100 })
    );
    expect(runLogApi.recordRunEnd.mock.calls[0]?.[0].stepRuns).toContainEqual(
      expect.objectContaining({ stepId: washId, outcome: 'done', realSeconds: 2100 })
    );
    actor.stop();
  });

  it('starts Load dryer at once with its full time while Housework waits for Wash', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toWashingTask(), toStepTask('Vacuum', [['Vacuum', 10]])],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:20');
    const whileWaiting = readCurrent(actor);

    endByHand(actor, 'backgroundDone');
    const afterDone = readCurrent(actor);
    await playUntil('09:24');
    const beforeEnd = readCurrent(actor);
    await playUntil('09:25');

    expect(whileWaiting).toBe('Housework: nothing, waiting');
    expect(afterDone).toBe('Housework: Load dryer, running');
    expect(beforeEnd).toBe('Housework: Load dryer, running');
    expect(readCurrent(actor)).toBe('Housework: nothing, complete');
    actor.stop();
  });

  it('keeps the run paused, and plays Load dryer after you resume and finish Vacuum', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toWashingTask(), toStepTask('Vacuum', [['Vacuum', 10]])],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    actor.send({ type: 'paused' });

    endByHand(actor, 'backgroundDone');
    await playUntil('09:30');
    const duringPause = readCurrent(actor);
    actor.send({ type: 'resumed' });
    const resumed = readCurrent(actor);
    await playUntil('09:35');

    expect(duringPause).toBe('Housework: Vacuum, paused');
    expect(resumed).toBe('Housework: Vacuum, running');
    expect(readCurrent(actor)).toBe('Housework: Load dryer, running');
    actor.stop();
  });

  it('starts Load dryer at once when you stopped Housework before', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toWashingTask(), toStepTask('Vacuum', [['Vacuum', 60]])],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    actor.send({ type: 'stopConfirmed' });

    endByHand(actor, 'backgroundDone');

    expect(readCurrent(actor)).toBe('Housework: Load dryer, running');
    actor.stop();
  });

  it('plays Load dryer in Stretch when you stopped the run of Wash before', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toWashingTask()],
      Stretch: [
        toStepTask('Stretch', [
          ['Hamstrings', 10],
          ['Shoulders', 10],
        ]),
      ],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    actor.send({ type: 'stopConfirmed' });
    await startRoutine(actor, 'Stretch');

    endByHand(actor, 'backgroundDone');
    const afterDone = readCurrent(actor);
    await playUntil('09:20');

    expect(afterDone).toBe('Stretch: Hamstrings, running');
    expect(readCurrent(actor)).toBe('Stretch: Load dryer, running');
    actor.stop();
  });

  it('completes the task when Run it is its last step', async () => {
    const dishwasher = toStepTask('Dishwasher', [
      ['Load it', 10],
      ['Run it', 90, 'background'],
    ]);
    const { actor, markStepDone } = await openRunAt('19:00', { Evening: [dishwasher] });
    await startRoutine(actor, 'Evening');
    await playUntil('19:30');

    endByHand(actor, 'backgroundDone');
    await playUntil('19:31');

    expect(readCurrent(actor)).toBe('Evening: nothing, complete');
    expect(markStepDone.mock.lastCall?.[0]).toMatchObject({
      stepId: dishwasher.steps[1]?.id,
      timeSpentSeconds: 1200,
      run: { isLastOfStep: true, isLastOfTask: true },
    });
    actor.stop();
  });

  it('starts the second loop of Soak with its full time after the first loop', async () => {
    const { actor } = await openRunAt('09:00', {
      Cooking: [toSoakTask(), toStepTask('Vacuum', [['Vacuum', 30]])],
    });
    await startRoutine(actor, 'Cooking');
    await playUntil('09:04');

    endByHand(actor, 'backgroundDone');

    expect(readBackground(actor)).toEqual(['Soak, 10 min']);
    actor.stop();
  });

  it('ends only the first of two steps with the same name', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [
        toStepTask('Towels', [['Wash', 10, 'background']]),
        toStepTask('Sheets', [['Wash', 20, 'background']]),
        toStepTask('Vacuum', [['Vacuum', 30]]),
      ],
    });
    await startRoutine(actor, 'Housework');

    endByHand(actor, 'backgroundDone');

    expect(readBackground(actor)).toEqual(['Wash, 20 min']);
    actor.stop();
  });

  it('returns the tasks in the order in which you ended their steps', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [
        toWashingTask(),
        toStepTask('Towels', [
          ['Dryer', 50, 'background'],
          ['Fold towels', 5],
        ]),
        toStepTask('Vacuum', [['Vacuum', 30]]),
      ],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    const [laundry, towels] = actor.getSnapshot().context.background;
    actor.send({ type: 'backgroundDone', id: towels?.id ?? '', stepIndex: 0 });
    await playUntil('09:11');
    actor.send({ type: 'backgroundDone', id: laundry?.id ?? '', stepIndex: 0 });

    await playUntil('09:35');
    const first = readCurrent(actor);
    await playUntil('09:40');

    expect(first).toBe('Housework: Fold towels, running');
    expect(readCurrent(actor)).toBe('Housework: Load dryer, running');
    actor.stop();
  });
});

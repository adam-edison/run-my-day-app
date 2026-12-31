import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  endByHand,
  openRunAt,
  playUntil,
  readBackground,
  readCurrent,
  readOpenedLines,
  startRoutine,
  toLaundry,
  toSoakTask,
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

describe('a step in the background that you skip', () => {
  it('leaves Wash and Laundry open, and plays Load dryer after Vacuum', async () => {
    const laundry = toWashingTask();
    const { actor, runLogApi, markStepDone } = await openRunAt('09:00', {
      Housework: [laundry, toStepTask('Vacuum', [['Vacuum', 40]])],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');

    endByHand(actor, 'backgroundSkipped');
    const afterSkip = [readCurrent(actor), ...readBackground(actor)];
    await playUntil('09:45');
    const afterVacuum = readCurrent(actor);
    await playUntil('09:51');

    const washId = laundry.steps[1]?.id;
    const saved = markStepDone.mock.calls.map(([request]) => request);
    expect(afterSkip).toEqual(['Housework: Vacuum, running']);
    expect(afterVacuum).toBe('Housework: Load dryer, running');
    expect(saved.map(({ stepId }) => stepId)).not.toContain(washId);
    expect(saved.at(-1)).toMatchObject({
      stepId: laundry.steps[2]?.id,
      run: { isLastOfStep: true, isLastOfTask: false },
    });
    expect(runLogApi.recordRunEnd.mock.calls[0]?.[0].stepRuns).toContainEqual(
      expect.objectContaining({ stepId: washId, outcome: 'skipped', realSeconds: 0 })
    );
    actor.stop();
  });

  it('shows Wash as skipped in the list of steps of the run', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toWashingTask(), toStepTask('Vacuum', [['Vacuum', 40]])],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');

    endByHand(actor, 'backgroundSkipped');

    expect(readOpenedLines(actor)).toContain('Wash, skipped');
    actor.stop();
  });

  it('shows Dry as skipped in Stretch, which played Load dryer of Housework', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toLaundry(), toStepTask('Vacuum', [['Vacuum', 10]])],
      Stretch: [
        toStepTask('Stretch', [
          ['Hamstrings', 45],
          ['Shoulders', 30],
        ]),
      ],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:06');
    await startRoutine(actor, 'Stretch');
    await playUntil('09:57');
    const beforeSkip = [readCurrent(actor), ...readBackground(actor)];

    endByHand(actor, 'backgroundSkipped');

    expect(beforeSkip).toEqual(['Stretch: Shoulders, running', 'Dry, 89 min']);
    expect(readOpenedLines(actor)).toContain('Dry, skipped');
    actor.stop();
  });

  it('starts Load dryer at once while Housework waits for Wash', async () => {
    const { actor } = await openRunAt('09:00', { Housework: [toWashingTask()] });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');

    endByHand(actor, 'backgroundSkipped');

    expect(readCurrent(actor)).toBe('Housework: Load dryer, running');
    actor.stop();
  });

  it('skips only the first loop of Soak, and keeps the step open after the second loop', async () => {
    const curtains = toSoakTask();
    const { actor, markStepDone } = await openRunAt('09:00', { Cooking: [curtains] });
    await startRoutine(actor, 'Cooking');
    await playUntil('09:04');

    endByHand(actor, 'backgroundSkipped');
    const secondLoop = readBackground(actor);
    await playUntil('09:15');

    expect(secondLoop).toEqual(['Soak, 10 min']);
    expect(markStepDone.mock.calls.map(([request]) => request)).toMatchObject([
      { stepId: curtains.steps[0]?.id, run: { isLastOfStep: false, isLastOfTask: false } },
    ]);
    actor.stop();
  });

  it('ends Wash as done at 09:50 when you skip it a minute after its time ran out', async () => {
    const laundry = toWashingTask();
    const { actor, runLogApi } = await openRunAt('09:00', { Housework: [laundry] });
    await startRoutine(actor, 'Housework');
    await playUntil('09:49');
    vi.setSystemTime(new Date('2026-12-16T09:51:00.000Z'));

    endByHand(actor, 'backgroundSkipped');
    await vi.advanceTimersByTimeAsync(6 * 60_000);

    expect(runLogApi.recordRunEnd.mock.calls[0]?.[0].stepRuns[1]).toMatchObject({
      stepId: laundry.steps[1]?.id,
      outcome: 'done',
      realSeconds: 2700,
    });
    actor.stop();
  });

  it('records the skip in a new run after you stopped the run of Dishwasher', async () => {
    const dishwasher = toStepTask('Dishwasher', [['Run it', 90, 'background']]);
    const { actor, runLogApi } = await openRunAt('19:00', {
      Evening: [dishwasher, toStepTask('Tidy', [['Wipe counters', 60]])],
    });
    await startRoutine(actor, 'Evening');
    await playUntil('19:10');
    actor.send({ type: 'stopConfirmed' });

    endByHand(actor, 'backgroundSkipped');
    await playUntil('19:11');

    expect(readOpenedLines(actor)).toEqual(['Dishwasher, skipped', 'Run it, skipped']);
    expect(runLogApi.recordRunEnd.mock.lastCall?.[0].stepRuns).toMatchObject([
      { stepId: dishwasher.steps[0]?.id, outcome: 'skipped' },
    ]);
    actor.stop();
  });

  it('plays Load dryer after the app closes and opens again, with Wash still skipped', async () => {
    const runStore = toRunStore();
    const routines = {
      Housework: [toWashingTask(), toStepTask('Vacuum', [['Vacuum', 30]])],
    };
    const { actor } = await openRunAt('09:00', routines, runStore);
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    endByHand(actor, 'backgroundSkipped');
    await playUntil('09:11');
    actor.send({ type: 'closed' });
    actor.stop();

    const { actor: reopened, markStepDone } = await openRunAt('09:12', routines, runStore);
    const lines = readOpenedLines(reopened);
    await playUntil('09:43');

    expect(lines).toContain('Wash, skipped');
    expect(markStepDone.mock.lastCall?.[0]).toMatchObject({
      stepId: routines.Housework[0]?.steps[2]?.id,
      run: { isLastOfTask: false },
    });
    reopened.stop();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRoutineRunState, toRunEnding } from '../../src/routine-run/routine-run';
import {
  endByHand,
  openRunAt,
  playUntil,
  readBackground,
  readCurrent,
  startByHand,
  startRoutine,
  toLaundry,
  toStepTask,
  toWashingTask,
} from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a task in the background after a stop', () => {
  it('plays Fold in Work after you stopped Housework at 10:00 while Dry was in the background', async () => {
    const { actor } = await openRunAt('09:57', {
      Housework: [
        toStepTask('Laundry', [
          ['Dry', 90, 'background'],
          ['Fold', 10],
        ]),
        toStepTask('Vacuum', [['Vacuum', 60]]),
      ],
      Work: [
        toStepTask('Report', [
          ['Draft', 95],
          ['Review', 20],
        ]),
      ],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('10:00');
    actor.send({ type: 'stopConfirmed' });
    await startRoutine(actor, 'Work');

    await playUntil('11:34');
    const beforeDraftEnds = readCurrent(actor);
    await playUntil('11:35');
    const fold = readCurrent(actor);
    await playUntil('11:45');
    const afterFold = readCurrent(actor);

    expect(beforeDraftEnds).toBe('Work: Draft, running');
    expect(fold).toBe('Work: Fold, running');
    expect(afterFold).toBe('Work: Review, running');
    actor.stop();
  });

  it('starts Fold at once under the name of Housework when nothing is running', async () => {
    const { actor, runLogApi } = await openRunAt('09:57', {
      Housework: [
        toStepTask('Laundry', [
          ['Dry', 90, 'background'],
          ['Fold', 10],
        ]),
        toStepTask('Vacuum', [['Vacuum', 60]]),
      ],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('10:00');
    actor.send({ type: 'stopConfirmed' });

    await playUntil('11:26');
    const before = readCurrent(actor);
    await playUntil('11:27');
    const fold = readCurrent(actor);
    await playUntil('11:37');
    const after = readCurrent(actor);

    expect(before).toBe('Housework: Vacuum, stopped');
    expect(fold).toBe('Housework: Fold, running');
    expect(after).toBe('Housework: nothing, complete');
    expect(runLogApi.recordRunStart.mock.calls.map(([start]) => start.startedAt)).toEqual([
      '2026-12-16T09:57:00.000Z',
      '2026-12-16T11:27:00.000Z',
    ]);
    actor.stop();
  });

  it('starts Housework again at 09:30 with Vacuum, and plays Load dryer when Vacuum ends after Wash', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [
        toLaundry(),
        toStepTask('Vacuum', [['Vacuum', 25]]),
        toStepTask('Dust', [['Dust', 15]]),
      ],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    actor.send({ type: 'stopConfirmed' });
    await playUntil('09:30');

    await startRoutine(actor, 'Housework');
    const again = [readCurrent(actor), ...readBackground(actor)];
    await playUntil('09:51');
    const afterWash = readCurrent(actor);
    await playUntil('09:55');
    const afterVacuum = readCurrent(actor);

    expect(again).toEqual(['Housework: Vacuum, running', 'Wash, 20 min']);
    expect(afterWash).toBe('Housework: Vacuum, running');
    expect(afterVacuum).toBe('Housework: Load dryer, running');
    actor.stop();
  });

  it('leaves Load dryer open and records Wash as done when you stop the run in which it returned', async () => {
    const laundry = toLaundry();
    const { actor, markStepDone, runLogApi } = await openRunAt('09:00', { Housework: [laundry] });
    await startRoutine(actor, 'Housework');
    await playUntil('09:52');

    actor.send({ type: 'stopConfirmed' });
    await playUntil('12:00');

    expect(readCurrent(actor)).toBe('Housework: Load dryer, stopped');
    expect(markStepDone.mock.calls.map(([request]) => request.stepId)).toEqual([
      laundry.steps[0]?.id,
      laundry.steps[1]?.id,
    ]);
    expect(runLogApi.recordRunEnd.mock.calls[0]?.[0].stepRuns).toMatchObject([
      { stepId: laundry.steps[0]?.id, outcome: 'done', realSeconds: 300 },
      { stepId: laundry.steps[1]?.id, outcome: 'done', realSeconds: 2700 },
      { stepId: laundry.steps[2]?.id, outcome: 'interrupted', realSeconds: 120 },
    ]);
    actor.stop();
  });

  it('ends Laundry as still open when you skipped Wash after you stopped it', async () => {
    const laundry = toWashingTask();
    const { actor } = await openRunAt('09:00', { Housework: [laundry] });
    await startByHand(actor, { type: 'task', id: laundry.id });
    await playUntil('09:10');
    actor.send({ type: 'stopConfirmed' });
    endByHand(actor, 'backgroundSkipped');
    await playUntil('09:16');

    const state = toRoutineRunState(actor.getSnapshot());

    expect(readCurrent(actor)).toBe('Laundry: nothing, complete');
    expect(toRunEnding(state)).toBe('ended');
    actor.stop();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  endByHand,
  openRunAt,
  playUntil,
  readBackground,
  readCurrent,
  startRoutine,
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

describe('what a run keeps of a step in the background that you mark done', () => {
  it('records the real time of Wash and the minute that you added', async () => {
    const laundry = toWashingTask();
    const { actor, runLogApi } = await openRunAt('09:00', { Housework: [laundry] });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    const [task] = actor.getSnapshot().context.background;
    actor.send({ type: 'backgroundExtended', id: task?.id ?? '', addedSeconds: 60 });
    await playUntil('09:50');
    await vi.advanceTimersByTimeAsync(30_000);

    endByHand(actor, 'backgroundDone');
    await playUntil('09:56');

    const washId = laundry.steps[1]?.id;
    const record = runLogApi.recordRunEnd.mock.calls[0]?.[0];
    expect(record?.stepRuns[1]).toMatchObject({
      stepId: washId,
      realSeconds: 2730,
      addedSeconds: 60,
    });
    expect(record?.extensions).toMatchObject([{ stepId: washId, addedSeconds: 60 }]);
    actor.stop();
  });

  it('changes nothing when the time of Wash has already run out', async () => {
    const { actor, markStepDone } = await openRunAt('09:00', {
      Housework: [toWashingTask(), toStepTask('Vacuum', [['Vacuum', 60]])],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    const [task] = actor.getSnapshot().context.background;
    await playUntil('09:51');
    const saveCount = markStepDone.mock.calls.length;

    actor.send({ type: 'backgroundDone', id: task?.id ?? '' });
    await playUntil('09:52');

    expect(markStepDone.mock.calls.length).toBe(saveCount);
    expect(readCurrent(actor)).toBe('Housework: Vacuum, running');
    actor.stop();
  });

  it('keeps Wash done after the app closes and opens again', async () => {
    const runStore = toRunStore();
    const routines = {
      Housework: [toWashingTask(), toStepTask('Vacuum', [['Vacuum', 30]])],
    };
    const { actor } = await openRunAt('09:00', routines, runStore);
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    endByHand(actor, 'backgroundDone');
    await playUntil('09:11');
    actor.send({ type: 'closed' });
    actor.stop();

    const { actor: reopened } = await openRunAt('09:12', routines, runStore);
    const afterOpening = [readCurrent(reopened), ...readBackground(reopened)];
    await playUntil('09:37');

    expect(afterOpening).toEqual(['Housework: Vacuum, running']);
    expect(readCurrent(reopened)).toBe('Housework: Load dryer, running');
    reopened.stop();
  });
});

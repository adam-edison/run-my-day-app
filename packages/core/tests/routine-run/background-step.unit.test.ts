import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  openRunAt,
  playUntil,
  readBackground,
  readCurrent,
  startRoutine,
  toLaundry,
  toStepTask,
} from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a background step in a run', () => {
  it('goes on with Wipe counters while Wash runs, and starts Load dryer at 09:52 when Wipe counters ends', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toLaundry(), toStepTask('Tidy', [['Wipe counters', 47]])],
    });
    await startRoutine(actor, 'Housework');

    await playUntil('09:05');
    const afterLoadWasher = [readCurrent(actor), ...readBackground(actor)];
    await playUntil('09:51');
    const afterWash = [readCurrent(actor), ...readBackground(actor)];
    await playUntil('09:52');
    const afterWipeCounters = [readCurrent(actor), ...readBackground(actor)];
    await playUntil('09:57');
    const afterLoadDryer = [readCurrent(actor), ...readBackground(actor)];

    expect(afterLoadWasher).toEqual(['Housework: Wipe counters, running', 'Wash, 45 min']);
    expect(afterWash).toEqual(['Housework: Wipe counters, running']);
    expect(afterWipeCounters).toEqual(['Housework: Load dryer, running']);
    expect(afterLoadDryer).toEqual(['Housework: nothing, waiting', 'Dry, 90 min']);
    actor.stop();
  });

  it('keeps Dry counting during a pause from 10:10 to 10:30', async () => {
    const { actor } = await openRunAt('09:52', {
      Housework: [
        toStepTask('Laundry', [
          ['Load dryer', 5],
          ['Dry', 90, 'background'],
          ['Fold', 10],
        ]),
        toStepTask('Garden', [['Water plants', 120]]),
      ],
    });
    await startRoutine(actor, 'Housework');

    await playUntil('10:10');
    actor.send({ type: 'paused' });
    await playUntil('10:30');
    const duringPause = [readCurrent(actor), ...readBackground(actor)];
    actor.send({ type: 'resumed' });
    await playUntil('11:27');
    const afterDry = readBackground(actor);

    expect(duringPause).toEqual(['Housework: Water plants, paused', 'Dry, 57 min']);
    expect(afterDry).toEqual([]);
    actor.stop();
  });

  it('brings Load dryer back only after you resume, when Wash ends during a pause', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toLaundry(), toStepTask('Vacuum', [['Vacuum', 10]])],
    });
    await startRoutine(actor, 'Housework');

    await playUntil('09:10');
    actor.send({ type: 'paused' });
    await playUntil('10:00');
    const duringPause = readCurrent(actor);
    actor.send({ type: 'resumed' });
    await playUntil('10:04');
    const afterResume = readCurrent(actor);
    await playUntil('10:05');
    const afterVacuum = readCurrent(actor);

    expect(duringPause).toBe('Housework: Vacuum, paused');
    expect(afterResume).toBe('Housework: Vacuum, running');
    expect(afterVacuum).toBe('Housework: Load dryer, running');
    actor.stop();
  });

  it('waits with nothing else left, and starts Load dryer at once when Wash ends', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toLaundry(), toStepTask('Vacuum', [['Vacuum', 20]])],
    });
    await startRoutine(actor, 'Housework');

    await playUntil('09:25');
    const waiting = readCurrent(actor);
    await playUntil('09:50');
    const back = readCurrent(actor);

    expect(waiting).toBe('Housework: nothing, waiting');
    expect(back).toBe('Housework: Load dryer, running');
    actor.stop();
  });

  it('marks Dishwasher done when the time of its last step runs out, and nothing comes back', async () => {
    const dishwasher = toStepTask('Dishwasher', [
      ['Load it', 10],
      ['Run it', 90, 'background'],
    ]);
    const { actor, markStepDone } = await openRunAt('19:00', { Evening: [dishwasher] });
    await startRoutine(actor, 'Evening');

    await playUntil('20:39');
    const before = readCurrent(actor);
    await playUntil('20:40');
    const after = readCurrent(actor);

    expect(before).toBe('Evening: nothing, waiting');
    expect(after).toBe('Evening: nothing, complete');
    expect(markStepDone).toHaveBeenLastCalledWith(
      {
        id: dishwasher.id,
        stepId: dishwasher.steps[1]?.id,
        timeSpentSeconds: 90 * 60,
        run: {
          completionCount: 0,
          roundCount: 1,
          loopCount: 1,
          isLastOfStep: true,
          isLastOfTask: true,
        },
      },
      expect.any(AbortSignal)
    );
    actor.stop();
  });
});

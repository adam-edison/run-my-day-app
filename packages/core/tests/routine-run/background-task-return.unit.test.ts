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
import { readRunList } from '../_fixtures/routine-run/run-list';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a task that returns from the background', () => {
  it('returns Laundry into Stretch at 09:52 while Housework is paused, and Stretch goes on after Load dryer', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toLaundry(), toStepTask('Vacuum', [['Vacuum', 60]])],
      Stretch: [
        toStepTask('Stretch', [
          ['Hamstrings', 22],
          ['Shoulders', 10],
        ]),
      ],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:30');
    await startRoutine(actor, 'Stretch');

    await playUntil('09:51');
    const beforeReturn = readRunList(actor);
    await playUntil('09:52');
    const loadDryer = readCurrent(actor);
    await playUntil('09:57');
    const afterLoadDryer = [readCurrent(actor), ...readBackground(actor)];

    expect(beforeReturn).toMatchObject({ shown: 'Stretch', waiting: ['Housework'] });
    expect(loadDryer).toBe('Stretch: Load dryer, running');
    expect(afterLoadDryer).toEqual(['Stretch: Shoulders, running', 'Dry, 90 min']);
    actor.stop();
  });

  it('ends waiting Housework when Fold is done in Stretch', async () => {
    const { actor, runLogApi } = await openRunAt('10:00', {
      Housework: [
        toStepTask('Laundry', [
          ['Dry', 30, 'background'],
          ['Fold', 10],
        ]),
      ],
      Stretch: [
        toStepTask('Stretch', [
          ['Hamstrings', 25],
          ['Shoulders', 10],
        ]),
      ],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('10:10');
    await startRoutine(actor, 'Stretch');

    await playUntil('10:35');
    const fold = readCurrent(actor);
    const endsBefore = runLogApi.recordRunEnd.mock.calls.length;
    await playUntil('10:45');
    const afterFold = readCurrent(actor);

    expect(fold).toBe('Stretch: Fold, running');
    expect(endsBefore).toBe(0);
    expect(afterFold).toBe('Stretch: Shoulders, running');
    expect(runLogApi.recordRunEnd).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ routineName: 'Housework', outcome: 'complete' })
    );
    actor.stop();
  });

  it('returns Fold into Work when you switch from Stretch to Work before the step of Stretch ends', async () => {
    const { actor } = await openRunAt('10:00', {
      Housework: [
        toStepTask('Laundry', [
          ['Dry', 30, 'background'],
          ['Fold', 10],
        ]),
      ],
      Stretch: [toStepTask('Stretch', [['Hamstrings', 40]])],
      Work: [
        toStepTask('Report', [
          ['Draft', 15],
          ['Review', 20],
        ]),
      ],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('10:10');
    await startRoutine(actor, 'Stretch');
    await playUntil('10:32');

    await startRoutine(actor, 'Work');
    await playUntil('10:47');
    const fold = readCurrent(actor);
    await playUntil('10:57');
    const afterFold = readCurrent(actor);

    expect(fold).toBe('Work: Fold, running');
    expect(afterFold).toBe('Work: Review, running');
    actor.stop();
  });

  it('plays Fold and then Carve at 10:33, when Dry ends at 10:30 and Roast at 10:31', async () => {
    const { actor } = await openRunAt('10:00', {
      Housework: [
        toStepTask('Dinner', [
          ['Roast', 31, 'background'],
          ['Carve', 20],
        ]),
        toStepTask('Laundry', [
          ['Dry', 30, 'background'],
          ['Fold', 10],
        ]),
        toStepTask('Tidy', [
          ['Wipe counters', 33],
          ['Sweep', 5],
        ]),
      ],
    });
    await startRoutine(actor, 'Housework');

    await playUntil('10:33');
    const first = readCurrent(actor);
    await playUntil('10:43');
    const second = readCurrent(actor);
    await playUntil('11:03');
    const third = readCurrent(actor);

    expect([first, second, third]).toEqual([
      'Housework: Fold, running',
      'Housework: Carve, running',
      'Housework: Sweep, running',
    ]);
    actor.stop();
  });

  it('plays Bake before Fold, as in the routine, when Rise and Dry end at the same moment', async () => {
    const { actor } = await openRunAt('10:00', {
      Housework: [
        toStepTask('Bread', [
          ['Rise', 30, 'background'],
          ['Bake', 20],
        ]),
        toStepTask('Laundry', [
          ['Dry', 30, 'background'],
          ['Fold', 10],
        ]),
        toStepTask('Tidy', [['Wipe counters', 40]]),
      ],
    });
    await startRoutine(actor, 'Housework');

    await playUntil('10:40');
    const first = readCurrent(actor);
    await playUntil('11:00');
    const second = readCurrent(actor);

    expect([first, second]).toEqual(['Housework: Bake, running', 'Housework: Fold, running']);
    actor.stop();
  });
});

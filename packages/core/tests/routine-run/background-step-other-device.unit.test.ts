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
} from '../_fixtures/routine-run/background-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a run with a background step while another device changes the task', () => {
  it('still sends Wash to the background after the setting is turned off during the run', async () => {
    const routines = { Housework: [toLaundry(), toStepTask('Vacuum', [['Vacuum', 20]])] };
    const { actor } = await openRunAt('09:00', routines);
    await startRoutine(actor, 'Housework');

    routines.Housework = [
      toStepTask('Laundry', [
        ['Load washer', 5],
        ['Wash', 45],
      ]),
    ];
    await playUntil('09:06');

    expect(readCurrent(actor)).toBe('Housework: Vacuum, running');
    expect(readBackground(actor)).toEqual(['Wash, 44 min']);
    actor.stop();
  });

  it('says that Wash was not saved when Laundry was archived while Wash was in the background', async () => {
    const { actor, markStepDone } = await openRunAt('09:00', {
      Housework: [
        toStepTask('Laundry', [
          ['Wash', 45, 'background'],
          ['Load dryer', 5],
        ]),
        toStepTask('Vacuum', [['Vacuum', 60]]),
      ],
    });
    markStepDone.mockResolvedValue({ type: 'rejected', rejection: 'taskLocked' });
    await startRoutine(actor, 'Housework');

    await playUntil('09:46');

    expect(readCurrent(actor)).toBe('Housework: Vacuum, running');
    expect(toRoutineRunState(actor.getSnapshot()).notes).toEqual([
      { stepTitle: 'Wash', reason: 'taskEnded' },
    ]);
    actor.stop();
  });
});

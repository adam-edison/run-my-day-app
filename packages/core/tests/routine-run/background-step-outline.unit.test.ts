import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  toRoutineRunState,
  toRunEndText,
  toRunOutline,
  toRunPositionText,
} from '../../src/routine-run/routine-run';
import {
  openRunAt,
  playUntil,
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

describe('the steps and the end time of a run with a background step', () => {
  it('lists Wash in the background under Laundry, and Load dryer still to come', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [toLaundry(), toStepTask('Tidy', [['Wipe counters', 60]])],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');

    const state = toRoutineRunState(actor.getSnapshot());
    const lines = toRunOutline(state, new Set()).map(line => `${line.name}, ${line.phase}`);

    expect(toRunPositionText(state)).toBe('Step 3 of 6');
    expect(lines).toEqual([
      'Laundry, left',
      'Load washer, done',
      'Wash, background',
      'Load dryer, left',
      'Dry, left',
      'Fold, left',
      'Tidy, left',
      'Wipe counters, current',
    ]);
    actor.stop();
  });

  it('lists each step once with its own key after Load dryer returns between two steps of Tidy', async () => {
    const { actor } = await openRunAt('09:00', {
      Housework: [
        toLaundry(),
        toStepTask('Tidy', [
          ['Wipe counters', 47],
          ['Sweep', 5],
        ]),
      ],
    });
    await startRoutine(actor, 'Housework');
    await playUntil('09:53');

    const lines = toRunOutline(toRoutineRunState(actor.getSnapshot()), new Set());
    const keys = new Set(lines.map(line => line.key));

    expect(lines.map(line => `${line.name}, ${line.phase}`)).toEqual([
      'Laundry, done',
      'Tidy, done',
      'Laundry, left',
      'Load dryer, current',
      'Dry, left',
      'Fold, left',
      'Tidy, left',
    ]);
    expect(keys.size).toBe(lines.length);
    actor.stop();
  });

  it('counts the wait for Wash and Dry in the end time of the run', async () => {
    const { actor } = await openRunAt('14:00', {
      Housework: [toLaundry(), toStepTask('Vacuum', [['Vacuum', 20]])],
    });
    await startRoutine(actor, 'Housework');

    const atStart = toRunEndText(toRoutineRunState(actor.getSnapshot()), Date.now());
    await playUntil('14:30');
    const whileWaiting = toRunEndText(toRoutineRunState(actor.getSnapshot()), Date.now());

    expect([atStart, whileWaiting]).toEqual(['11:35', '11:35']);
    actor.stop();
  });
});

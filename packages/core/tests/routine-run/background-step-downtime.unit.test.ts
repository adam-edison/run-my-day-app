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
import { toRunStore } from '../_fixtures/routine-run/routine-run';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a background step while the app is closed', () => {
  it('ends Wash at 09:50 with the app closed from 09:20 to 10:10, and Load dryer comes after Vacuum', async () => {
    const runStore = toRunStore();
    const routines = { Housework: [toLaundry(), toStepTask('Vacuum', [['Vacuum', 20]])] };
    const { actor } = await openRunAt('09:00', routines, runStore);
    await startRoutine(actor, 'Housework');
    await playUntil('09:20');
    actor.send({ type: 'closed' });
    actor.stop();

    const { actor: reopened } = await openRunAt('10:10', routines, runStore);
    const opened = [readCurrent(reopened), ...readBackground(reopened)];
    await playUntil('10:15');
    const afterVacuum = readCurrent(reopened);

    expect(opened).toEqual(['Housework: Vacuum, running']);
    expect(afterVacuum).toBe('Housework: Load dryer, running');
    reopened.stop();
  });

  it('shows 20 min left of Wash when the app opens again at 09:30', async () => {
    const runStore = toRunStore();
    const routines = { Housework: [toLaundry()] };
    const { actor } = await openRunAt('09:00', routines, runStore);
    await startRoutine(actor, 'Housework');
    await playUntil('09:10');
    actor.send({ type: 'closed' });
    actor.stop();

    const { actor: reopened } = await openRunAt('09:30', routines, runStore);
    const opened = [readCurrent(reopened), ...readBackground(reopened)];
    await playUntil('09:50');
    const back = readCurrent(reopened);

    expect(opened).toEqual(['Housework: nothing, waiting', 'Wash, 20 min']);
    expect(back).toBe('Housework: Load dryer, running');
    reopened.stop();
  });
});

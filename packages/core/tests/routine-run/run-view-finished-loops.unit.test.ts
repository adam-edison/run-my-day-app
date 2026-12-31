import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toView } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import { toTabata } from '../_fixtures/routine-run/tabata';
import {
  readPlan,
  startViewRun,
  taggedCleaning,
  toErrand,
} from '../_fixtures/routine-run/view-run';

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-14T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a task with no loops left in a routine with a view', () => {
  it('completes Tabata once, as an entry of the routine', async () => {
    const tabata = toTabata(2, { work: 2, rest: 2 });
    const finished = { ...tabata, steps: tabata.steps.filter(step => step.groupId !== null) };
    const makeBed = toStepTask('Make bed', [['Make bed', 5]]);
    const view = toView('Errands view', { filter: taggedCleaning });
    const data = { tasks: [finished, makeBed] };

    const day = await startViewRun([finished, makeBed, view], data);
    await vi.advanceTimersByTimeAsync(0);
    await day.change({ tasks: [...day.lists.tasks, toErrand('Buy milk')] });

    expect(readPlan(day)).toEqual(['Make bed', 'Buy milk']);
    expect(day.readTask('Tabata')).toMatchObject({ status: 'done', completionCount: 1 });
    day.close();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleaningTagId, toView } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import { toTabata } from '../_fixtures/routine-run/tabata';
import {
  changeTasks,
  readPlan,
  startViewRun,
  taggedCleaning,
  toErrand,
  type ViewRunData,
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
    const data: ViewRunData = { tasks: [finished, makeBed] };

    const { actor, markStepDone } = await startViewRun([finished, makeBed, view], data);
    await changeTasks(actor, data, [...data.tasks, toErrand('Buy milk')]);

    expect(readPlan(actor)).toEqual(['Make bed', 'Buy milk']);
    expect(markStepDone.mock.calls.map(([{ id, run }]) => [id, run?.isLastOfTask])).toEqual([
      [finished.id, false],
      [finished.id, true],
    ]);
    actor.stop();
  });

  it.each([
    [2, 2],
    [1, 0],
  ])(
    'with a limit of %i tasks, saves %i steps of Tabata, which the view sorts third',
    async (count, saveCount) => {
      const tabata = { ...toTabata(2, { work: 2, rest: 2 }), tagIds: [cleaningTagId] };
      const finished = { ...tabata, steps: tabata.steps.filter(step => step.groupId !== null) };
      const tasks = [toErrand('Buy milk'), toErrand('Call bank'), finished];
      const view = toView('Errands view', {
        filter: taggedCleaning,
        limit: { unit: 'tasks', count },
      });

      const { actor, markStepDone } = await startViewRun([view], { tasks });

      expect(markStepDone).toHaveBeenCalledTimes(saveCount);
      actor.stop();
    }
  );
});

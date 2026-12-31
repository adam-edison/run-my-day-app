import { describe, expect, it } from 'vitest';

import { listTooLongSteps, toFittingLimit } from '../../src/task-view/task-view-limit.helpers';
import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import { toFilter, toView } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import { toTabata } from '../_fixtures/routine-run/tabata';
import { toNewYorkContext, toTimedTask, toTitles } from '../_fixtures/task-view/view-tasks';

const context = toNewYorkContext('2026-12-16T15:00:00.000Z');

const cleanDishwasher = toStepTask('Clean dishwasher', [
  ['Empty filter', 5],
  ['Run the cleaner', 15],
  ['Wipe door', 3],
]);

const kitchenCare = [cleanDishwasher, toTimedTask('Mop', 20), toTimedTask('Water herbs', 5)];

describe('a step that is longer than the limit', () => {
  it('keeps Mop of 20 minutes in the Kitchen care view with a limit of 24 minutes', () => {
    const view = toView('Kitchen care view', { limit: { unit: 'minutes', count: 24 } });

    const shown = toTaskViewTasks(view, kitchenCare, context);

    expect(toTitles(shown)).toEqual(['Clean dishwasher', 'Mop']);
  });

  it('ends the list after Clean dishwasher of 23 minutes with a limit of 10 minutes', () => {
    const view = toView('Kitchen care view', { limit: { unit: 'minutes', count: 10 } });

    expect(toTitles(toTaskViewTasks(view, kitchenCare, context))).toEqual(['Clean dishwasher']);
  });

  it('is Run the cleaner and Mop with a limit of 10 minutes', () => {
    const tooLong = kitchenCare.flatMap(task =>
      listTooLongSteps(task, { unit: 'minutes', count: 10 })
    );

    expect(tooLong).toMatchObject([
      { stepTitle: 'Run the cleaner', estimateSeconds: 900 },
      { stepTitle: 'Mop', estimateSeconds: 1200 },
    ]);
  });

  it('raises the limit to 23 minutes, so that Clean dishwasher and Mop fit', () => {
    const [dishwasher, mop] = kitchenCare;

    expect(toFittingLimit([dishwasher!, mop!])).toEqual({ unit: 'minutes', count: 23 });
  });

  it('raises the limit to 2 minutes for a task of 61 seconds', () => {
    const mop = toTimedTask('Mop', 1);
    const steps = mop.steps.map(step => ({ ...step, estimateSeconds: 61 }));

    expect(toFittingLimit([{ ...mop, steps }])).toEqual({ unit: 'minutes', count: 2 });
  });

  it('is not Run the cleaner once that step is done', () => {
    const [filter, cleaner, door] = cleanDishwasher.steps;
    const steps = [filter!, { ...cleaner!, status: 'done' as const }, door!];

    expect(listTooLongSteps({ ...cleanDishwasher, steps }, { unit: 'minutes', count: 10 })).toEqual(
      []
    );
  });

  it('is not Run the cleaner of 15 minutes when an earlier run played 10 of its minutes', () => {
    const [filter, cleaner, door] = cleanDishwasher.steps;
    const stopped = { ...cleaner!, status: 'interrupted' as const, elapsedSeconds: 600 };
    const steps = [filter!, stopped, door!];

    expect(listTooLongSteps({ ...cleanDishwasher, steps }, { unit: 'minutes', count: 10 })).toEqual(
      []
    );
  });

  it('does not exist in the Canceled task Mop, which the list leaves out so that Water herbs shows', () => {
    const mop = { ...toTimedTask('Mop', 20), status: 'canceled' as const };
    const filter = toFilter({
      property: 'status',
      operator: 'isAnyOf',
      value: ['canceled', 'ready'],
    });
    const limit = { unit: 'minutes' as const, count: 10 };
    const view = toView('Kitchen care view', { filter, limit });

    const shown = toTaskViewTasks(view, [mop, toTimedTask('Water herbs', 5)], context);

    expect(listTooLongSteps(mop, limit)).toEqual([]);
    expect(toTitles(shown)).toEqual(['Water herbs']);
  });

  it('does not exist for Wash of 45 minutes, which runs in the background', () => {
    const laundry = toStepTask('Laundry', [['Wash', 45, 'background']]);

    expect(listTooLongSteps(laundry, { unit: 'minutes', count: 10 })).toEqual([]);
  });

  it('is the group step Work of 6 minutes once, although its group has 3 rounds', () => {
    const tabata = toTabata(3, { work: 0, rest: 0 });
    const steps = tabata.steps.map(step =>
      step.title === 'Work' ? { ...step, estimateSeconds: 360 } : step
    );

    const tooLong = listTooLongSteps({ ...tabata, steps }, { unit: 'minutes', count: 5 });

    expect(tooLong.map(step => step.stepTitle)).toEqual(['Work']);
  });

  it.each([null, { unit: 'tasks' as const, count: 1 }, { unit: 'minutes' as const, count: 10 }])(
    'does not exist for Buy milk of 10 minutes with the limit %j',
    limit => {
      expect(listTooLongSteps(toTimedTask('Buy milk', 10), limit)).toEqual([]);
    }
  );
});

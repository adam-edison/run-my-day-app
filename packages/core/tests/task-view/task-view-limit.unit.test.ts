import { describe, expect, it } from 'vitest';

import {
  createTaskViewRequestSchema,
  updateTaskViewRequestSchema,
} from '../../src/task-view/task-view.domain';
import {
  listTooLongSteps,
  toFittingLimit,
  toLimitText,
} from '../../src/task-view/task-view-limit.helpers';
import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import { toFilter, toView } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import { toTabata } from '../_fixtures/routine-run/tabata';
import { toWeeklyTask } from '../_fixtures/routine-run/view-run';
import {
  toNewYorkContext,
  toTimedTask,
  toTitles,
  toViewTask,
} from '../_fixtures/task-view/view-tasks';

const context = toNewYorkContext('2026-12-16T15:00:00.000Z');

const errands = [
  toTimedTask('Buy milk', 10),
  toTimedTask('Call bank', 5),
  toTimedTask('Post letter', 15),
  toTimedTask('Return book', 5),
];

const cleanDishwasher = toStepTask('Clean dishwasher', [
  ['Empty filter', 5],
  ['Run the cleaner', 15],
  ['Wipe door', 3],
]);

const kitchenCare = [cleanDishwasher, toTimedTask('Mop', 20), toTimedTask('Water herbs', 5)];

describe('the limit of a task view', () => {
  it.each([
    [{ unit: 'tasks' as const, count: 2 }, ['Buy milk', 'Call bank']],
    [{ unit: 'minutes' as const, count: 20 }, ['Buy milk', 'Call bank', 'Post letter']],
    [{ unit: 'minutes' as const, count: 5 }, ['Buy milk']],
    [null, ['Buy milk', 'Call bank', 'Post letter', 'Return book']],
  ])('shows the Errands view with the limit %j as %j', (limit, titles) => {
    const view = toView('Errands view', { limit });

    expect(toTitles(toTaskViewTasks(view, errands, context))).toEqual(titles);
  });

  it('counts Vacuum on Monday with a limit of 1 task, and not Dust, which repeats on Tuesday', () => {
    const dust = toWeeklyTask('Dust', 'tuesday', '2026-12-15');
    const vacuum = toWeeklyTask('Vacuum', 'monday', '2026-12-14');
    const view = toView('Cleaning view', { limit: { unit: 'tasks', count: 1 } });
    const monday = toNewYorkContext('2026-12-14T15:00:00.000Z');

    expect(toTitles(toTaskViewTasks(view, [dust, vacuum], monday))).toEqual(['Vacuum']);
  });

  it('has Dust and Sweep in the morning with 15 minutes, and only Sweep in the evening once Dust is done', () => {
    const dust = toTimedTask('Dust', 10);
    const sweep = toTimedTask('Sweep', 10);
    const view = toView('Chores view', { limit: { unit: 'minutes', count: 15 } });
    const evening = [{ ...dust, status: 'done' as const }, sweep];

    expect(toTitles(toTaskViewTasks(view, [dust, sweep], context))).toEqual(['Dust', 'Sweep']);
    expect(toTitles(toTaskViewTasks(view, evening, context))).toEqual(['Sweep']);
  });

  it('shows Call bank and Post letter once Buy milk is complete', () => {
    const [milk, ...others] = errands;
    const tasks = [{ ...milk!, status: 'done' as const }, ...others];
    const view = toView('Errands view', { limit: { unit: 'tasks', count: 2 } });

    expect(toTitles(toTaskViewTasks(view, tasks, context))).toEqual(['Call bank', 'Post letter']);
  });

  it('counts the 3 loops of Wash dishes and the 2 rounds of Stretch toward a limit of minutes', () => {
    const wash = toViewTask({ title: 'Wash dishes' });
    const dishes = { ...wash, steps: wash.steps.map(step => ({ ...step, loopCount: 3 })) };
    const stretch = toViewTask({
      title: 'Stretch',
      groups: [{ id: 'round', name: 'Round', loopCount: 2, position: 0 }],
    });
    const legs = {
      ...stretch,
      steps: stretch.steps.map(step => ({ ...step, groupId: 'round' })),
    };
    const read = toViewTask({ title: 'Read' });
    const sorts = [{ property: 'manual' as const, direction: 'ascending' as const }];
    const manualOrder = [dishes.id, legs.id, read.id];
    const evening = toView('Evening view', {
      sorts,
      manualOrder,
      limit: { unit: 'minutes', count: 25 },
    });
    const shorter = { ...evening, limit: { unit: 'minutes' as const, count: 15 } };
    const tasks = [dishes, legs, read];

    expect(toTitles(toTaskViewTasks(evening, tasks, context))).toEqual(['Wash dishes', 'Stretch']);
    expect(toTitles(toTaskViewTasks(shorter, tasks, context))).toEqual(['Wash dishes']);
  });

  it('shows only Write report of 100 minutes with a limit of 60 minutes, because it uses all of them', () => {
    const write = toStepTask('Write report', [
      ['Outline', 25],
      ['Draft', 25],
      ['Revise', 25],
      ['Send', 25],
    ]);
    const sorts = [{ property: 'title' as const, direction: 'descending' as const }];
    const view = toView('Deep work view', { sorts, limit: { unit: 'minutes', count: 60 } });
    const tasks = [write, toTimedTask('Plan week', 10)];

    expect(toTitles(toTaskViewTasks(view, tasks, context))).toEqual(['Write report']);
  });

  it('shows Laundry with a limit of 10 minutes, because Wash runs 45 minutes in the background', () => {
    const laundry = toStepTask('Laundry', [
      ['Wash', 45, 'background'],
      ['Load dryer', 5],
    ]);
    const view = toView('Housework view', { limit: { unit: 'minutes', count: 10 } });

    expect(toTitles(toTaskViewTasks(view, [laundry], context))).toEqual(['Laundry']);
  });
});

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

  it('is Run the cleaner and Mop with a limit of 10 minutes, and 20 minutes fit both', () => {
    const tooLong = kitchenCare.flatMap(task =>
      listTooLongSteps(task, { unit: 'minutes', count: 10 })
    );

    expect(tooLong).toMatchObject([
      { stepTitle: 'Run the cleaner', estimateSeconds: 900, limitSeconds: 600 },
      { stepTitle: 'Mop', estimateSeconds: 1200, limitSeconds: 600 },
    ]);
    expect(toFittingLimit(tooLong)).toEqual({ unit: 'minutes', count: 20 });
  });

  it('raises the limit to 2 minutes for a step of 61 seconds', () => {
    const mop = toTimedTask('Mop', 1);
    const steps = mop.steps.map(step => ({ ...step, estimateSeconds: 61 }));

    const tooLong = listTooLongSteps({ ...mop, steps }, { unit: 'minutes', count: 1 });

    expect(toFittingLimit(tooLong)).toEqual({ unit: 'minutes', count: 2 });
  });

  it('is not Run the cleaner once that step is done', () => {
    const [filter, cleaner, door] = cleanDishwasher.steps;
    const steps = [filter!, { ...cleaner!, status: 'done' as const }, door!];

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

describe('the text of a limit', () => {
  it.each([
    [{ unit: 'tasks' as const, count: 1 }, '1 task'],
    [{ unit: 'tasks' as const, count: 4 }, '4 tasks'],
    [{ unit: 'minutes' as const, count: 20 }, '20 min'],
  ])('names %j as "%s"', (limit, text) => {
    expect(toLimitText(limit)).toBe(text);
  });
});

describe('the limit in a request', () => {
  it.each([0, -1, 1.5])('refuses a limit of %s tasks', count => {
    const { id, filter, sorts } = toView('Errands view');
    const request = { id, filter, sorts, limit: { unit: 'tasks', count } };

    expect(updateTaskViewRequestSchema.safeParse(request).success).toBe(false);
  });

  it('refuses a limit of 3 steps', () => {
    const { id, filter, sorts } = toView('Errands view');
    const request = { id, filter, sorts, limit: { unit: 'steps', count: 3 } };

    expect(updateTaskViewRequestSchema.safeParse(request).success).toBe(false);
  });

  it('gives a new view no limit when the request has none', () => {
    const { name, filter, sorts } = toView('Errands view');

    expect(createTaskViewRequestSchema.parse({ name, filter, sorts }).limit).toBeNull();
  });
});

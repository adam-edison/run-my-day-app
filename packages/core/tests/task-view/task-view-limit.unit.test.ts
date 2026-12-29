import { describe, expect, it } from 'vitest';

import {
  createTaskViewRequestSchema,
  updateTaskViewRequestSchema,
} from '../../src/task-view/task-view.domain';
import { toLimitText } from '../../src/task-view/task-view-limit.helpers';
import { toTaskViewTasks } from '../../src/task-view/task-view-tasks.helpers';
import { toFilter, toView } from '../_fixtures/routine/routine-views';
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

describe('the limit of a task view', () => {
  it.each([
    [{ unit: 'tasks' as const, count: 2 }, ['Buy milk', 'Call bank']],
    [{ unit: 'minutes' as const, count: 20 }, ['Buy milk', 'Call bank']],
    [{ unit: 'minutes' as const, count: 5 }, []],
    [null, ['Buy milk', 'Call bank', 'Post letter', 'Return book']],
  ])('shows the Errands view with the limit %j as %j', (limit, titles) => {
    const view = toView('Errands view', { limit });

    expect(toTitles(toTaskViewTasks(view, errands, context))).toEqual(titles);
  });

  it('shows Dust on Monday with a limit of 1 task, although Dust repeats on Tuesday', () => {
    const dust = toWeeklyTask('Dust', 'tuesday', '2026-12-15');
    const vacuum = toWeeklyTask('Vacuum', 'monday', '2026-12-14');
    const view = toView('Cleaning view', { limit: { unit: 'tasks', count: 1 } });
    const monday = toNewYorkContext('2026-12-14T15:00:00.000Z');

    expect(toTitles(toTaskViewTasks(view, [dust, vacuum], monday))).toEqual(['Dust']);
  });

  it('shows Call bank and Post letter once Buy milk is complete, when the filter leaves out Done', () => {
    const [milk, ...others] = errands;
    const tasks = [{ ...milk!, status: 'done' as const }, ...others];
    const filter = toFilter({ property: 'status', operator: 'isNoneOf', value: ['done'] });
    const view = toView('Errands view', { filter, limit: { unit: 'tasks', count: 2 } });

    expect(toTitles(toTaskViewTasks(view, tasks, context))).toEqual(['Call bank', 'Post letter']);
  });

  it('counts the Done task Buy milk toward a limit of 2 tasks when the filter has no status', () => {
    const [milk, ...others] = errands;
    const tasks = [{ ...milk!, status: 'done' as const }, ...others];
    const view = toView('Errands view', { limit: { unit: 'tasks', count: 2 } });

    expect(toTitles(toTaskViewTasks(view, tasks, context))).toEqual(['Buy milk', 'Call bank']);
  });

  it('counts each of the 3 loops of Wash dishes and each of the 2 rounds of Stretch as a step', () => {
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
    const fiveSteps = toView('Evening view', {
      sorts,
      manualOrder,
      limit: { unit: 'steps', count: 5 },
    });
    const fourSteps = { ...fiveSteps, limit: { unit: 'steps' as const, count: 4 } };
    const tasks = [dishes, legs, read];

    expect(toTitles(toTaskViewTasks(fiveSteps, tasks, context))).toEqual([
      'Wash dishes',
      'Stretch',
    ]);
    expect(toTitles(toTaskViewTasks(fourSteps, tasks, context))).toEqual(['Wash dishes']);
  });
});

describe('the text of a limit', () => {
  it.each([
    [{ unit: 'tasks' as const, count: 1 }, '1 task'],
    [{ unit: 'tasks' as const, count: 4 }, '4 tasks'],
    [{ unit: 'steps' as const, count: 1 }, '1 step'],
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

  it('gives a new view no limit when the request has none', () => {
    const { name, filter, sorts } = toView('Errands view');

    expect(createTaskViewRequestSchema.parse({ name, filter, sorts }).limit).toBeNull();
  });
});

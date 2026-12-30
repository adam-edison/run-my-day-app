import { describe, expect, it } from 'vitest';

import {
  createTaskViewRequestSchema,
  updateTaskViewRequestSchema,
} from '../../src/task-view/task-view.domain';
import { listTooLongSteps, toLimitText } from '../../src/task-view/task-view-limit.helpers';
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

  it('shows Write report with a limit of 60 minutes, because its next step fits, and ends there', () => {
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
  it('is the next step Draft of 40 minutes with a limit of 30 minutes, because Outline is done', () => {
    const write = toStepTask('Write report', [
      ['Outline', 10],
      ['Draft', 40],
    ]);
    const [outline, draft] = write.steps;
    const started = { ...write, steps: [{ ...outline!, status: 'done' as const }, draft!] };

    expect(listTooLongSteps(started, { unit: 'minutes', count: 30 })).toEqual([
      {
        taskTitle: 'Write report',
        stepTitle: 'Draft',
        estimateSeconds: 2400,
        limitSeconds: 1800,
      },
    ]);
  });

  it('is Rest of 6 minutes when Work has finished one round more than Rest', () => {
    const tabata = toTabata(3, { work: 1, rest: 0 });
    const steps = tabata.steps.map(step =>
      step.title === 'Rest' ? { ...step, estimateSeconds: 360 } : step
    );

    const tooLong = listTooLongSteps({ ...tabata, steps }, { unit: 'minutes', count: 5 });

    expect(tooLong.map(step => step.stepTitle)).toEqual(['Rest']);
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

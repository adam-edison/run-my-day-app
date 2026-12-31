import { describe, expect, it } from 'vitest';

import {
  toLimitedTaskSeconds,
  toLimitParts,
  toLimitUse,
} from '../../src/task-view/limit-parts.helpers';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import { toPushUpWorkout } from '../_fixtures/task/push-up-workout';
import { toWeeklyTask } from '../_fixtures/routine-run/view-run';
import { toTimedTask, toTitles } from '../_fixtures/task-view/view-tasks';
import { toZoneMoment } from '../_fixtures/task/zone-moment';

const moment = {
  ...toZoneMoment('America/New_York', '2026-12-14T14:00:00.000Z'),
  today: '2026-12-14',
};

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

const writeReport = toStepTask('Write report', [
  ['Outline', 25],
  ['Draft', 25],
  ['Revise', 25],
  ['Send', 25],
]);

describe('the tasks within and after the limit of a view', () => {
  it('are Buy milk and Call bank, then Post letter and Return book, when 2 are within the limit', () => {
    const limit = { unit: 'minutes' as const, count: 20 };

    const { within, after } = toLimitParts({ tasks: errands, limit, withinCount: 2, moment });

    expect(toTitles(within)).toEqual(['Buy milk', 'Call bank']);
    expect(toTitles(after)).toEqual(['Post letter', 'Return book']);
  });

  it('are Clean dishwasher, then Water herbs, and never Mop, whose only step is too long', () => {
    const limit = { unit: 'minutes' as const, count: 10 };

    const { within, after } = toLimitParts({ tasks: kitchenCare, limit, withinCount: 1, moment });

    expect(toTitles(within)).toEqual(['Clean dishwasher']);
    expect(toTitles(after)).toEqual(['Water herbs']);
  });

  it('are Water herbs, then the Done task Mop, although Mop comes first in the sort', () => {
    const mop = { ...toTimedTask('Mop', 20), status: 'done' as const };
    const tasks = [mop, toTimedTask('Water herbs', 5)];
    const limit = { unit: 'minutes' as const, count: 10 };

    const { within, after } = toLimitParts({ tasks, limit, withinCount: 1, moment });

    expect(toTitles(within)).toEqual(['Water herbs']);
    expect(toTitles(after)).toEqual(['Mop']);
  });

  it('are Dust and Sweep on Monday, with Vacuum of Tuesday as not due yet', () => {
    const dust = toWeeklyTask('Dust', 'monday', '2026-12-14');
    const sweep = toWeeklyTask('Sweep', 'monday', '2026-12-14');
    const vacuum = toWeeklyTask('Vacuum', 'tuesday', '2026-12-15');
    const tasks = [vacuum, dust, sweep];
    const limit = { unit: 'tasks' as const, count: 1 };

    const { within, after, notDue } = toLimitParts({ tasks, limit, withinCount: 1, moment });

    expect(toTitles(within)).toEqual(['Dust']);
    expect(toTitles(after)).toEqual(['Sweep']);
    expect(toTitles(notDue)).toEqual(['Vacuum']);
  });

  it('are Call Tokyo office on Monday in New York, when it is already Tuesday in Tokyo', () => {
    const callOffice = {
      ...toTimedTask('Call Tokyo office', 5),
      due: { date: '2026-12-15', time: '01:00', timeZone: 'Asia/Tokyo', isOptional: false },
    };
    const callBank = {
      ...toTimedTask('Call bank', 5),
      due: { date: '2026-12-15', time: '01:00', isOptional: false },
    };
    const tasks = [callOffice, callBank];
    const limit = { unit: 'tasks' as const, count: 1 };

    const { within, after, notDue } = toLimitParts({ tasks, limit, withinCount: 1, moment });

    expect(toTitles(within)).toEqual(['Call Tokyo office']);
    expect(toTitles(after)).toEqual([]);
    expect(toTitles(notDue)).toEqual(['Call bank']);
  });

  it('are every task and none without a limit, also with Vacuum of the next day', () => {
    const vacuum = toWeeklyTask('Vacuum', 'tuesday', '2026-12-15');
    const tasks = [...errands, vacuum];

    const parts = toLimitParts({ tasks, limit: null, withinCount: 5, moment });

    expect(parts.within).toHaveLength(5);
    expect(parts.after).toEqual([]);
    expect(parts.notDue).toEqual([]);
  });
});

describe('how much of its limit a view uses', () => {
  it.each([
    { name: 'Errands', tasks: errands, count: 20, used: 15, next: 15 },
    { name: 'Errands', tasks: errands, count: 35, used: 35, next: null },
    { name: 'Kitchen care', tasks: kitchenCare, count: 10, used: 8, next: 5 },
    {
      name: 'Deep work',
      tasks: [writeReport, toTimedTask('Plan week', 10)],
      count: 60,
      used: 50,
      next: 25,
    },
  ])(
    'is $used of $count minutes in the $name view, and the next step needs $next',
    ({ tasks, count, used, next }) => {
      const use = toLimitUse(tasks, { unit: 'minutes', count });

      expect(use.used).toBe(used * 60);
      expect(use.nextSeconds).toBe(next === null ? null : next * 60);
    }
  );

  it.each([
    { count: 2, used: 2 },
    { count: 9, used: 4 },
  ])('is $used of $count tasks in the Errands view with 4 tasks', ({ count, used }) => {
    const limit = { unit: 'tasks' as const, count };

    expect(toLimitUse(errands, limit)).toEqual({ limit, used, nextSeconds: null });
  });

  it('counts each rep of each set of the Push-up workout until the next step does not fit', () => {
    const workout = toPushUpWorkout({ setLoops: 3, repLoops: 2 });
    const steps = workout.steps.map(step =>
      step.title === 'Rest' ? step : { ...step, estimateSeconds: 30 }
    );

    const use = toLimitUse([{ ...workout, steps }], { unit: 'minutes', count: 5 });

    expect(use.used).toBe(300);
    expect(use.nextSeconds).toBe(60);
  });

  it('counts a Done task with its whole time', () => {
    const milk = { ...toTimedTask('Buy milk', 10), status: 'done' as const };
    const tasks = [milk, toTimedTask('Post letter', 15)];

    const use = toLimitUse(tasks, { unit: 'minutes', count: 20 });

    expect(use.used).toBe(600);
    expect(use.nextSeconds).toBe(900);
  });
});

describe('the time of a task in a view with a limit of 10 minutes', () => {
  it.each([
    { title: 'Clean dishwasher', task: cleanDishwasher, minutes: 8 },
    { title: 'Write report', task: { ...writeReport, status: 'done' as const }, minutes: 100 },
  ])('is $minutes minutes for $title', ({ task, minutes }) => {
    expect(toLimitedTaskSeconds(task, { unit: 'minutes', count: 10 })).toBe(minutes * 60);
  });
});

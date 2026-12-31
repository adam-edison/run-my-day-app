import { describe, expect, it } from 'vitest';

import { toLimitParts, toLimitUse } from '../../src/task-view/limit-parts.helpers';
import { toFittingTasks, toSecondsLeft } from '../../src/task-view/task-view-limit.helpers';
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
  it('are Buy milk and Call bank, then Post letter and Return book, when 2 fit in the limit', () => {
    const limit = { unit: 'minutes' as const, count: 20 };

    const parts = toLimitParts({ tasks: errands, limit, withinCount: 2, moment });

    expect(toTitles(parts.tooLong)).toEqual([]);
    expect(toTitles(parts.within)).toEqual(['Buy milk', 'Call bank']);
    expect(toTitles(parts.after)).toEqual(['Post letter', 'Return book']);
  });

  it('are only Water herbs after it, when Clean dishwasher and Mop are longer than the limit', () => {
    const limit = { unit: 'minutes' as const, count: 10 };

    const parts = toLimitParts({ tasks: kitchenCare, limit, withinCount: 0, moment });

    expect(toTitles(parts.tooLong)).toEqual(['Clean dishwasher', 'Mop']);
    expect(toTitles(parts.within)).toEqual([]);
    expect(toTitles(parts.after)).toEqual(['Water herbs']);
  });

  it('are neither for Write report of 100 minutes, although each of its steps fits in 60 minutes', () => {
    const limit = { unit: 'minutes' as const, count: 60 };
    const tasks = [writeReport, toTimedTask('Plan week', 10)];

    const parts = toLimitParts({ tasks, limit, withinCount: 0, moment });

    expect(toTitles(parts.tooLong)).toEqual(['Write report']);
    expect(toTitles(parts.after)).toEqual(['Plan week']);
  });

  it('are Meditate with extra completions, which is due the next day, and not Vacuum', () => {
    const due = { date: '2026-12-15', time: null, isOptional: false };
    const meditate = { ...toTimedTask('Meditate', 10), due, extraCompletions: true };
    const vacuum = { ...toTimedTask('Vacuum', 10), due };
    const limit = { unit: 'minutes' as const, count: 15 };

    const parts = toLimitParts({ tasks: [vacuum, meditate], limit, withinCount: 1, moment });

    expect(toTitles(parts.within)).toEqual(['Meditate']);
    expect(toTitles(parts.notDue)).toEqual(['Vacuum']);
  });

  it('are neither for Vacuum of 35 minutes, which is due the next day', () => {
    const vacuum = {
      ...toTimedTask('Vacuum', 35),
      due: { date: '2026-12-15', time: null, isOptional: false },
    };
    const limit = { unit: 'minutes' as const, count: 15 };

    const parts = toLimitParts({ tasks: [vacuum], limit, withinCount: 0, moment });

    expect(toTitles(parts.tooLong)).toEqual(['Vacuum']);
    expect(parts.notDue).toEqual([]);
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

describe('the tasks that fit in a limit, and how much of it they use', () => {
  it.each([
    { name: 'Errands', tasks: errands, count: 20, titles: ['Buy milk', 'Call bank'], used: 15 },
    { name: 'Errands', tasks: errands, count: 15, titles: ['Buy milk', 'Call bank'], used: 15 },
    { name: 'Kitchen care', tasks: kitchenCare, count: 10, titles: [], used: 0 },
    { name: 'Deep work', tasks: [writeReport], count: 100, titles: ['Write report'], used: 100 },
  ])('are $titles in the $name view, with $used of $count minutes', row => {
    const limit = { unit: 'minutes' as const, count: row.count };

    const fitting = toFittingTasks(row.tasks, limit);

    expect(toTitles(fitting)).toEqual(row.titles);
    expect(toLimitUse(fitting, limit)).toEqual({ limit, used: row.used * 60 });
  });

  it.each([
    { count: 2, used: 2 },
    { count: 9, used: 4 },
  ])('use $used of $count tasks in the Errands view with 4 tasks', ({ count, used }) => {
    const limit = { unit: 'tasks' as const, count };

    const fitting = toFittingTasks(errands, limit);

    expect(toLimitUse(fitting, limit)).toEqual({ limit, used });
  });

  it('count each rep of each set of the Push-up workout', () => {
    const workout = toPushUpWorkout({ setLoops: 3, repLoops: 2 });
    const steps = workout.steps.map(step => ({ ...step, estimateSeconds: 30 }));

    const use = toLimitUse([{ ...workout, steps }], { unit: 'minutes', count: 60 });

    expect(use.used).toBe(450);
  });
});

describe('the time that a task still needs', () => {
  it.each([
    { title: 'Clean dishwasher', task: cleanDishwasher, minutes: 23 },
    { title: 'Write report', task: { ...writeReport, status: 'done' as const }, minutes: 100 },
  ])('is $minutes minutes for $title', ({ task, minutes }) => {
    expect(toSecondsLeft(task)).toBe(minutes * 60);
  });

  it('is 13 minutes for Clean dishwasher after an earlier run played 10 minutes of Run the cleaner', () => {
    const [filter, cleaner, door] = cleanDishwasher.steps;
    const stopped = { ...cleaner!, status: 'interrupted' as const, elapsedSeconds: 600 };

    const seconds = toSecondsLeft({ ...cleanDishwasher, steps: [filter!, stopped, door!] });

    expect(seconds).toBe(13 * 60);
  });
});

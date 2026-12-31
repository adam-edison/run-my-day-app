import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleaningTagId, toView } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import {
  readCurrentStep,
  readPlan,
  startViewRun,
  taggedCleaning,
  toLimitedView,
  toErrand,
  toWeeklyTask,
} from '../_fixtures/routine-run/view-run';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-14T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the limit of a view in a run', () => {
  it('plays Vacuum on Monday with a limit of 1 task, because Dust repeats on Tuesday', async () => {
    const dust = toWeeklyTask('Dust', 'tuesday', '2026-12-15');
    const vacuum = toWeeklyTask('Vacuum', 'monday', '2026-12-14');
    const view = toLimitedView('Cleaning view', { unit: 'tasks', count: 1 });

    const day = await startViewRun([view], { tasks: [dust, vacuum] });

    expect(readPlan(day)).toEqual(['Vacuum']);
    day.close();
  });

  it('counts a skipped task, and goes on to Shower', async () => {
    const shower = toStepTask('Shower', [['Shower', 5]]);
    const view = toLimitedView('Errands view', { unit: 'tasks', count: 1 });
    const tasks = [toErrand('Buy milk'), toErrand('Call bank'), shower];

    const day = await startViewRun([view, shower], { tasks });
    await day.send({ type: 'taskSkipped' });

    expect(readCurrentStep(day)).toBe('Shower');
    day.close();
  });

  it('stops Write report after step 3, and continues with steps 4 and 5 in the next place of the view', async () => {
    const write = {
      ...toStepTask('Write report', [
        ['D1 step 1', 20],
        ['D1 step 2', 20],
        ['D1 step 3', 20],
        ['D1 step 4', 20],
        ['D1 step 5', 20],
      ]),
      tagIds: [cleaningTagId],
    };
    const shower = toStepTask('Shower', [['Shower', 5]]);
    const view = toLimitedView('Deep work view', { unit: 'minutes', count: 60 });

    const day = await startViewRun([view, shower, view], {
      tasks: [write, shower],
    });
    const plan = readPlan(day);
    await vi.advanceTimersByTimeAsync(105 * MINUTE);

    expect(plan).toEqual([
      'D1 step 1',
      'D1 step 2',
      'D1 step 3',
      'Shower',
      'D1 step 4',
      'D1 step 5',
    ]);
    expect(day.readTask('Write report')).toMatchObject({ status: 'done', completionCount: 1 });
    day.close();
  });

  it('starts step C of 5 min in a view of 10 minutes that has 3 min left', async () => {
    const errand = {
      ...toStepTask('Errand', [
        ['Step A', 4],
        ['Step B', 3],
        ['Step C', 5],
      ]),
      tagIds: [cleaningTagId],
    };
    const view = toLimitedView('Errands view', { unit: 'minutes', count: 10 });

    const day = await startViewRun([view], { tasks: [errand] });

    expect(readPlan(day)).toEqual(['Step A', 'Step B', 'Step C']);
    expect(day.state.steps.map(step => step.viewSecondsLeft)).toEqual([600, 360, 180]);
    day.close();
  });

  it('leaves 5 min for step C when you finish step A 2 minutes early', async () => {
    const errand = {
      ...toStepTask('Errand', [
        ['Step A', 4],
        ['Step B', 3],
        ['Step C', 5],
      ]),
      tagIds: [cleaningTagId],
    };
    const view = toLimitedView('Errands view', { unit: 'minutes', count: 10 });
    const day = await startViewRun([view], { tasks: [errand] });

    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    await day.send({ type: 'doneConfirmed' });

    expect(day.state.steps.map(step => step.viewSecondsLeft)).toEqual([600, 480, 300]);
    day.close();
  });

  it('starts step 3 of Write report with 10 of its 60 minutes left, and continues it in the next place', async () => {
    const write = {
      ...toStepTask('Write report', [
        ['Outline', 25],
        ['Draft', 25],
        ['Revise', 25],
        ['Send', 25],
      ]),
      tagIds: [cleaningTagId],
    };
    const planWeek = toErrand('Plan week', 10);
    const shower = toStepTask('Shower', [['Shower', 5]]);
    const view = toView('Deep work view', {
      filter: taggedCleaning,
      sorts: [{ property: 'title', direction: 'descending' }],
      limit: { unit: 'minutes', count: 60 },
    });

    const day = await startViewRun([view, shower, view], { tasks: [write, planWeek, shower] });

    const plan = ['Outline', 'Draft', 'Revise', 'Shower', 'Revise', 'Send', 'Plan week'];
    expect(readPlan(day)).toEqual(plan);
    day.close();
  });

  it('does not count the 45 minutes of Wash, which runs in the background', async () => {
    const laundry = {
      ...toStepTask('Laundry', [
        ['Load washer', 5],
        ['Wash', 45, 'background'],
      ]),
      tagIds: [cleaningTagId],
    };
    const view = toLimitedView('Housework view', { unit: 'minutes', count: 10 });

    const day = await startViewRun([view], { tasks: [laundry, toErrand('Vacuum', 5)] });

    expect(readPlan(day)).toEqual(['Load washer', 'Wash', 'Vacuum']);
    day.close();
  });

  it('brings a background task of the view back into the run once', async () => {
    const laundry = {
      ...toStepTask('Laundry', [
        ['Load washer', 5],
        ['Wash', 5, 'background'],
        ['Load dryer', 5],
      ]),
      tagIds: [cleaningTagId],
    };
    const view = toView('Housework view', { filter: taggedCleaning });
    const data = { tasks: [laundry, toErrand('Vacuum', 10)] };
    const day = await startViewRun([view], data);

    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    const duringWash = readCurrentStep(day);
    await day.change({ tasks: day.lists.tasks });
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const afterVacuum = readCurrentStep(day);
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    expect([duringWash, afterVacuum]).toEqual(['Vacuum', 'Load dryer']);
    expect(readCurrentStep(day)).toBe('complete');
    day.close();
  });
});

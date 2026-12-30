import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleaningTagId, toView } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import {
  changeTasks,
  readCurrentStep,
  readPlan,
  startViewRun,
  taggedCleaning,
  toErrand,
  toWeeklyTask,
  type ViewRunData,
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
    const view = toView('Cleaning view', {
      filter: taggedCleaning,
      limit: { unit: 'tasks', count: 1 },
    });

    const { actor } = await startViewRun([view], { tasks: [dust, vacuum] });

    expect(readPlan(actor)).toEqual(['Vacuum']);
    actor.stop();
  });

  it('counts a skipped task, and goes on to Shower', async () => {
    const shower = toStepTask('Shower', [['Shower', 5]]);
    const view = toView('Errands view', {
      filter: taggedCleaning,
      limit: { unit: 'tasks', count: 1 },
    });
    const tasks = [toErrand('Buy milk'), toErrand('Call bank'), shower];

    const { actor } = await startViewRun([view, shower], { tasks });
    actor.send({ type: 'taskSkipped' });

    expect(readCurrentStep(actor)).toBe('Shower');
    actor.stop();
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
    const view = toView('Deep work view', {
      filter: taggedCleaning,
      limit: { unit: 'minutes', count: 60 },
    });

    const { actor, markStepDone } = await startViewRun([view, shower, view], {
      tasks: [write, shower],
    });
    const plan = readPlan(actor);
    await vi.advanceTimersByTimeAsync(105 * MINUTE);

    expect(plan).toEqual([
      'D1 step 1',
      'D1 step 2',
      'D1 step 3',
      'Shower',
      'D1 step 4',
      'D1 step 5',
    ]);
    const ends = markStepDone.mock.calls.map(([request]) => request.run?.isLastOfTask);
    expect(ends).toEqual([false, false, false, true, false, true]);
    actor.stop();
  });

  it('ends a view of 10 minutes after step B, because step C is 5 min and 3 min are left', async () => {
    const errand = {
      ...toStepTask('Errand', [
        ['Step A', 4],
        ['Step B', 3],
        ['Step C', 5],
      ]),
      tagIds: [cleaningTagId],
    };
    const view = toView('Errands view', {
      filter: taggedCleaning,
      limit: { unit: 'minutes', count: 10 },
    });

    const { actor } = await startViewRun([view], { tasks: [errand] });

    expect(readPlan(actor)).toEqual(['Step A', 'Step B']);
    actor.stop();
  });

  it('plays step C too when you finish step A 2 minutes early', async () => {
    const errand = {
      ...toStepTask('Errand', [
        ['Step A', 4],
        ['Step B', 3],
        ['Step C', 5],
      ]),
      tagIds: [cleaningTagId],
    };
    const view = toView('Errands view', {
      filter: taggedCleaning,
      limit: { unit: 'minutes', count: 10 },
    });
    const { actor } = await startViewRun([view], { tasks: [errand] });

    await vi.advanceTimersByTimeAsync(2 * MINUTE);
    actor.send({ type: 'doneConfirmed' });

    expect(readPlan(actor)).toEqual(['Step A', 'Step B', 'Step C']);
    actor.stop();
  });

  it('plays 2 steps of Write report in 60 minutes, and the other 2 and Plan week in the next place', async () => {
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

    const { actor } = await startViewRun([view, shower, view], { tasks: [write, planWeek] });

    const plan = ['Outline', 'Draft', 'Shower', 'Revise', 'Send', 'Plan week'];
    expect(readPlan(actor)).toEqual(plan);
    actor.stop();
  });

  it('passes over Buy milk of 10 minutes in a view with a limit of 5 minutes, and plays Call bank', async () => {
    const shower = toStepTask('Shower', [['Shower', 5]]);
    const view = toView('Errands view', {
      filter: taggedCleaning,
      limit: { unit: 'minutes', count: 5 },
    });

    const { actor } = await startViewRun([view, shower], {
      tasks: [toErrand('Buy milk', 10), toErrand('Call bank', 1), shower],
    });

    expect(readPlan(actor)).toEqual(['Call bank', 'Shower']);
    actor.stop();
  });

  it('does not count the 45 minutes of Wash, which runs in the background', async () => {
    const laundry = {
      ...toStepTask('Laundry', [
        ['Load washer', 5],
        ['Wash', 45, 'background'],
      ]),
      tagIds: [cleaningTagId],
    };
    const view = toView('Housework view', {
      filter: taggedCleaning,
      limit: { unit: 'minutes', count: 10 },
    });

    const { actor } = await startViewRun([view], { tasks: [laundry, toErrand('Vacuum', 5)] });

    expect(readPlan(actor)).toEqual(['Load washer', 'Wash', 'Vacuum']);
    actor.stop();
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
    const data: ViewRunData = { tasks: [laundry, toErrand('Vacuum', 10)] };
    const { actor } = await startViewRun([view], data);

    await vi.advanceTimersByTimeAsync(5 * MINUTE);
    const duringWash = readCurrentStep(actor);
    await changeTasks(actor, data, data.tasks);
    await vi.advanceTimersByTimeAsync(10 * MINUTE);
    const afterVacuum = readCurrentStep(actor);
    await vi.advanceTimersByTimeAsync(5 * MINUTE);

    expect([duringWash, afterVacuum]).toEqual(['Vacuum', 'Load dryer']);
    expect(readCurrentStep(actor)).toBe('complete');
    actor.stop();
  });
});

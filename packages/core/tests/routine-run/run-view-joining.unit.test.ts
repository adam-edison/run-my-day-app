import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleaningTagId, toView } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import {
  readCurrentStep,
  readPlan,
  startViewRun,
  taggedCleaning,
  toErrand,
} from '../_fixtures/routine-run/view-run';

const MINUTE = 60 * 1000;

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-12-14T12:00:00.000Z') });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('tasks that start to match a view during the run', () => {
  it('plays Buy milk, Call bank, Pick up suit, and Post letter, and leaves Return book for the next run', async () => {
    const makeBed = toStepTask('Make bed', [['Make bed', 5]]);
    const shower = toStepTask('Shower', [['Shower', 5]]);
    const errands = [toErrand('Buy milk'), toErrand('Post letter')];
    const view = toView('Errands view', { filter: taggedCleaning });
    const data = { tasks: [makeBed, shower, ...errands] };
    const day = await startViewRun([makeBed, view, shower], data);

    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    const added = [toErrand('Call bank'), toErrand('Pick up suit')];
    await day.change({ tasks: [...day.lists.tasks, ...added] });
    const afterAdding = [readCurrentStep(day), readPlan(day)];
    await vi.advanceTimersByTimeAsync(22 * MINUTE);
    const atShower = readCurrentStep(day);
    await day.change({ tasks: [...day.lists.tasks, toErrand('Return book')] });

    const plan = ['Make bed', 'Buy milk', 'Call bank', 'Pick up suit', 'Post letter', 'Shower'];
    expect(afterAdding).toEqual(['Make bed', plan]);
    expect(atShower).toBe('Shower');
    expect(readPlan(day)).toEqual(plan);
    day.close();
  });

  it('finishes Buy milk before a task that the sort puts first', async () => {
    const milk = {
      ...toStepTask('Buy milk', [
        ['Walk to shop', 5],
        ['Pay', 5],
      ]),
      tagIds: [cleaningTagId],
    };
    const view = toView('Errands view', { filter: taggedCleaning });
    const data = { tasks: [milk] };
    const day = await startViewRun([view], data);

    await day.change({ tasks: [milk, toErrand('Ask neighbor')] });
    await day.send({ type: 'doneConfirmed' });

    expect(readPlan(day)).toEqual(['Walk to shop', 'Pay', 'Ask neighbor']);
    expect(readCurrentStep(day)).toBe('Pay');
    day.close();
  });

  it('passes over Post letter when it stops matching before the run reaches it', async () => {
    const milk = toErrand('Buy milk');
    const letter = toErrand('Post letter');
    const view = toView('Errands view', { filter: taggedCleaning });
    const data = { tasks: [milk, letter] };
    const day = await startViewRun([view], data);

    await day.change({ tasks: [milk, { ...letter, tagIds: [] }] });
    await day.send({ type: 'doneConfirmed' });

    expect(readCurrentStep(day)).toBe('complete');
    day.close();
  });

  it('keeps the second step of Buy milk when the task stops matching after its first step', async () => {
    const milk = {
      ...toStepTask('Buy milk', [
        ['Walk to shop', 5],
        ['Pay', 5],
      ]),
      tagIds: [cleaningTagId],
    };
    const view = toView('Errands view', { filter: taggedCleaning });
    const data = { tasks: [milk] };
    const day = await startViewRun([view], data);

    await day.send({ type: 'doneConfirmed' });
    await day.change({ tasks: [{ ...milk, tagIds: [] }] });

    expect(readPlan(day)).toEqual(['Walk to shop', 'Pay']);
    day.close();
  });

  it('plays a task once when it joins the view and is also a later entry', async () => {
    const makeBed = toStepTask('Make bed', [['Make bed', 5]]);
    const vitamins = toStepTask('Vitamins', [['Vitamins', 1]]);
    const view = toView('Errands view', { filter: taggedCleaning });
    const data = { tasks: [makeBed, vitamins] };
    const day = await startViewRun([makeBed, view, vitamins], data);

    await day.change({ tasks: [makeBed, { ...vitamins, tagIds: [cleaningTagId] }] });

    expect(readPlan(day)).toEqual(['Make bed', 'Vitamins']);
    day.close();
  });

  it('takes a task that was added while the app was closed', async () => {
    const makeBed = toStepTask('Make bed', [['Make bed', 5]]);
    const milk = toErrand('Buy milk');
    const view = toView('Errands view', { filter: taggedCleaning });
    const day = await startViewRun([makeBed, view], { tasks: [makeBed] });
    await day.send({ type: 'closed' });
    day.close();

    await day.change({ tasks: [makeBed, milk] });
    await day.open();

    expect(readPlan(day)).toEqual(['Make bed', 'Buy milk']);
    day.close();
  });

  it('keeps playing a routine without a view when the tasks change', async () => {
    const makeBed = toStepTask('Make bed', [['Make bed', 5]]);
    const day = await startViewRun([makeBed], { tasks: [makeBed] });

    await day.change({ tasks: [makeBed, toErrand('Buy milk')] });

    expect(readPlan(day)).toEqual(['Make bed']);
    day.close();
  });
});

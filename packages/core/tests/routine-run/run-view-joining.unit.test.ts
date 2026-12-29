import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { cleaningTagId, toView } from '../_fixtures/routine/routine-views';
import { toStepTask } from '../_fixtures/routine-run/background-run';
import { toRunStore } from '../_fixtures/routine-run/routine-run';
import {
  changeTasks,
  openViewRunList,
  readCurrentStep,
  readPlan,
  startViewRun,
  taggedCleaning,
  toErrand,
  type ViewRunData,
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
    const data: ViewRunData = { tasks: [makeBed, shower, ...errands] };
    const { actor } = await startViewRun([makeBed, view, shower], data);

    await vi.advanceTimersByTimeAsync(3 * MINUTE);
    const added = [toErrand('Call bank'), toErrand('Pick up suit')];
    await changeTasks(actor, data, [...data.tasks, ...added]);
    const afterAdding = [readCurrentStep(actor), readPlan(actor)];
    await vi.advanceTimersByTimeAsync(22 * MINUTE);
    const atShower = readCurrentStep(actor);
    await changeTasks(actor, data, [...data.tasks, toErrand('Return book')]);

    const plan = ['Make bed', 'Buy milk', 'Call bank', 'Pick up suit', 'Post letter', 'Shower'];
    expect(afterAdding).toEqual(['Make bed', plan]);
    expect(atShower).toBe('Shower');
    expect(readPlan(actor)).toEqual(plan);
    actor.stop();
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
    const data: ViewRunData = { tasks: [milk] };
    const { actor } = await startViewRun([view], data);

    await changeTasks(actor, data, [milk, toErrand('Ask neighbor')]);
    actor.send({ type: 'doneConfirmed' });

    expect(readPlan(actor)).toEqual(['Walk to shop', 'Pay', 'Ask neighbor']);
    expect(readCurrentStep(actor)).toBe('Pay');
    actor.stop();
  });

  it('passes over Post letter when it stops matching before the run reaches it', async () => {
    const milk = toErrand('Buy milk');
    const letter = toErrand('Post letter');
    const view = toView('Errands view', { filter: taggedCleaning });
    const data: ViewRunData = { tasks: [milk, letter] };
    const { actor } = await startViewRun([view], data);

    await changeTasks(actor, data, [milk, { ...letter, tagIds: [] }]);
    actor.send({ type: 'doneConfirmed' });

    expect(readCurrentStep(actor)).toBe('complete');
    actor.stop();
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
    const data: ViewRunData = { tasks: [milk] };
    const { actor } = await startViewRun([view], data);

    actor.send({ type: 'doneConfirmed' });
    await changeTasks(actor, data, [{ ...milk, tagIds: [] }]);

    expect(readPlan(actor)).toEqual(['Walk to shop', 'Pay']);
    actor.stop();
  });

  it('plays a task once when it joins the view and is also a later entry', async () => {
    const makeBed = toStepTask('Make bed', [['Make bed', 5]]);
    const vitamins = toStepTask('Vitamins', [['Vitamins', 1]]);
    const view = toView('Errands view', { filter: taggedCleaning });
    const data: ViewRunData = { tasks: [makeBed, vitamins] };
    const { actor } = await startViewRun([makeBed, view, vitamins], data);

    await changeTasks(actor, data, [makeBed, { ...vitamins, tagIds: [cleaningTagId] }]);

    expect(readPlan(actor)).toEqual(['Make bed', 'Vitamins']);
    actor.stop();
  });

  it('goes on with its last tasks when the app cannot read the tasks', async () => {
    const milk = toErrand('Buy milk');
    const letter = toErrand('Post letter');
    const view = toView('Errands view', { filter: taggedCleaning });
    const { actor, listViewTasks } = await startViewRun([view], { tasks: [milk, letter] });
    listViewTasks.mockRejectedValueOnce(new Error('The device database did not answer'));

    actor.send({ type: 'tasksChanged' });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'doneConfirmed' });

    expect(readCurrentStep(actor)).toBe('Post letter');
    actor.stop();
  });

  it('takes a task that was added while the app was closed', async () => {
    const makeBed = toStepTask('Make bed', [['Make bed', 5]]);
    const milk = toErrand('Buy milk');
    const view = toView('Errands view', { filter: taggedCleaning });
    const data: ViewRunData = { tasks: [makeBed] };
    const runStore = toRunStore();
    const { actor, routine } = await startViewRun([makeBed, view], data, runStore);
    actor.send({ type: 'closed' });
    actor.stop();

    data.tasks = [makeBed, milk];
    const { actor: reopened } = openViewRunList(routine, data, runStore);
    await vi.advanceTimersByTimeAsync(0);

    expect(readPlan(reopened)).toEqual(['Make bed', 'Buy milk']);
    reopened.stop();
  });

  it('saves the run once when Buy milk joins, and not again when nothing changed', async () => {
    const makeBed = toStepTask('Make bed', [['Make bed', 5]]);
    const view = toView('Errands view', { filter: taggedCleaning });
    const data: ViewRunData = { tasks: [makeBed] };
    const { actor, runStore } = await startViewRun([makeBed, view], data);
    vi.mocked(runStore.saveRun).mockClear();

    await changeTasks(actor, data, [makeBed, toErrand('Buy milk')]);
    const savesAfterJoin = vi.mocked(runStore.saveRun).mock.calls.length;
    await changeTasks(actor, data, data.tasks);

    expect(readPlan(actor)).toEqual(['Make bed', 'Buy milk']);
    expect(savesAfterJoin).toBe(1);
    expect(runStore.saveRun).toHaveBeenCalledOnce();
    actor.stop();
  });

  it('keeps playing a routine without a view when the tasks change', async () => {
    const makeBed = toStepTask('Make bed', [['Make bed', 5]]);
    const data: ViewRunData = { tasks: [makeBed] };
    const { actor, listViewTasks } = await startViewRun([makeBed], data);

    await changeTasks(actor, data, [makeBed, toErrand('Buy milk')]);

    expect(listViewTasks).not.toHaveBeenCalled();
    expect(readPlan(actor)).toEqual(['Make bed']);
    actor.stop();
  });
});

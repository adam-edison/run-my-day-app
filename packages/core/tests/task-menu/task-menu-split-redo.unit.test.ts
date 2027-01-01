import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toRunPlan } from '../../src/routine-run/run-plan.helpers';
import { toSecondsNeeded } from '../../src/routine-run/run-time.helpers';
import { newYorkHistory } from '../_fixtures/routine-run/routine-run';
import {
  changeDishwasher,
  cleanerId,
  moment,
  readDishwasherSteps,
  split,
  toDishwasher,
} from '../_fixtures/task-menu/dishwasher';
import { KeptTasksFake } from '../_fixtures/task-menu/kept-tasks';
import { startKeptMenu } from '../_fixtures/task-menu/started-menu';

const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('a split on the Tasks page after other changes', () => {
  it('splits an added step again with a second Redo', async () => {
    const task = toDishwasher();
    const taskApi = new KeptTasksFake([task], moment);
    const actor = startKeptMenu(taskApi);

    actor.send({ type: 'splitChosen', task, split });
    await vi.advanceTimersByTimeAsync(0);
    const afterFirst = taskApi.readTask(taskId);
    const parts = [
      { title: 'Rinse', estimateSeconds: 210 },
      { title: 'Dry', estimateSeconds: 210 },
    ];
    const stepId = afterFirst.steps[1]!.id;
    actor.send({ type: 'splitChosen', task: afterFirst, split: { type: 'split', stepId, parts } });
    await vi.advanceTimersByTimeAsync(0);

    for (const type of ['undoPressed', 'undoPressed', 'redoPressed', 'redoPressed'] as const) {
      actor.send({ type });
      await vi.advanceTimersByTimeAsync(0);
    }

    expect(readDishwasherSteps(taskApi)).toEqual([
      ['Run the cleaner 1', 480],
      ['Rinse', 210],
      ['Dry', 210],
      ['Floor', 300],
    ]);
  });

  it('splits a step that got another name elsewhere, and brings that name back with Undo', async () => {
    const task = toDishwasher();
    const taskApi = new KeptTasksFake([task], moment);
    const actor = startKeptMenu(taskApi);
    changeDishwasher(taskApi, saved => ({
      ...saved,
      steps: saved.steps.map(step => (step.id === cleanerId ? { ...step, title: 'Wash' } : step)),
    }));

    actor.send({ type: 'splitChosen', task, split });
    await vi.advanceTimersByTimeAsync(0);
    const splitSteps = readDishwasherSteps(taskApi);
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    const undoneSteps = readDishwasherSteps(taskApi);
    actor.send({ type: 'redoPressed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(splitSteps).toEqual([
      ['Run the cleaner 1', 480],
      ['Run the cleaner 2', 420],
      ['Floor', 300],
    ]);
    expect(undoneSteps).toEqual([
      ['Wash', 900],
      ['Floor', 300],
    ]);
    expect(readDishwasherSteps(taskApi)).toEqual(splitSteps);
  });

  it('splits a step that you renamed after Undo with Redo, and brings the new name back with Undo', async () => {
    const task = toDishwasher();
    const taskApi = new KeptTasksFake([task], moment);
    const actor = startKeptMenu(taskApi);

    actor.send({ type: 'splitChosen', task, split });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    changeDishwasher(taskApi, saved => ({
      ...saved,
      steps: saved.steps.map(step =>
        step.id === cleanerId ? { ...step, title: 'Run the strong cleaner' } : step
      ),
    }));
    actor.send({ type: 'redoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    const redoneSteps = readDishwasherSteps(taskApi);
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(redoneSteps).toEqual([
      ['Run the cleaner 1', 480],
      ['Run the cleaner 2', 420],
      ['Floor', 300],
    ]);
    expect(readDishwasherSteps(taskApi)).toEqual([
      ['Run the strong cleaner', 900],
      ['Floor', 300],
    ]);
  });
});

describe('the next run after a split', () => {
  it('plays 2 loops of "Push-ups 1" and then 2 loops of "Push-ups 2" when 1 of 3 loops is finished', async () => {
    const [cleaner] = toDishwasher().steps;
    const pushUps = { ...cleaner!, estimateSeconds: 120, loopCount: 3, finishedLoops: 1 };
    const task = { ...toDishwasher(), steps: [pushUps] };
    const taskApi = new KeptTasksFake([task], moment);
    const actor = startKeptMenu(taskApi);

    actor.send({
      type: 'splitChosen',
      task,
      split: {
        type: 'split',
        stepId: cleanerId,
        parts: [
          { title: 'Push-ups 1', estimateSeconds: 60 },
          { title: 'Push-ups 2', estimateSeconds: 60 },
        ],
      },
    });
    await vi.advanceTimersByTimeAsync(0);

    const content = { type: 'task' as const, task: taskApi.readTask(taskId) };
    const plan = toRunPlan(content, newYorkHistory, moment.now);
    expect(plan.steps.map(step => step.stepTitle)).toEqual([
      'Push-ups 1',
      'Push-ups 1',
      'Push-ups 2',
      'Push-ups 2',
    ]);
  });

  it('has 3 min left of the first step and 15 min of the second when 12 of 30 min were done', async () => {
    const [cleaner] = toDishwasher().steps;
    const interrupted = { ...cleaner!, status: 'interrupted' as const, estimateSeconds: 1800 };
    const task = { ...toDishwasher(), steps: [{ ...interrupted, elapsedSeconds: 720 }] };
    const taskApi = new KeptTasksFake([task], moment);
    const actor = startKeptMenu(taskApi);

    actor.send({
      type: 'splitChosen',
      task,
      split: {
        type: 'split',
        stepId: cleanerId,
        parts: [
          { title: 'Run the cleaner 1', estimateSeconds: 900 },
          { title: 'Run the cleaner 2', estimateSeconds: 900 },
        ],
      },
    });
    await vi.advanceTimersByTimeAsync(0);

    const content = { type: 'task' as const, task: taskApi.readTask(taskId) };
    const plan = toRunPlan(content, newYorkHistory, moment.now);
    expect(plan.steps.map(step => [step.stepTitle, toSecondsNeeded(step)])).toEqual([
      ['Run the cleaner 1', 180],
      ['Run the cleaner 2', 900],
    ]);
  });
});

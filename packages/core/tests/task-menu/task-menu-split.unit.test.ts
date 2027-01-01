import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { hasRedo, hasUndo } from '../../src/task-menu/task-menu';
import {
  changeDishwasher,
  readDishwasherSteps,
  toDishwasher,
} from '../_fixtures/task-menu/dishwasher';
import { KeptTasksFake } from '../_fixtures/task-menu/kept-tasks';
import { startKeptMenu } from '../_fixtures/task-menu/started-menu';

const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
const cleanerId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const moment = {
  history: [
    {
      effectiveFrom: '2026-01-01T00:00:00.000Z',
      dayStartsAt: '04:00',
      timeZoneMode: 'fixed' as const,
      timeZone: 'UTC',
      firstDayOfWeek: 'monday' as const,
    },
  ],
  now: '2026-12-16T12:00:00.000Z',
  routines: [],
};
const split = {
  type: 'split' as const,
  stepId: cleanerId,
  parts: [
    { title: 'Run the cleaner 1', estimateSeconds: 480 },
    { title: 'Run the cleaner 2', estimateSeconds: 420 },
  ],
};

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('splitting a step on the Tasks page', () => {
  it('splits a step of 15 min into 8 min and 7 min, brings it back with Undo, and splits it again with Redo', async () => {
    const task = toDishwasher();
    const taskApi = new KeptTasksFake([task], moment);
    const actor = startKeptMenu(taskApi);

    actor.send({ type: 'splitChosen', task, split });
    await vi.advanceTimersByTimeAsync(0);
    expect(readDishwasherSteps(taskApi)).toEqual([
      ['Run the cleaner 1', 480],
      ['Run the cleaner 2', 420],
      ['Floor', 300],
    ]);
    expect(actor.getSnapshot().context.notice).toEqual({ type: 'split', count: 2 });

    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    expect(taskApi.readTask(taskId).steps).toEqual(task.steps);
    expect(hasUndo(actor.getSnapshot())).toBe(false);

    actor.send({ type: 'redoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    expect(readDishwasherSteps(taskApi)).toEqual([
      ['Run the cleaner 1', 480],
      ['Run the cleaner 2', 420],
      ['Floor', 300],
    ]);
    expect(hasUndo(actor.getSnapshot())).toBe(true);
    expect(hasRedo(actor.getSnapshot())).toBe(false);
  });

  it('undoes a split and keeps the title and the other step that changed elsewhere', async () => {
    const task = toDishwasher();
    const taskApi = new KeptTasksFake([task], moment);
    const actor = startKeptMenu(taskApi);

    actor.send({ type: 'splitChosen', task, split });
    await vi.advanceTimersByTimeAsync(0);
    changeDishwasher(taskApi, saved => ({
      ...saved,
      title: 'Clean dishwasher',
      steps: saved.steps.map(step => (step.title === 'Floor' ? { ...step, title: 'Mop' } : step)),
    }));
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.readTask(taskId).title).toBe('Clean dishwasher');
    expect(readDishwasherSteps(taskApi)).toEqual([
      ['Run the cleaner', 900],
      ['Mop', 300],
    ]);
  });

  it.each([
    { change: 'has another name', fields: { title: 'Rinse' } },
    { change: 'is done', fields: { status: 'done' as const } },
    { change: 'finished a loop', fields: { loopCount: 2, finishedLoops: 1 } },
  ])('says that a split cannot be undone when a new step $change', async ({ fields }) => {
    const task = toDishwasher();
    const taskApi = new KeptTasksFake([task], moment);
    const actor = startKeptMenu(taskApi);

    actor.send({ type: 'splitChosen', task, split });
    await vi.advanceTimersByTimeAsync(0);
    changeDishwasher(taskApi, saved => ({
      ...saved,
      steps: saved.steps.map(step =>
        step.title === 'Run the cleaner 2' ? { ...step, ...fields } : step
      ),
    }));
    const changed = taskApi.readTask(taskId);
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.notice).toEqual({
      type: 'refused',
      rejection: 'undoOutdated',
    });
    expect(taskApi.readTask(taskId)).toEqual(changed);
    expect(hasUndo(actor.getSnapshot())).toBe(false);
  });

  it('says that a split cannot be undone when a new step was deleted elsewhere', async () => {
    const task = toDishwasher();
    const taskApi = new KeptTasksFake([task], moment);
    const actor = startKeptMenu(taskApi);

    actor.send({ type: 'splitChosen', task, split });
    await vi.advanceTimersByTimeAsync(0);
    changeDishwasher(taskApi, saved => ({
      ...saved,
      steps: saved.steps.filter(step => step.title !== 'Run the cleaner 1'),
    }));
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.notice).toEqual({
      type: 'refused',
      rejection: 'undoOutdated',
    });
    expect(readDishwasherSteps(taskApi)).toEqual([
      ['Run the cleaner 2', 420],
      ['Floor', 300],
    ]);
  });

  it('undoes two splits of the same step, from the latest to the first', async () => {
    const task = toDishwasher();
    const taskApi = new KeptTasksFake([task], moment);
    const actor = startKeptMenu(taskApi);

    actor.send({ type: 'splitChosen', task, split });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({
      type: 'splitChosen',
      task: taskApi.readTask(taskId),
      split: {
        type: 'split',
        stepId: cleanerId,
        parts: [
          { title: 'Load', estimateSeconds: 240 },
          { title: 'Start', estimateSeconds: 240 },
        ],
      },
    });
    await vi.advanceTimersByTimeAsync(0);
    expect(readDishwasherSteps(taskApi)).toEqual([
      ['Load', 240],
      ['Start', 240],
      ['Run the cleaner 2', 420],
      ['Floor', 300],
    ]);

    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(taskApi.readTask(taskId).steps).toEqual(task.steps);
  });

  it('says that the step is missing when it was deleted before Redo', async () => {
    const task = toDishwasher();
    const taskApi = new KeptTasksFake([task], moment);
    const actor = startKeptMenu(taskApi);

    actor.send({ type: 'splitChosen', task, split });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({ type: 'undoPressed' });
    await vi.advanceTimersByTimeAsync(0);
    changeDishwasher(taskApi, saved => ({
      ...saved,
      steps: saved.steps.filter(step => step.id !== cleanerId),
    }));
    actor.send({ type: 'redoPressed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.notice).toEqual({ type: 'refused', rejection: 'notFound' });
    expect(readDishwasherSteps(taskApi)).toEqual([['Floor', 300]]);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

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

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('refusing a split, its Undo, or its Redo on the Tasks page', () => {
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

  it('says that the step changed when it was deleted before Redo', async () => {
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

    expect(actor.getSnapshot().context.notice).toEqual({
      type: 'refused',
      rejection: 'stepChanged',
    });
    expect(readDishwasherSteps(taskApi)).toEqual([['Floor', 300]]);
  });

  it('refuses Redo of a split when the step was split in another way since then', async () => {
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
        step.id === cleanerId ? { ...step, title: 'Load', estimateSeconds: 300 } : step
      ),
    }));
    actor.send({ type: 'redoPressed' });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.notice).toEqual({
      type: 'refused',
      rejection: 'stepChanged',
    });
    expect(readDishwasherSteps(taskApi)).toEqual([
      ['Load', 300],
      ['Floor', 300],
    ]);
  });

  it('refuses to split a step that was done elsewhere while you chose the new steps', async () => {
    const task = toDishwasher();
    const taskApi = new KeptTasksFake([task], moment);
    const actor = startKeptMenu(taskApi);

    changeDishwasher(taskApi, saved => ({
      ...saved,
      steps: saved.steps.map(step =>
        step.id === cleanerId ? { ...step, status: 'done' as const } : step
      ),
    }));
    actor.send({ type: 'splitChosen', task, split });
    await vi.advanceTimersByTimeAsync(0);

    expect(actor.getSnapshot().context.notice).toEqual({
      type: 'refused',
      rejection: 'doneStepLocked',
    });
    expect(readDishwasherSteps(taskApi)).toEqual([
      ['Run the cleaner', 900],
      ['Floor', 300],
    ]);
  });
});

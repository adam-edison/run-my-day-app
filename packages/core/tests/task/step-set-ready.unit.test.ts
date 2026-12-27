import { describe, expect, it } from 'vitest';

import { applyStepDone, applyStepReady } from '../../src/sync/sync';
import {
  checkOff,
  complete,
  completeWithOpenSteps,
  setReady,
  toCleanKitchen,
  undoOf,
} from '../_fixtures/task/task-completion';

const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const floorId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';
const moment = { history: [], now: '2026-12-17T08:00:00.000Z', routines: [] };

describe('setting a step to Ready by hand', () => {
  it('opens "Clean kitchen" again after "Complete task" left Floor Ready, and clears the 12 min of Dishes', () => {
    const dishes = checkOff(toCleanKitchen(), dishesId, 720);
    const completed = completeWithOpenSteps(dishes.task);

    const reopened = setReady(completed.task, dishesId);

    expect(dishes.task).toMatchObject({
      status: 'ready',
      steps: [
        { title: 'Dishes', status: 'done', timeSpentSeconds: 720 },
        { title: 'Floor', status: 'ready' },
      ],
    });
    expect(completed.task).toMatchObject({
      status: 'done',
      steps: [{ status: 'done', timeSpentSeconds: 720 }, { status: 'ready' }],
    });
    expect(reopened.task).toMatchObject({
      status: 'ready',
      steps: [{ status: 'ready', timeSpentSeconds: null }, { status: 'ready' }],
    });
  });

  it('gives a Done task the Started status it had before it completed, and keeps Floor done', () => {
    const completed = complete(toCleanKitchen({ status: 'started' }));

    const reopened = setReady(completed.task, dishesId);

    expect(reopened.task).toMatchObject({
      status: 'started',
      steps: [
        { title: 'Dishes', status: 'ready', timeSpentSeconds: null },
        { title: 'Floor', status: 'done', timeSpentSeconds: 300 },
      ],
    });
  });

  it('gives a task that was Done before its earlier status was saved the Ready status', () => {
    const { task } = complete(toCleanKitchen({ status: 'started' }));

    const reopened = setReady({ ...task, statusBeforeDone: undefined }, dishesId);

    expect(reopened.task.status).toBe('ready');
  });

  it('takes away every finished loop of a done step', () => {
    const [dishes, floor] = toCleanKitchen().steps;
    const looped = toCleanKitchen({ steps: [{ ...dishes!, loopCount: 2 }, floor!] });
    const first = checkOff(looped, dishesId, 60);
    const second = checkOff(first.task, dishesId, 90);

    const { task } = setReady(second.task, dishesId);

    expect(second.task.steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 150 });
    expect(task.steps[0]).toMatchObject({
      status: 'ready',
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    });
  });

  it('keeps the finished loop of a step that is still Ready', () => {
    const [dishes, floor] = toCleanKitchen().steps;
    const looped = toCleanKitchen({ steps: [{ ...dishes!, loopCount: 2 }, floor!] });
    const first = checkOff(looped, dishesId, 60);

    expect(setReady(first.task, dishesId).task).toEqual(first.task);
  });

  it.each(['canceled', 'archived'] as const)('is refused while the task is %s', status => {
    const { task } = checkOff(toCleanKitchen(), dishesId);

    const change = applyStepReady({ ...task, status }, { id: task.id, stepId: dishesId }, moment);

    expect(change).toEqual({ type: 'rejected', rejection: 'taskLocked' });
  });

  it('is refused after the step was deleted', () => {
    const task = toCleanKitchen();
    const request = { id: task.id, stepId: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e09' };

    expect(applyStepReady(task, request, moment)).toEqual({
      type: 'rejected',
      rejection: 'notFound',
    });
  });
});

describe('an open step of a Done task', () => {
  it('cannot be marked done', () => {
    const { task } = completeWithOpenSteps(toCleanKitchen());
    const request = { id: task.id, stepId: floorId, timeSpentSeconds: 300 };

    expect(applyStepDone(task, request, moment)).toEqual({
      type: 'rejected',
      rejection: 'taskLocked',
    });
  });
});

describe('undoing a step set to Ready', () => {
  it('makes the step and its task Done again, with the time spent', () => {
    const dishes = checkOff(toCleanKitchen(), dishesId, 720);
    const completed = completeWithOpenSteps(dishes.task);
    const reopened = setReady(completed.task, dishesId);

    const undo = undoOf(reopened);

    expect(undo).toMatchObject({ type: 'undone', task: completed.task });
  });

  it('makes only the step done again when its task was open', () => {
    const dishes = checkOff(toCleanKitchen(), dishesId, 720);
    const ready = setReady(dishes.task, dishesId);

    expect(undoOf(ready)).toMatchObject({ type: 'undone', task: dishes.task });
  });

  it('is refused after another device finished the other step, which would leave no open step', () => {
    const dishes = checkOff(toCleanKitchen(), dishesId, 720);
    const ready = setReady(dishes.task, dishesId);
    const floor = checkOff(ready.task, floorId);

    const undo = undoOf({ ...ready, task: floor.task });

    expect(undo).toEqual({ type: 'refused', refusal: 'undoOutdated' });
  });

  it('keeps a task Done that another device completed with its open steps', () => {
    const dishes = checkOff(toCleanKitchen(), dishesId, 720);
    const ready = setReady(dishes.task, dishesId);
    const completed = completeWithOpenSteps(ready.task);

    const undo = undoOf({ ...ready, task: completed.task });

    expect(undo).toMatchObject({
      type: 'undone',
      isReopened: false,
      task: {
        status: 'done',
        completionCount: 1,
        steps: [{ status: 'done', timeSpentSeconds: 720 }, { status: 'ready' }],
      },
    });
  });
});

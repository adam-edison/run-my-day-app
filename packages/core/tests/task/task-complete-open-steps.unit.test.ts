import { describe, expect, it } from 'vitest';

import { applyProgressRestore } from '../../src/sync/sync';
import { toCompletionUndo } from '../../src/task/completion-undo.helpers';
import {
  checkOff,
  complete,
  completeWithOpenSteps,
  toCleanKitchen,
} from '../_fixtures/task/task-completion';
import { saveStatus } from '../_fixtures/task/status-save';

const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';

describe('completing a task with open steps', () => {
  it('keeps the finished loop and the time spent of a step that is still open', () => {
    const [dishes, floor] = toCleanKitchen().steps;
    const looped = toCleanKitchen({ steps: [{ ...dishes!, loopCount: 3 }, floor!] });
    const started = checkOff(looped, dishesId, 180);

    const { task } = completeWithOpenSteps(started.task);

    expect(task).toMatchObject({
      status: 'done',
      lastCompletedAt: '2026-12-17T08:00:00.000Z',
      completionCount: 1,
      steps: [
        { status: 'ready', timeSpentSeconds: 180, finishedLoops: 1 },
        { status: 'ready', timeSpentSeconds: null, finishedLoops: 0 },
      ],
    });
  });

  it('moves a daily task to its next date with every step Ready', () => {
    const due = { date: '2026-12-17', time: null, isOptional: false };
    const repeat = {
      type: 'dueDates' as const,
      ifMissed: 'oweAll' as const,
      rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
      ends: { type: 'never' as const },
    };
    const dishes = checkOff(toCleanKitchen({ due, repeat }), dishesId, 720);

    const { task } = completeWithOpenSteps(dishes.task);

    expect(task).toMatchObject({
      status: 'ready',
      due: { date: '2026-12-18' },
      completionCount: 1,
      steps: [
        { status: 'ready', timeSpentSeconds: null },
        { status: 'ready', timeSpentSeconds: null },
      ],
    });
  });

  it('is undone back to the status and the steps the task had before', () => {
    const dishes = checkOff(toCleanKitchen({ status: 'started' }), dishesId, 720);
    const completed = completeWithOpenSteps(dishes.task);

    const undo = toCompletionUndo(completed.task, completed.completion);

    expect(undo).toMatchObject({ type: 'undone', task: dishes.task });
  });
});

describe('an undo that arrives after other changes', () => {
  it('opens the steps again and keeps the task Done with the 1 completion of another device', () => {
    const first = completeWithOpenSteps(toCleanKitchen());
    const second = complete(first.task);

    const undo = toCompletionUndo(second.task, second.completion);

    expect(second.task.steps.map(step => step.status)).toEqual(['done', 'done']);
    expect(undo).toMatchObject({
      type: 'undone',
      isReopened: false,
      task: {
        status: 'done',
        completionCount: 1,
        steps: [{ status: 'ready' }, { status: 'ready' }],
      },
    });
  });

  it('forgets the status before Done when an older app version sends the undo', () => {
    const { task } = complete(toCleanKitchen({ status: 'started' }));

    const undone = applyProgressRestore(task, {
      id: task.id,
      status: 'started',
      steps: [],
      due: null,
      repeat: null,
      lastCompletedAt: null,
    });

    expect(task.statusBeforeDone).toBe('started');
    expect(undone).toMatchObject({
      type: 'changed',
      task: { status: 'started', statusBeforeDone: undefined },
    });
  });
});

describe('an archived task that was completed with open steps', () => {
  it('goes back to Ready with no time spent on its done step', () => {
    const dishes = checkOff(toCleanKitchen(), dishesId, 720);
    const { task } = completeWithOpenSteps(dishes.task);
    const archived = saveStatus(task, 'archived');

    const restored = saveStatus(archived, 'ready');

    expect(archived.steps).toEqual(task.steps);
    expect(restored).toMatchObject({
      status: 'ready',
      steps: [
        { status: 'ready', timeSpentSeconds: null },
        { status: 'ready', timeSpentSeconds: null },
      ],
    });
  });

  it('keeps the done step of a task that was never completed', () => {
    const dishes = checkOff(toCleanKitchen(), dishesId, 720);
    const archived = saveStatus(dishes.task, 'archived');

    const restored = saveStatus(archived, 'ready');

    expect(restored.steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 720 });
  });

  it('keeps the done step of a task that was completed and then moved back before the archive', () => {
    const completed = complete(toCleanKitchen());
    const movedBack = saveStatus(completed.task, 'ready');
    const dishes = checkOff(movedBack, dishesId, 720);
    const archived = saveStatus(dishes.task, 'archived');

    const restored = saveStatus(archived, 'ready');

    expect(restored.steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 720 });
  });
});

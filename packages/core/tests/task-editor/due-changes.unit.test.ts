import { describe, expect, it } from 'vitest';

import { parseTaskChanges, toTaskChangeErrors } from '../../src/task-editor/task-changes.helpers';
describe('due date and time in the task editor', () => {
  it('saves a due date with a due time', () => {
    const stepId = '2b4e6a8c-1d3f-4a5b-9c7d-8e0f1a2b3c4d';
    const steps = [
      {
        key: stepId,
        title: 'Submit form',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      priority: 'none',
      categoryId: null,
      tagIds: [],
      notes: '',
      groups: [],
      steps,
      due: { date: ' 2026-12-18 ', time: '17:00', isOptional: false },
      repeat: null,
    });

    expect(changes.data?.due).toEqual({ date: '2026-12-18', time: '17:00', isOptional: false });
  });

  it('saves a due date without a time when the time is blank', () => {
    const stepId = '2b4e6a8c-1d3f-4a5b-9c7d-8e0f1a2b3c4d';
    const steps = [
      {
        key: stepId,
        title: 'Submit form',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      priority: 'none',
      categoryId: null,
      tagIds: [],
      notes: '',
      groups: [],
      steps,
      due: { date: '2026-12-18', time: '', isOptional: false },
      repeat: null,
    });

    expect(changes.data?.due).toEqual({ date: '2026-12-18', time: null, isOptional: false });
  });

  it('clears the due date when both fields are blank', () => {
    const stepId = '2b4e6a8c-1d3f-4a5b-9c7d-8e0f1a2b3c4d';
    const steps = [
      {
        key: stepId,
        title: 'Submit form',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      priority: 'none',
      categoryId: null,
      tagIds: [],
      notes: '',
      groups: [],
      steps,
      due: { date: '', time: '', isOptional: false },
      repeat: null,
    });

    expect(changes.data?.due).toBeNull();
  });

  it('refuses a due time without a due date', () => {
    const stepId = '2b4e6a8c-1d3f-4a5b-9c7d-8e0f1a2b3c4d';
    const steps = [
      {
        key: stepId,
        title: 'Submit form',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      priority: 'none',
      categoryId: null,
      tagIds: [],
      notes: '',
      groups: [],
      steps,
      due: { date: '', time: '17:00', isOptional: false },
      repeat: null,
    });

    expect(toTaskChangeErrors(changes.error?.issues ?? [])).toEqual({
      titleError: null,
      notesError: null,
      stepsError: null,
      dueDateError: null,
      dueTimeError: 'Set the due date first.',
    });
  });

  it('refuses a date and a time that are not in the stated format', () => {
    const stepId = '2b4e6a8c-1d3f-4a5b-9c7d-8e0f1a2b3c4d';
    const steps = [
      {
        key: stepId,
        title: 'Submit form',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
        status: 'ready' as const,
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      priority: 'none',
      categoryId: null,
      tagIds: [],
      notes: '',
      groups: [],
      steps,
      due: { date: '18/12/2026', time: '5pm', isOptional: false },
      repeat: null,
    });

    expect(toTaskChangeErrors(changes.error?.issues ?? [])).toEqual({
      titleError: null,
      notesError: null,
      stepsError: null,
      dueDateError: 'Enter the date as year-month-day, such as 2026-12-18.',
      dueTimeError: 'Enter the time as hours:minutes, such as 17:00.',
    });
  });
});

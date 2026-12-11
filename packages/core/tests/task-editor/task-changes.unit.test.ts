import { describe, expect, it } from 'vitest';

import {
  hasTaskChanges,
  parseTaskChanges,
  toTaskChangeErrors,
} from '../../src/task-editor/task-changes.helpers';

describe('unsaved task changes', () => {
  it('finds none when the title and steps match the saved task', () => {
    const id = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      title: 'Clean kitchen',
      steps: [
        {
          id,
          title: 'Dishes',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const steps = [
      { key: id, id, title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
    ];
    const due = { date: '', time: '' };

    expect(hasTaskChanges(task, { title: 'Clean kitchen', status: 'ready', steps, due })).toBe(
      false
    );
  });

  it('finds a changed step estimate', () => {
    const id = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      title: 'Clean kitchen',
      steps: [
        {
          id,
          title: 'Dishes',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const steps = [
      { key: id, id, title: 'Dishes', estimateSeconds: 300, status: 'ready' as const },
    ];
    const due = { date: '', time: '' };

    expect(hasTaskChanges(task, { title: 'Clean kitchen', status: 'ready', steps, due })).toBe(
      true
    );
  });

  it('finds a changed title', () => {
    const id = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: null,
      title: 'Clean kitchen',
      steps: [
        {
          id,
          title: 'Dishes',
          estimateSeconds: 600,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const steps = [
      { key: id, id, title: 'Dishes', estimateSeconds: 600, status: 'ready' as const },
    ];
    const due = { date: '', time: '' };

    expect(hasTaskChanges(task, { title: 'Clean the kitchen', status: 'ready', steps, due })).toBe(
      true
    );
  });

  it('finds a due time added to a saved due date', () => {
    const id = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f';
    const task = {
      id: '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      due: { date: '2026-12-18', time: null },
      title: 'Submit form',
      steps: [
        {
          id,
          title: 'Submit form',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const steps = [
      { key: id, id, title: 'Submit form', estimateSeconds: 300, status: 'ready' as const },
    ];

    expect(
      hasTaskChanges(task, {
        title: 'Submit form',
        status: 'ready',
        steps,
        due: { date: '2026-12-18', time: '' },
      })
    ).toBe(false);
    expect(
      hasTaskChanges(task, {
        title: 'Submit form',
        status: 'ready',
        steps,
        due: { date: '2026-12-18', time: '17:00' },
      })
    ).toBe(true);
  });
});

describe('due date and time in the task editor', () => {
  it('saves a due date with a due time', () => {
    const steps = [
      { key: 'new-1', title: 'Submit form', estimateSeconds: 300, status: 'ready' as const },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      steps,
      due: { date: ' 2026-12-18 ', time: '17:00' },
    });

    expect(changes.data?.due).toEqual({ date: '2026-12-18', time: '17:00' });
  });

  it('saves a due date without a time when the time is blank', () => {
    const steps = [
      { key: 'new-1', title: 'Submit form', estimateSeconds: 300, status: 'ready' as const },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      steps,
      due: { date: '2026-12-18', time: '' },
    });

    expect(changes.data?.due).toEqual({ date: '2026-12-18', time: null });
  });

  it('clears the due date when both fields are blank', () => {
    const steps = [
      { key: 'new-1', title: 'Submit form', estimateSeconds: 300, status: 'ready' as const },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      steps,
      due: { date: '', time: '' },
    });

    expect(changes.data?.due).toBeNull();
  });

  it('refuses a due time without a due date', () => {
    const steps = [
      { key: 'new-1', title: 'Submit form', estimateSeconds: 300, status: 'ready' as const },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      steps,
      due: { date: '', time: '17:00' },
    });

    expect(toTaskChangeErrors(changes.error?.issues ?? [])).toEqual({
      titleError: null,
      stepsError: null,
      dueDateError: null,
      dueTimeError: 'Enter a due date for this time.',
    });
  });

  it('refuses a date and a time that are not in the stated format', () => {
    const steps = [
      { key: 'new-1', title: 'Submit form', estimateSeconds: 300, status: 'ready' as const },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      steps,
      due: { date: '18/12/2026', time: '5pm' },
    });

    expect(toTaskChangeErrors(changes.error?.issues ?? [])).toEqual({
      titleError: null,
      stepsError: null,
      dueDateError: 'Enter the date as year-month-day, such as 2026-12-18.',
      dueTimeError: 'Enter the time as hours:minutes, such as 17:00.',
    });
  });
});

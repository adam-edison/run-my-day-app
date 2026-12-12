import { describe, expect, it } from 'vitest';

import { parseTaskChanges, toTaskChangeErrors } from '../../src/task-editor/task-changes.helpers';
import { emptyRepeatDraft } from '../../src/task/task';
describe('due date and time in the task editor', () => {
  it('saves a due date with a due time', () => {
    const stepId = '2b4e6a8c-1d3f-4a5b-9c7d-8e0f1a2b3c4d';
    const steps = [
      { key: stepId, title: 'Submit form', estimateSeconds: 300, status: 'ready' as const },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      repeat: emptyRepeatDraft,
      steps,
      due: { date: ' 2026-12-18 ', time: '17:00' },
    });

    expect(changes.data?.due).toEqual({ date: '2026-12-18', time: '17:00' });
  });

  it('saves a due date without a time when the time is blank', () => {
    const stepId = '2b4e6a8c-1d3f-4a5b-9c7d-8e0f1a2b3c4d';
    const steps = [
      { key: stepId, title: 'Submit form', estimateSeconds: 300, status: 'ready' as const },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      repeat: emptyRepeatDraft,
      steps,
      due: { date: '2026-12-18', time: '' },
    });

    expect(changes.data?.due).toEqual({ date: '2026-12-18', time: null });
  });

  it('clears the due date when both fields are blank', () => {
    const stepId = '2b4e6a8c-1d3f-4a5b-9c7d-8e0f1a2b3c4d';
    const steps = [
      { key: stepId, title: 'Submit form', estimateSeconds: 300, status: 'ready' as const },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      repeat: emptyRepeatDraft,
      steps,
      due: { date: '', time: '' },
    });

    expect(changes.data?.due).toBeNull();
  });

  it('refuses a due time without a due date', () => {
    const stepId = '2b4e6a8c-1d3f-4a5b-9c7d-8e0f1a2b3c4d';
    const steps = [
      { key: stepId, title: 'Submit form', estimateSeconds: 300, status: 'ready' as const },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      repeat: emptyRepeatDraft,
      steps,
      due: { date: '', time: '17:00' },
    });

    expect(toTaskChangeErrors(changes.error?.issues ?? [])).toEqual({
      titleError: null,
      stepsError: null,
      dueDateError: null,
      dueTimeError: 'Enter a due date for this time.',
      repeatError: null,
    });
  });

  it('refuses a date and a time that are not in the stated format', () => {
    const stepId = '2b4e6a8c-1d3f-4a5b-9c7d-8e0f1a2b3c4d';
    const steps = [
      { key: stepId, title: 'Submit form', estimateSeconds: 300, status: 'ready' as const },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      repeat: emptyRepeatDraft,
      steps,
      due: { date: '18/12/2026', time: '5pm' },
    });

    expect(toTaskChangeErrors(changes.error?.issues ?? [])).toEqual({
      titleError: null,
      stepsError: null,
      dueDateError: 'Enter the date as year-month-day, such as 2026-12-18.',
      dueTimeError: 'Enter the time as hours:minutes, such as 17:00.',
      repeatError: null,
    });
  });
});

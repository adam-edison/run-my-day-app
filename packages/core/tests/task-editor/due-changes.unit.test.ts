import { describe, expect, it } from 'vitest';

import { emptyRepeatDraft } from '../../src/task/repeat-draft.helpers';
import {
  keepUnsavedChange,
  parseTaskChanges,
  toTaskChangeErrors,
} from '../../src/task-editor/task-changes.helpers';

describe('due date and time in the task editor', () => {
  it('saves a due date with a due time', () => {
    const steps = [
      { key: 'new-1', title: 'Submit form', estimateSeconds: 300, status: 'ready' as const },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      priority: 'none',
      notes: '',
      steps,
      due: { date: ' 2026-12-18 ', time: '17:00' },
      repeat: emptyRepeatDraft,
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
      priority: 'none',
      notes: '',
      steps,
      due: { date: '2026-12-18', time: '' },
      repeat: emptyRepeatDraft,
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
      priority: 'none',
      notes: '',
      steps,
      due: { date: '', time: '' },
      repeat: emptyRepeatDraft,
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
      priority: 'none',
      notes: '',
      steps,
      due: { date: '', time: '17:00' },
      repeat: emptyRepeatDraft,
    });

    expect(toTaskChangeErrors(changes.error?.issues ?? [])).toEqual({
      titleError: null,
      notesError: null,
      stepsError: null,
      dueDateError: null,
      dueTimeError: 'Enter a due date for this time.',
      repeatError: null,
      repeatEndsError: null,
    });
  });

  it('refuses a date and a time that are not in the stated format', () => {
    const steps = [
      { key: 'new-1', title: 'Submit form', estimateSeconds: 300, status: 'ready' as const },
    ];

    const changes = parseTaskChanges({
      title: 'Submit form',
      status: 'ready',
      priority: 'none',
      notes: '',
      steps,
      due: { date: '18/12/2026', time: '5pm' },
      repeat: emptyRepeatDraft,
    });

    expect(toTaskChangeErrors(changes.error?.issues ?? [])).toEqual({
      titleError: null,
      notesError: null,
      stepsError: null,
      dueDateError: 'Enter the date as year-month-day, such as 2026-12-18.',
      dueTimeError: 'Enter the time as hours:minutes, such as 17:00.',
      repeatError: null,
      repeatEndsError: null,
    });
  });
});

describe('a draft after the server moves a saved value', () => {
  it('takes the moved due date when the draft still shows the saved one', () => {
    const draft = { date: '2026-06-01', time: '' };
    const saved = { date: '2026-06-01', time: '' };
    const moved = { date: '2026-06-08', time: '' };

    expect(keepUnsavedChange(draft, saved, moved)).toEqual({ date: '2026-06-08', time: '' });
  });

  it('keeps a due date the user typed and has not saved', () => {
    const draft = { date: '2026-06-03', time: '' };
    const saved = { date: '2026-06-01', time: '' };
    const moved = { date: '2026-06-08', time: '' };

    expect(keepUnsavedChange(draft, saved, moved)).toEqual({ date: '2026-06-03', time: '' });
  });
});

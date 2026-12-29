import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toCleanKitchen } from '../_fixtures/task/task-completion';
import { toZoneMoment } from '../_fixtures/task/zone-moment';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';
import { createSavingTask } from '../_fixtures/task-editor/saving-task';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('time zone of a due time in the task editor machine', () => {
  it('saves "Wherever I am", brings the time zone back on undo, and removes it again on redo', async () => {
    const due = { date: '2026-12-22', time: '09:00', isOptional: false };
    const task = toCleanKitchen({ due: { ...due, timeZone: 'America/New_York' } });
    const saveTask = createSavingTask(
      task,
      toZoneMoment('Europe/London', '2026-12-21T12:00:00.000Z')
    );
    const { actor } = await startReadyEditor({ task, saveTask });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'dueChanged', draft: { ...draft, due }, timing: 'tapped' });
    await vi.advanceTimersByTimeAsync(1000);
    const changed = actor.getSnapshot().context.savedDraft.due;
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(1000);
    const undone = actor.getSnapshot().context.savedDraft.due;
    actor.send({ type: 'redoRequested' });
    await vi.advanceTimersByTimeAsync(1000);
    const redone = actor.getSnapshot().context.savedDraft.due;

    expect(changed).toEqual(due);
    expect(undone).toEqual({ ...due, timeZone: 'America/New_York' });
    expect(redone).toEqual(due);
  });
});

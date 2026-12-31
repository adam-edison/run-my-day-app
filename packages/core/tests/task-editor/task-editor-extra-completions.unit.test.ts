import { describe, expect, it, vi } from 'vitest';

import { applyTaskCompletion } from '../../src/sync/sync';
import { type TaskEditorApiInterface, toTaskEditorStatus } from '../../src/task-editor/task-editor';
import { toTwoDeviceStep, toTwoDeviceTask } from '../_fixtures/sync/two-device-task';
import { toMoment } from '../_fixtures/task/device-moment';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

const sitId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const editEventId = '5d0c8f1e-2a3b-4c5d-8e6f-7a8b9c0d1e2f';

describe('extra completions in the task editor', () => {
  it('saves only the setting that was turned on, saves it off after an undo, and redoes it', async () => {
    const task = toTwoDeviceTask('Meditate', [toTwoDeviceStep(sitId, 'Sit')]);
    const { actor, taskApi } = await startReadyEditor({ task });
    const draft = { ...actor.getSnapshot().context.draft, extraCompletions: true };

    actor.send({ type: 'extraCompletionsChanged', draft });
    await vi.waitFor(() => expect(actor.getSnapshot().context.sentDraft).toBeNull());
    actor.send({ type: 'undoRequested' });

    expect(actor.getSnapshot().context.draft.extraCompletions).toBe(false);
    await vi.waitFor(() =>
      expect(vi.mocked(taskApi.saveTask).mock.calls.map(([request]) => request)).toEqual([
        { id: task.id, editEventId, extraCompletions: true },
        { id: task.id, editEventId, extraCompletions: false },
      ])
    );

    actor.send({ type: 'redoRequested' });
    expect(actor.getSnapshot().context.draft.extraCompletions).toBe(true);
  });

  it('shows the move to the next due date when the setting is off and the next date is the same date', async () => {
    const task = {
      ...toTwoDeviceTask('Water plants', [toTwoDeviceStep(sitId, 'Fill the can')]),
      due: { date: '2026-12-19', time: null, isOptional: false },
      repeat: {
        type: 'completionDate' as const,
        interval: 1,
        unit: 'days' as const,
        ends: { type: 'never' as const },
      },
    };
    const completion = applyTaskCompletion(
      task,
      { id: task.id },
      toMoment('2026-12-18T19:20:00.000Z')
    );
    const completedTask = completion.type === 'changed' ? completion.task : task;
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockResolvedValue({ type: 'completed', task: completedTask });
    const { actor } = await startReadyEditor({ task, completeTask });

    actor.send({ type: 'taskCompleteConfirmed' });

    await vi.waitFor(() =>
      expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('moving')
    );
    expect(completedTask.due).toEqual(task.due);
  });

  it('shows at once that the due date stayed, with no completed due date, and can undo the completion', async () => {
    const task = {
      ...toTwoDeviceTask('Meditate', [toTwoDeviceStep(sitId, 'Sit')]),
      due: { date: '2026-12-19', time: null, isOptional: false },
      extraCompletions: true,
    };
    const completion = applyTaskCompletion(
      task,
      { id: task.id },
      toMoment('2026-12-18T19:20:00.000Z')
    );
    const completedTask = completion.type === 'changed' ? completion.task : task;
    const completeTask = vi
      .fn<TaskEditorApiInterface['completeTask']>()
      .mockResolvedValue({ type: 'completed', task: completedTask });
    const { actor } = await startReadyEditor({ task, completeTask });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.waitFor(() =>
      expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('stayed')
    );

    expect(actor.getSnapshot().context.draft).toMatchObject({
      status: 'ready',
      due: { date: '2026-12-19' },
    });
    expect(toTaskEditorStatus(actor.getSnapshot()).canUndo).toBe(true);

    actor.send({ type: 'completionClosed' });

    expect(toTaskEditorStatus(actor.getSnapshot()).completionPhase).toBe('hidden');
  });
});

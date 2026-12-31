import { describe, expect, it, vi } from 'vitest';

import { changeStepAnnouncesStartDraft } from '../../src/task-editor/task-editor';
import { toTwoDeviceStep, toTwoDeviceTask } from '../_fixtures/sync/two-device-task';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

const draftStepId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';

describe('the announcement settings in the task editor', () => {
  it('saves only the changed setting of the step, and undoes and redoes it', async () => {
    const task = toTwoDeviceTask('Write report', [toTwoDeviceStep(draftStepId, 'Draft')]);
    const { actor, taskApi } = await startReadyEditor({ task });
    const draft = actor.getSnapshot().context.draft;
    const steps = changeStepAnnouncesStartDraft(draft.steps, draftStepId, false);

    actor.send({ type: 'stepsChanged', draft: { ...draft, steps }, timing: 'tapped' });

    expect(actor.getSnapshot().context.draft.steps).toMatchObject([{ announcesStart: false }]);
    expect(taskApi.saveTask).toHaveBeenLastCalledWith(
      {
        id: task.id,
        editEventId: '5d0c8f1e-2a3b-4c5d-8e6f-7a8b9c0d1e2f',
        stepChanges: {
          groups: { added: [], changed: [], deletedIds: [] },
          steps: {
            added: [],
            changed: [{ id: draftStepId, announcesStart: false }],
            deletedIds: [],
          },
        },
      },
      expect.any(AbortSignal)
    );

    actor.send({ type: 'undoRequested' });
    expect(actor.getSnapshot().context.draft.steps).toMatchObject([{ announcesStart: true }]);

    actor.send({ type: 'redoRequested' });
    expect(actor.getSnapshot().context.draft.steps).toMatchObject([{ announcesStart: false }]);
  });

  it('saves only the changed setting of the task, and saves it on again after an undo', async () => {
    const task = toTwoDeviceTask('Write report', [toTwoDeviceStep(draftStepId, 'Draft')]);
    const { actor, taskApi } = await startReadyEditor({ task });
    const editEventId = '5d0c8f1e-2a3b-4c5d-8e6f-7a8b9c0d1e2f';
    const draft = { ...actor.getSnapshot().context.draft, announcesResuming: false };

    actor.send({ type: 'announcesResumingChanged', draft });
    await vi.waitFor(() => expect(actor.getSnapshot().context.sentDraft).toBeNull());
    actor.send({ type: 'undoRequested' });

    expect(actor.getSnapshot().context.draft.announcesResuming).toBe(true);
    await vi.waitFor(() =>
      expect(vi.mocked(taskApi.saveTask).mock.calls.map(([request]) => request)).toEqual([
        { id: task.id, editEventId, announcesResuming: false },
        { id: task.id, editEventId, announcesResuming: true },
      ])
    );

    actor.send({ type: 'redoRequested' });
    expect(actor.getSnapshot().context.draft.announcesResuming).toBe(false);
  });
});

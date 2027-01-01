import { describe, expect, it } from 'vitest';

import type { StartSound } from '../../src/task/task';
import { changeStepStartSoundsDraft } from '../../src/task-editor/task-editor';
import { toTwoDeviceStep, toTwoDeviceTask } from '../_fixtures/sync/two-device-task';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';

const plankId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const magicId = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c02';
const announcement: StartSound = { id: plankId, type: 'announcement' };
const magic: StartSound = { id: magicId, type: 'builtInSound', name: 'magic' };

describe('the sounds of a step in the task editor', () => {
  it('saves only the sound that you added, and undoes and redoes it', async () => {
    const task = toTwoDeviceTask('Workout', [toTwoDeviceStep(plankId, 'Plank')]);
    const { actor, taskApi } = await startReadyEditor({ task });
    const draft = actor.getSnapshot().context.draft;
    const steps = changeStepStartSoundsDraft(draft.steps, plankId, [magic, announcement]);

    actor.send({ type: 'stepsChanged', draft: { ...draft, steps }, timing: 'tapped' });

    expect(taskApi.saveTask).toHaveBeenLastCalledWith(
      {
        id: task.id,
        editEventId: '5d0c8f1e-2a3b-4c5d-8e6f-7a8b9c0d1e2f',
        stepChanges: {
          groups: { added: [], changed: [], deletedIds: [] },
          steps: {
            added: [],
            changed: [
              {
                id: plankId,
                startSoundChanges: {
                  added: [magic],
                  deletedIds: [],
                  order: { ids: [magicId, plankId], isReordered: false },
                },
              },
            ],
            deletedIds: [],
          },
        },
      },
      expect.any(AbortSignal)
    );

    actor.send({ type: 'undoRequested' });
    expect(actor.getSnapshot().context.draft.steps).toMatchObject([
      { startSounds: [announcement] },
    ]);

    actor.send({ type: 'redoRequested' });
    expect(actor.getSnapshot().context.draft.steps).toMatchObject([
      { startSounds: [magic, announcement] },
    ]);
  });
});

import { describe, expect, it } from 'vitest';

import { toStepChanges } from '../../src/activity-log/step-events.helpers';
import { listHistoryEntries, toHistoryDays } from '../../src/history-screen/history-screen';
import type { SavedRoutine } from '../../src/routine/routine';
import { changeStepMusicDraft, pasteItems } from '../../src/task-editor/task-editor';
import { isDoneStepChanged } from '../../src/task/done-step.helpers';
import { keepStepSettings } from '../../src/task/task-progress.helpers';
import {
  startReadyRoutineEditor,
  toRoutine,
} from '../_fixtures/routine-editor/ready-routine-editor';
import { saveRoutineOnServer } from '../_fixtures/sync/two-device-routine';
import { saveOnServer, toTwoDeviceStep, toTwoDeviceTask } from '../_fixtures/sync/two-device-task';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';
import { toGroupedStep } from '../_fixtures/task-editor/grouped-step';
import { toKeyMaker, toPlainItems, toTaskDraft } from '../_fixtures/task-editor/task-draft';

const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const kitchen = {
  type: 'playlist' as const,
  playlistId: '9b2d4f6a-1c3e-4a5b-8d7f-0e1a2b3c4d5e',
};
const silence = { type: 'silence' as const };
const alreadyPlaying = { type: 'alreadyPlaying' as const };
const nothing = { added: [], changed: [], deletedIds: [] };

describe('the music of a step', () => {
  it('changes the music of the step, and undoes and redoes it', async () => {
    const task = toTwoDeviceTask('Clean kitchen', [toTwoDeviceStep(dishesId, 'Dishes')]);
    const { actor } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;
    const steps = changeStepMusicDraft(draft.steps, dishesId, kitchen);

    actor.send({ type: 'stepsChanged', draft: { ...draft, steps }, timing: 'tapped' });
    const changed = actor.getSnapshot().context.draft.steps[0]?.music;
    actor.send({ type: 'undoRequested' });
    const undone = actor.getSnapshot().context.draft.steps[0]?.music;
    actor.send({ type: 'redoRequested' });
    const redone = actor.getSnapshot().context.draft.steps[0]?.music;

    expect([changed, redone]).toEqual([kitchen, kitchen]);
    expect(undone ?? alreadyPlaying).toEqual(alreadyPlaying);
  });

  it('pastes a copied step with the same music', () => {
    const dishes = { ...toGroupedStep('Dishes', null), music: kitchen };

    const pasted = pasteItems(toTaskDraft([]), {
      position: { type: 'end' },
      copiedItems: toPlainItems([dishes]),
      toKey: toKeyMaker('pasted'),
    }).steps;

    expect(pasted).toEqual([{ ...dishes, key: 'pasted-0' }]);
  });

  it('keeps the saved music of a step that is saved without one, and takes a sent one', () => {
    const saved = [{ ...toTwoDeviceStep(dishesId, 'Dishes'), music: kitchen }];
    const request = { id: dishesId, title: 'Wash dishes', estimateSeconds: 300 };

    const [kept] = keepStepSettings(saved, [request]);
    const [taken] = keepStepSettings(saved, [{ ...request, music: silence }]);

    expect([kept?.music, taken?.music]).toEqual([kitchen, silence]);
  });

  it('counts other music on a Done step as a change to that step, but not missing music', () => {
    const done = { ...toTwoDeviceStep(dishesId, 'Dishes'), status: 'done' as const };
    const { id, title, estimateSeconds, loopCount, waitForDone } = done;
    const request = { id, title, estimateSeconds, loopCount, waitForDone };

    expect(isDoneStepChanged([done], [{ ...request, music: silence }])).toBe(true);
    expect(isDoneStepChanged([done], [{ ...request, music: alreadyPlaying }])).toBe(false);
  });

  it('keeps the music from one device and the new title from the other', () => {
    const task = toTwoDeviceTask('Clean kitchen', [toTwoDeviceStep(dishesId, 'Dishes')]);

    const withMusic = saveOnServer(task, {
      stepChanges: {
        groups: nothing,
        steps: { ...nothing, changed: [{ id: dishesId, music: kitchen }] },
      },
    });
    const both = saveOnServer(withMusic, {
      stepChanges: {
        groups: nothing,
        steps: { ...nothing, changed: [{ id: dishesId, title: 'Wash dishes' }] },
      },
    });

    expect(both.steps).toMatchObject([{ title: 'Wash dishes', music: kitchen }]);
  });

  it('records the names of the old and the new music', () => {
    const track = {
      title: 'Green Hour',
      artist: null,
      album: null,
      lengthInSeconds: 180,
      fileName: 'green-hour.mp3',
    };
    const dishes = toTwoDeviceStep(dishesId, 'Dishes');
    const before = toTwoDeviceTask('Clean kitchen', [{ ...dishes, music: kitchen }]);
    const after = { ...before, steps: [{ ...dishes, music: { type: 'track' as const, track } }] };

    const playlists = [{ id: kitchen.playlistId, name: 'Kitchen' }];
    const changes = toStepChanges({ before, after, ownSounds: [], playlists });

    expect(changes).toMatchObject([
      {
        before: { music: { type: 'playlist', name: 'Kitchen' } },
        after: { music: { type: 'track', title: 'Green Hour' } },
      },
    ]);
  });

  it('shows the old and the new music in History', () => {
    const days = toHistoryDays({
      events: [
        {
          id: '3c5e7a9b-2d4f-4b6c-8d0e-1f2a3b4c5d6e',
          occurredAt: '2026-12-18T10:00:00.000Z',
          itemType: 'step',
          itemId: dishesId,
          eventType: 'edited',
          changes: { music: { old: alreadyPlaying, new: { type: 'playlist', name: 'Kitchen' } } },
        },
      ],
      goingStepRuns: [],
      routines: [],
      tasks: [],
      dayAndTimeHistory: [],
      deviceTimeZone: 'UTC',
      now: '2026-12-18T12:00:00.000Z',
      filter: { search: '', range: 'allTime' },
    });

    expect(listHistoryEntries(days).flatMap(entry => entry.details.fields)).toEqual([
      {
        label: 'Music',
        type: 'change',
        before: { type: 'text', text: 'What is already playing' },
        after: { type: 'text', text: 'Kitchen' },
      },
    ]);
  });
});

describe('the music of a routine', () => {
  it('saves only the new playlist, and undoes and redoes it', async () => {
    const routine = toRoutine('Evening routine', []);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'settingsChanged', settings: { music: kitchen } });
    const changed = actor.getSnapshot().context.draft.music;
    actor.send({ type: 'undoRequested' });
    const undone = actor.getSnapshot().context.draft.music;
    actor.send({ type: 'redoRequested' });
    const redone = actor.getSnapshot().context.draft.music;

    expect(routineApi.saveRoutine).toHaveBeenCalledWith(
      { id: routine.id, music: kitchen },
      expect.any(AbortSignal)
    );
    expect([changed, redone]).toEqual([kitchen, kitchen]);
    expect(undone ?? alreadyPlaying).toEqual(alreadyPlaying);
  });

  it('does not change the music of an archived routine', async () => {
    const routine = { ...toRoutine('Evening routine', []), isArchived: true };
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'settingsChanged', settings: { music: kitchen } });

    expect(actor.getSnapshot().context.draft.music).not.toEqual(kitchen);
    expect(routineApi.saveRoutine).not.toHaveBeenCalled();
  });

  it('keeps the music from one device and the new name from the other', () => {
    const routine: SavedRoutine = {
      id: '2a3b4c5d-6e7f-4a8b-9c0d-1e2f3a4b5c6d',
      createdAt: '2026-12-15T06:00:00.000Z',
      name: 'Evening routine',
      isArchived: false,
      lastRunAt: null,
      entries: [],
    };

    const withMusic = saveRoutineOnServer(routine, [], { music: kitchen });
    const renamed = saveRoutineOnServer(withMusic, [], { name: 'Late routine' });

    expect(renamed).toMatchObject({ name: 'Late routine', music: kitchen });
  });
});

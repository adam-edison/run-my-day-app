import { describe, expect, it, vi } from 'vitest';

import { toRoutineEditorState } from '../../src/routine-editor/routine-editor';
import { toView } from '../_fixtures/routine/routine-views';
import {
  startReadyRoutineEditor,
  toEntryNames,
  toRoutine,
  toTask,
} from '../_fixtures/routine-editor/ready-routine-editor';

describe('routine editor with task views', () => {
  it('has the views of the account once it is ready, adds a chosen view, and saves it by its ID', async () => {
    const housework = { ...toView('Housework'), tasks: [toTask('Dust', 600)] };
    const shower = toTask('Shower', 600);
    const morning = toRoutine('Morning routine', [shower]);
    const { actor, routineApi } = await startReadyRoutineEditor({
      routine: morning,
      views: [housework],
    });
    const readyState = toRoutineEditorState(actor.getSnapshot());
    expect(readyState.views).toEqual([housework]);

    actor.send({ type: 'viewChosen', view: housework });

    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledTimes(1));
    const [request] = vi.mocked(routineApi.saveRoutine).mock.calls[0]!;
    const state = toRoutineEditorState(actor.getSnapshot());
    expect(toEntryNames(state.entries)).toEqual(['Shower', 'Housework']);
    expect(request.entryChanges?.added).toEqual([
      { id: expect.any(String), taskViewId: housework.id },
    ]);
  });

  it('takes an added view out with an undo, and puts it back with a redo', async () => {
    const housework = { ...toView('Housework'), tasks: [] };
    const shower = toTask('Shower', 600);
    const morning = toRoutine('Morning routine', [shower]);
    const { actor } = await startReadyRoutineEditor({
      routine: morning,
      tasks: [shower],
      views: [housework],
    });

    actor.send({ type: 'viewChosen', view: housework });
    actor.send({ type: 'undoRequested' });
    const undone = toRoutineEditorState(actor.getSnapshot());
    actor.send({ type: 'redoRequested' });
    const redone = toRoutineEditorState(actor.getSnapshot());

    expect(toEntryNames(undone.entries)).toEqual(['Shower']);
    expect(toEntryNames(redone.entries)).toEqual(['Shower', 'Housework']);
  });
});

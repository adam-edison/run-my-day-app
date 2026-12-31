import { describe, expect, it, vi } from 'vitest';

import {
  type RoutineEditorApiInterface,
  toRoutineEditorState,
} from '../../src/routine-editor/routine-editor';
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

  it('adds the same view twice, as two entries', async () => {
    const housework = { ...toView('Housework'), tasks: [] };
    const morning = toRoutine('Morning routine', []);
    const { actor } = await startReadyRoutineEditor({ routine: morning, views: [housework] });

    actor.send({ type: 'viewChosen', view: housework });
    actor.send({ type: 'viewChosen', view: housework });

    const { entries } = toRoutineEditorState(actor.getSnapshot());
    expect(toEntryNames(entries)).toEqual(['Housework', 'Housework']);
    expect(new Set(entries.map(entry => entry.key)).size).toBe(2);
  });

  it('shows the new name and tasks of a view that another device renamed', async () => {
    const chores = { ...toView('Chores'), tasks: [] };
    const housework = { ...chores, name: 'Housework', tasks: [toTask('Dust', 600)] };
    const morning = toRoutine('Morning routine', [chores]);
    const { actor, routineApi } = await startReadyRoutineEditor({
      routine: morning,
      views: [chores],
    });
    routineApi.listRoutineViews.mockResolvedValue([housework]);

    actor.send({ type: 'refreshed' });

    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).entries).toMatchObject([
        { view: { name: 'Housework', tasks: [{ title: 'Dust' }] } },
      ])
    );
  });

  it('drops a view that another device deleted, and saves the move made here without it', async () => {
    const shower = toTask('Shower', 600);
    const stretch = toTask('Stretch', 300);
    const housework = { ...toView('Housework'), tasks: [] };
    const morning = toRoutine('Morning routine', [shower, housework, stretch]);
    const saveRoutine = vi
      .fn<RoutineEditorApiInterface['saveRoutine']>()
      .mockResolvedValueOnce({ type: 'rejected', rejection: 'entryMissing' })
      .mockResolvedValue({ type: 'saved', routine: morning });
    const { actor, routineApi } = await startReadyRoutineEditor({
      routine: morning,
      tasks: [shower, stretch],
      views: [housework],
      saveRoutine,
    });
    routineApi.listRoutineViews.mockResolvedValue([]);

    actor.send({ type: 'entryMoved', key: morning.entries[2]!.id, toIndex: 0 });

    await vi.waitFor(() => expect(saveRoutine).toHaveBeenCalledTimes(2));
    const { entries } = toRoutineEditorState(actor.getSnapshot());
    expect(toEntryNames(entries)).toEqual(['Stretch', 'Shower']);
  });
});

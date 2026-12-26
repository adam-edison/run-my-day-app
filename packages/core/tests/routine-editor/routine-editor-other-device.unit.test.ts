import { describe, expect, it, vi } from 'vitest';

import { toRoutineEditorState } from '../../src/routine-editor/routine-editor';
import {
  startReadyRoutineEditor,
  toEntryNames,
  toRoutine,
  toTask,
} from '../_fixtures/routine-editor/ready-routine-editor';

describe('changes from another device in the open routine editor', () => {
  it('shows a task added by another device while the name is typed, and saves only the name', async () => {
    const shower = toTask('Shower', 600);
    const vitamins = toTask('Vitamins', 60);
    const routine = toRoutine('Morning routine', [shower]);
    const added = { id: crypto.randomUUID(), task: vitamins };
    const { actor, routineApi } = await startReadyRoutineEditor({
      routine,
      tasks: [shower, vitamins],
    });
    routineApi.listRoutines.mockResolvedValue([
      { ...routine, entries: [...routine.entries, added] },
    ]);

    actor.send({ type: 'nameChanged', name: 'Early routine' });
    actor.send({ type: 'refreshed' });
    await vi.waitFor(() =>
      expect(toEntryNames(toRoutineEditorState(actor.getSnapshot()).entries)).toEqual([
        'Shower',
        'Vitamins',
      ])
    );
    actor.send({ type: 'archiveConfirmed' });
    actor.send({ type: 'leaveRequested' });

    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledOnce());
    expect(vi.mocked(routineApi.saveRoutine).mock.calls[0]?.[0]).toEqual({
      id: routine.id,
      name: 'Early routine',
    });
  });

  it('keeps an entry removed by another device away when the own move is undone', async () => {
    const shower = toTask('Shower', 600);
    const vitamins = toTask('Vitamins', 60);
    const stretch = toTask('Stretch', 300);
    const routine = toRoutine('Morning routine', [shower, vitamins, stretch]);
    const [showerEntry, vitaminsEntry, stretchEntry] = routine.entries;
    const { actor, routineApi } = await startReadyRoutineEditor({
      routine,
      tasks: [shower, vitamins, stretch],
    });
    routineApi.listRoutines.mockResolvedValue([
      { ...routine, entries: [vitaminsEntry!, showerEntry!] },
    ]);

    actor.send({ type: 'entryMoved', key: showerEntry!.id, toIndex: 1 });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).saveStatus).toBe('saved')
    );
    actor.send({ type: 'refreshed' });
    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).entries).toHaveLength(2)
    );
    actor.send({ type: 'undoRequested' });

    const { entries } = toRoutineEditorState(actor.getSnapshot());
    expect(toEntryNames(entries)).toEqual(['Shower', 'Vitamins']);
    expect(entries.map(entry => entry.key)).not.toContain(stretchEntry!.id);
  });

  it('shows that another device archived the routine', async () => {
    const routine = toRoutine('Morning routine', []);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });
    routineApi.listRoutines.mockResolvedValue([{ ...routine, isArchived: true }]);

    actor.send({ type: 'refreshed' });

    await vi.waitFor(() => expect(toRoutineEditorState(actor.getSnapshot()).isArchived).toBe(true));
  });
});

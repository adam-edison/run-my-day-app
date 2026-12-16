import { describe, expect, it, vi } from 'vitest';

import { toRoutineEditorState } from '../../src/routine-editor/routine-editor';
import type { RoutineEditorApiInterface } from '../../src/routine-editor/routine-editor';
import {
  startReadyRoutineEditor,
  toEntryNames,
  toRoutine,
  toTask,
} from '../_fixtures/routine-editor/ready-routine-editor';

describe('routine editor with routines inside routines', () => {
  it('adds a chosen routine as an entry and saves it by its routine ID', async () => {
    const cleaning = toRoutine('Cleaning routine', [toTask('Wipe counter', 300)]);
    const morning = toRoutine('Morning routine', [toTask('Shower', 600)]);
    const { actor, routineApi } = await startReadyRoutineEditor({
      routine: morning,
      routines: [cleaning, morning],
    });

    actor.send({ type: 'routineChosen', routine: cleaning });

    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledTimes(1));
    const [request] = vi.mocked(routineApi.saveRoutine).mock.calls[0]!;
    const state = toRoutineEditorState(actor.getSnapshot());
    expect(toEntryNames(state.entries)).toEqual(['Shower', 'Cleaning routine']);
    expect(request.entries[1]).toEqual({ routineId: cleaning.id });
  });

  it('names the routines that lead back after a refused save that would contain itself', async () => {
    const cleaning = toRoutine('Cleaning routine', []);
    const weekday = toRoutine('Weekday routine', []);
    const morning = toRoutine('Morning routine', [cleaning]);
    const weekdayNow = { ...weekday, entries: [{ id: 'entry', routine: morning }] };
    const saveRoutine = vi
      .fn<RoutineEditorApiInterface['saveRoutine']>()
      .mockResolvedValue({ type: 'rejected', rejection: 'containsItself' });
    const { actor, routineApi } = await startReadyRoutineEditor({
      routine: cleaning,
      routines: [cleaning, weekday, morning],
      saveRoutine,
    });
    routineApi.listRoutines.mockResolvedValue([cleaning, weekdayNow, morning]);

    actor.send({ type: 'routineChosen', routine: weekday });

    await vi.waitFor(() =>
      expect(toRoutineEditorState(actor.getSnapshot()).cycle).toEqual([
        'Cleaning routine',
        'Weekday routine',
        'Morning routine',
        'Cleaning routine',
      ])
    );
    const state = toRoutineEditorState(actor.getSnapshot());
    expect([state.rejection, toEntryNames(state.entries)]).toEqual([
      'containsItself',
      ['Weekday routine'],
    ]);
  });

  it('refuses to save a change that makes a routine holding this one longer than 24 hours', async () => {
    const short = toRoutine('Short routine', [toTask('Tidy desk', 1800)]);
    const long = toRoutine('Long routine', [toTask('Long work', 23 * 3600), short]);
    const hour = toTask('Read', 3600);
    const { actor, routineApi } = await startReadyRoutineEditor({
      routine: short,
      tasks: [hour],
      routines: [short, long],
    });

    actor.send({ type: 'taskChosen', task: hour });

    const state = toRoutineEditorState(actor.getSnapshot());
    expect(state.entriesError).toBe('Long routine would be longer than 24 hours.');
    expect(toEntryNames(state.entries)).toEqual(['Tidy desk', 'Read']);
    expect(routineApi.saveRoutine).not.toHaveBeenCalled();
  });

  it('refuses to save a routine that would make a routine holding it more than 3 deep', async () => {
    const counters = toRoutine('Counters routine', []);
    const kitchen = toRoutine('Kitchen routine', []);
    const cleaning = toRoutine('Cleaning routine', [kitchen]);
    const morning = toRoutine('Morning routine', [cleaning]);
    const { actor, routineApi } = await startReadyRoutineEditor({
      routine: kitchen,
      routines: [counters, kitchen, cleaning, morning],
    });

    actor.send({ type: 'routineChosen', routine: counters });

    const state = toRoutineEditorState(actor.getSnapshot());
    expect(state.entriesError).toBe(
      'Routines can nest at most 3 deep, counting the outer routine. ' +
        'Morning routine would be 4 deep.'
    );
    expect(routineApi.saveRoutine).not.toHaveBeenCalled();
  });
});

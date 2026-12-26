import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  type RoutineEditorApiInterface,
  toRoutineEditorState,
} from '../../src/routine-editor/routine-editor';
import {
  startReadyRoutineEditor,
  toRoutine,
  toTask,
} from '../_fixtures/routine-editor/ready-routine-editor';

afterEach(() => {
  vi.useRealTimers();
});

describe('routine editor autosave', () => {
  it('saves a typed name one second after the last key', async () => {
    const routine = toRoutine('Morning', []);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });
    vi.useFakeTimers();

    actor.send({ type: 'nameChanged', name: 'Morning r' });
    await vi.advanceTimersByTimeAsync(500);
    actor.send({ type: 'nameChanged', name: 'Morning routine' });
    await vi.advanceTimersByTimeAsync(999);
    const callsBeforeDelay = vi.mocked(routineApi.saveRoutine).mock.calls.length;
    await vi.advanceTimersByTimeAsync(1);

    expect(callsBeforeDelay).toBe(0);
    expect(vi.mocked(routineApi.saveRoutine).mock.calls.map(([request]) => request.name)).toEqual([
      'Morning routine',
    ]);
  });

  it('does not save a blank name and shows why', async () => {
    const routine = toRoutine('Morning routine', []);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'nameChanged', name: '' });

    const state = toRoutineEditorState(actor.getSnapshot());
    expect([state.saveStatus, state.nameError]).toEqual(['invalid', 'Enter a name.']);
    expect(routineApi.saveRoutine).not.toHaveBeenCalled();
  });

  it('does not save a routine longer than 24 hours and shows why', async () => {
    const workday = toTask('Workday', 86_000);
    const commute = toTask('Commute', 401);
    const routine = toRoutine('Long day', [workday]);
    const { actor, routineApi } = await startReadyRoutineEditor({
      routine,
      tasks: [workday, commute],
    });

    actor.send({ type: 'taskChosen', task: commute });

    const state = toRoutineEditorState(actor.getSnapshot());
    expect([state.saveStatus, state.entriesError]).toEqual([
      'invalid',
      'A routine can be at most 24 hours.',
    ]);
    expect(routineApi.saveRoutine).not.toHaveBeenCalled();
  });

  it('leaves once the server refuses the save that leaving waited for', async () => {
    const shower = toTask('Shower', 600);
    const routine = toRoutine('Morning routine', [shower]);
    const saveRoutine = vi
      .fn<RoutineEditorApiInterface['saveRoutine']>()
      .mockResolvedValue({ type: 'rejected', rejection: 'entryMissing' });
    const { actor } = await startReadyRoutineEditor({ routine, saveRoutine });

    actor.send({ type: 'nameChanged', name: 'Morning' });
    actor.send({ type: 'leaveRequested' });

    await vi.waitFor(() => expect(toRoutineEditorState(actor.getSnapshot()).phase).toBe('done'));
    expect(saveRoutine).toHaveBeenCalledTimes(1);
  });

  it('retries an unconfirmed save after one second', async () => {
    const routine = toRoutine('Morning routine', [toTask('Shower', 600), toTask('Vitamins', 60)]);
    const saveRoutine = vi
      .fn<RoutineEditorApiInterface['saveRoutine']>()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValue({ type: 'saved', routine });
    const { actor } = await startReadyRoutineEditor({ routine, saveRoutine });
    const [showerEntry] = actor.getSnapshot().context.draft.entries;
    vi.useFakeTimers();

    actor.send({ type: 'entryMoved', key: showerEntry!.key, toIndex: 1 });
    await vi.advanceTimersByTimeAsync(0);
    const statusAfterFailure = toRoutineEditorState(actor.getSnapshot()).saveStatus;
    await vi.advanceTimersByTimeAsync(1000);

    expect(statusAfterFailure).toBe('retrying');
    expect(toRoutineEditorState(actor.getSnapshot()).saveStatus).toBe('saved');
    expect(saveRoutine).toHaveBeenCalledTimes(2);
  });

  it('leaves at once when every change is saved', async () => {
    const routine = toRoutine('Morning routine', []);
    const { actor } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'leaveRequested' });

    expect(toRoutineEditorState(actor.getSnapshot()).phase).toBe('done');
  });

  it('asks before leaving with a name that cannot be saved', async () => {
    const routine = toRoutine('Morning routine', []);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });

    actor.send({ type: 'nameChanged', name: '' });
    actor.send({ type: 'leaveRequested' });
    const phaseWhileAsking = toRoutineEditorState(actor.getSnapshot()).phase;
    actor.send({ type: 'changesDiscarded' });

    expect([phaseWhileAsking, toRoutineEditorState(actor.getSnapshot()).phase]).toEqual([
      'confirmingLeave',
      'done',
    ]);
    expect(routineApi.saveRoutine).not.toHaveBeenCalled();
  });

  it('saves a restored draft right away', async () => {
    const shower = toTask('Shower', 600);
    const routine = toRoutine('Morning', []);
    const { actor, routineApi } = await startReadyRoutineEditor({ routine });
    const draft = { name: 'Morning stretch', entries: [{ key: 'kept-1', task: shower }] };

    actor.send({ type: 'draftRestored', saved: { name: 'Morning', entries: [] }, draft });

    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledOnce());
    const [request] = vi.mocked(routineApi.saveRoutine).mock.calls[0]!;
    expect([request.name, request.entryChanges?.added]).toEqual([
      'Morning stretch',
      [{ id: 'kept-1', taskId: shower.id }],
    ]);
  });
});

import { describe, expect, it, vi } from 'vitest';
import { createActor } from 'xstate';

import {
  createRoutineEditorMachine,
  toRoutineEditorState,
} from '../../src/routine-editor/routine-editor';
import { toRoutine } from '../_fixtures/routine-editor/ready-routine-editor';

describe('loading the routine editor', () => {
  it('finds a routine from another device when the newest data arrives', async () => {
    const routine = toRoutine('Evening routine', []);
    const routineApi = {
      listRoutines: vi.fn().mockResolvedValueOnce([]).mockResolvedValue([routine]),
      listRoutineViews: vi.fn().mockResolvedValue([]),
      getRoutine: vi
        .fn()
        .mockResolvedValueOnce({ type: 'rejected', rejection: 'notFound' })
        .mockResolvedValue({ type: 'loaded', routine }),
      saveRoutine: vi.fn(),
      archiveRoutine: vi.fn(),
      restoreRoutine: vi.fn(),
    };
    const taskApi = {
      listTasks: vi.fn().mockResolvedValue([]),
      createTask: vi.fn(),
      saveTask: vi.fn(),
      restoreProgress: vi.fn(),
    };
    const dayAndTimeApi = { listDayAndTimeHistory: vi.fn().mockResolvedValue([]) };
    const effects = {
      createKey: () => crypto.randomUUID(),
      clearTaskTitle: vi.fn(),
      readNow: () => '2026-12-16T15:00:00.000Z',
      readDeviceTimeZone: () => 'UTC',
    };
    const actor = createActor(
      createRoutineEditorMachine({ routineApi, taskApi, dayAndTimeApi }, effects, {
        id: routine.id,
      })
    ).start();
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('loadFailed'));
    expect(toRoutineEditorState(actor.getSnapshot()).rejection).toBe('notFound');

    actor.send({ type: 'refreshed' });

    await vi.waitFor(() => expect(actor.getSnapshot().matches('open')).toBe(true));
    expect(toRoutineEditorState(actor.getSnapshot())).toMatchObject({
      name: 'Evening routine',
      rejection: null,
    });
  });
});

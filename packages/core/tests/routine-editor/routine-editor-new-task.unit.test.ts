import { describe, expect, it, vi } from 'vitest';

import { toRoutineEditorState } from '../../src/routine-editor/routine-editor';
import type { TaskApiInterface } from '../../src/task-screen/task-screen.domain';
import {
  startReadyRoutineEditor,
  toRoutine,
  toSavedTaskTitles,
  toTask,
} from '../_fixtures/routine-editor/ready-routine-editor';

describe('a new task typed in the routine editor', () => {
  it('creates a new task from the typed title and adds it as an entry', async () => {
    const routine = toRoutine('Morning routine', []);
    const packBag = toTask('Pack gym bag', 300);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockResolvedValue({ type: 'created', task: packBag });
    const operationId = '6f9619ff-8b86-4011-b42d-00c04fc964ff';
    const { actor, routineApi } = await startReadyRoutineEditor({ routine, createTask });

    actor.send({ type: 'newTaskRequested', title: 'Pack gym bag', operationId });

    await vi.waitFor(() => expect(routineApi.saveRoutine).toHaveBeenCalledOnce());
    const state = toRoutineEditorState(actor.getSnapshot());
    expect(createTask.mock.calls[0]?.[0]).toEqual({
      title: 'Pack gym bag',
      operationId,
      due: { date: '2026-12-16', time: null, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    });
    expect(state.tasks.map(task => task.title)).toEqual(['Pack gym bag']);
    expect(toSavedTaskTitles(routineApi.saveRoutine, [packBag], routine)).toEqual([
      ['Pack gym bag'],
    ]);
  });
});

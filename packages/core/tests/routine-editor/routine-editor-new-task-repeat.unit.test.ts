import { describe, expect, it, vi } from 'vitest';

import type { TaskApiInterface } from '../../src/task-screen/task-screen.domain';
import { toNextOccurrence } from '../../src/task/next-occurrence.helpers';
import {
  startReadyRoutineEditor,
  toRoutine,
  toTask,
} from '../_fixtures/routine-editor/ready-routine-editor';

describe('new task added from the routine editor', () => {
  it('repeats Stretch daily from today, and moves it to Dec 17 after it is completed on Dec 16', async () => {
    const routine = toRoutine('Morning routine', []);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockResolvedValue({ type: 'created', task: toTask('Stretch', 300) });
    const { actor } = await startReadyRoutineEditor({
      routine,
      createTask,
      now: '2026-12-16T15:00:00.000Z',
    });

    actor.send({ type: 'newTaskRequested', title: 'Stretch' });

    await vi.waitFor(() => expect(createTask).toHaveBeenCalledOnce());
    const request = createTask.mock.calls[0]![0];
    const next = toNextOccurrence({
      repeat: request.repeat!,
      dueDate: request.due!.date,
      today: '2026-12-16',
      firstDayOfWeek: 'monday',
    });
    expect([request.due, request.repeat, next]).toEqual([
      { date: '2026-12-16', time: null },
      {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
      expect.objectContaining({ type: 'moved', dueDate: '2026-12-17' }),
    ]);
  });

  it('makes a task added at 02:00 due the day before, since the day starts at 04:00', async () => {
    const routine = toRoutine('Morning routine', []);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockResolvedValue({ type: 'created', task: toTask('Stretch', 300) });
    const { actor } = await startReadyRoutineEditor({
      routine,
      createTask,
      now: '2026-12-17T02:00:00.000Z',
    });

    actor.send({ type: 'newTaskRequested', title: 'Stretch' });

    await vi.waitFor(() => expect(createTask).toHaveBeenCalledOnce());
    expect(createTask.mock.calls[0]![0].due).toEqual({ date: '2026-12-16', time: null });
  });
});

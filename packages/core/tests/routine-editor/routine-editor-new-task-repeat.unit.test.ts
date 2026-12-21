import { describe, expect, it, vi } from 'vitest';

import type { TaskApiInterface } from '../../src/task-screen/task-screen.domain';
import {
  startReadyRoutineEditor,
  toRoutine,
  toTask,
} from '../_fixtures/routine-editor/ready-routine-editor';
import { completeAt, toPlayingTitles } from '../_fixtures/routine-run/routine-run';

describe('new task added from the routine editor', () => {
  it('repeats Stretch daily from Dec 16, plays it on Dec 16, and plays it again on Dec 17 after it is completed', async () => {
    const routine = toRoutine('Morning routine', []);
    const createTask = vi
      .fn<TaskApiInterface['createTask']>()
      .mockResolvedValue({ type: 'created', task: toTask('Stretch', 300) });
    const { actor } = await startReadyRoutineEditor({
      routine,
      createTask,
      now: '2026-12-16T15:00:00.000Z',
    });

    actor.send({
      type: 'newTaskRequested',
      title: 'Stretch',
      operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff',
    });

    await vi.waitFor(() => expect(createTask).toHaveBeenCalledOnce());
    const request = createTask.mock.calls[0]![0];
    const stretch = { ...toTask('Stretch', 300), due: request.due!, repeat: request.repeat! };
    const onDecember16 = toPlayingTitles([stretch], '2026-12-16T15:00:00.000Z');
    const completed = completeAt(stretch, '2026-12-16T15:30:00.000Z');
    const laterOnDecember16 = toPlayingTitles([completed], '2026-12-16T16:00:00.000Z');
    const onDecember17 = toPlayingTitles([completed], '2026-12-17T15:00:00.000Z');
    expect([request.due, request.repeat]).toEqual([
      { date: '2026-12-16', time: null, isOptional: false },
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    ]);
    expect([onDecember16, completed.due, laterOnDecember16, onDecember17]).toEqual([
      ['Stretch'],
      { date: '2026-12-17', time: null, isOptional: false },
      [],
      ['Stretch'],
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

    actor.send({
      type: 'newTaskRequested',
      title: 'Stretch',
      operationId: '6f9619ff-8b86-4011-b42d-00c04fc964ff',
    });

    await vi.waitFor(() => expect(createTask).toHaveBeenCalledOnce());
    expect(createTask.mock.calls[0]![0].due).toEqual({
      date: '2026-12-16',
      time: null,
      isOptional: false,
    });
  });
});

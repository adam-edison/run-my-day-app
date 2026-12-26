import { describe, expect, it, vi } from 'vitest';
import { createActor } from 'xstate';

import { emptyNewTaskDraft } from '../../src/task/task';
import { createTaskCaptureMachine } from '../../src/task-capture/task-capture';

describe('an unconfirmed add of a task', () => {
  it('sends the first operation ID again for the same task, and the new task when its date or title changed', async () => {
    const createTask = vi.fn().mockRejectedValue(new Error('Request failed'));
    const refreshTasks = vi.fn();
    const finishCapture = vi.fn();
    const machine = createTaskCaptureMachine(
      { createTask },
      { listDayAndTimeVersions: vi.fn() } as never,
      { finishCapture, refreshTasks }
    );
    const actor = createActor(machine).start();
    const rent = { ...emptyNewTaskDraft, title: 'Pay rent' };
    const rentToday = {
      ...rent,
      due: { date: '2026-12-18', time: '', isOptional: false },
    };
    const bank = { ...emptyNewTaskDraft, title: 'Call the bank' };

    actor.send({ type: 'submitted', draft: rent, operationId: 'first', isEditorWanted: false });
    await vi.waitFor(() => expect(refreshTasks).toHaveBeenCalledTimes(1));
    actor.send({ type: 'submitted', draft: rent, operationId: 'second', isEditorWanted: false });
    await vi.waitFor(() => expect(refreshTasks).toHaveBeenCalledTimes(2));
    actor.send({
      type: 'submitted',
      draft: rentToday,
      operationId: 'third',
      isEditorWanted: false,
    });
    await vi.waitFor(() => expect(refreshTasks).toHaveBeenCalledTimes(3));
    actor.send({ type: 'submitted', draft: bank, operationId: 'fourth', isEditorWanted: false });
    await vi.waitFor(() => expect(refreshTasks).toHaveBeenCalledTimes(4));

    const sent = createTask.mock.calls.map(([request]) => [
      request.title,
      request.due?.date,
      request.operationId,
    ]);
    expect(sent).toEqual([
      ['Pay rent', undefined, 'first'],
      ['Pay rent', undefined, 'first'],
      ['Pay rent', '2026-12-18', 'third'],
      ['Call the bank', undefined, 'fourth'],
    ]);
    expect(finishCapture).not.toHaveBeenCalled();
  });
});

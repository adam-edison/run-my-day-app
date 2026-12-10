import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { type Task } from '../../src/contract/task.domain';
import {
  createTaskScreenActor,
  type TaskScreenState,
} from '../../src/task-screen/task-screen.machine';

describe('task screen actor', () => {
  it('keeps a blank title in the form and shows the validation message', async () => {
    const listTasks = vi.fn().mockResolvedValue([]);
    const createTask = vi.fn();
    const onChange = vi.fn<(state: TaskScreenState) => void>();
    const actor = createTaskScreenActor({ connection: { listTasks, createTask }, onChange });
    onTestFinished(() => actor.stop());

    await vi.waitFor(() =>
      expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ phase: 'ready' }))
    );
    actor.send({ type: 'titleChanged', title: '   ' });
    actor.send({ type: 'submitted' });

    expect(onChange).toHaveBeenLastCalledWith({
      phase: 'ready',
      title: '   ',
      titleError: 'Enter a title.',
      tasks: [],
    });
    expect(createTask).not.toHaveBeenCalled();
  });

  it('submits a trimmed title once and reloads after the save', async () => {
    const savedTask = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const listTasks = vi.fn().mockResolvedValueOnce([]).mockResolvedValueOnce([savedTask]);
    const createTask = vi.fn().mockResolvedValue(savedTask);
    const onChange = vi.fn<(state: TaskScreenState) => void>();
    const actor = createTaskScreenActor({ connection: { listTasks, createTask }, onChange });
    onTestFinished(() => actor.stop());

    await vi.waitFor(() =>
      expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ phase: 'ready' }))
    );
    actor.send({ type: 'titleChanged', title: '  Pay rent  ' });
    actor.send({ type: 'submitted' });
    actor.send({ type: 'submitted' });

    expect(createTask).toHaveBeenCalledExactlyOnceWith(
      { title: 'Pay rent' },
      expect.any(AbortSignal)
    );
    await vi.waitFor(() =>
      expect(onChange).toHaveBeenLastCalledWith({
        phase: 'ready',
        title: '',
        titleError: null,
        tasks: [savedTask],
      })
    );
  });

  it('cancels a pending list request when the screen closes', () => {
    const listTasks = vi.fn<(signal: AbortSignal) => Promise<Task[]>>(() => new Promise(() => {}));
    const actor = createTaskScreenActor({
      connection: { listTasks, createTask: vi.fn() },
      onChange: vi.fn(),
    });

    actor.stop();

    const [call] = listTasks.mock.calls;
    expect(call?.[0].aborted).toBe(true);
  });
});

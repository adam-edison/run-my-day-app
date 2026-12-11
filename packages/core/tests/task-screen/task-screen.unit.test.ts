import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import { type Task } from '../../src/task/task.domain';
import { createTaskScreenMachine } from '../../src/task-screen/task-screen';

describe('task screen store', () => {
  it('keeps a blank title in the form and shows the validation message', async () => {
    const createTask = vi.fn();
    const machine = createTaskScreenMachine({
      listTasks: vi.fn().mockResolvedValue([]),
      createTask,
    });
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    actor.send({ type: 'titleChanged', title: '   ' });
    actor.send({ type: 'submitted' });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'ready',
      context: { title: '   ', titleError: 'Enter a title.', tasks: [] },
    });
    expect(createTask).not.toHaveBeenCalled();
  });

  it('submits a trimmed title once and shows the created task without reloading', async () => {
    const savedTask = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const listTasks = vi.fn().mockResolvedValueOnce([]);
    const createTask = vi.fn().mockResolvedValue({ task: savedTask });

    const machine = createTaskScreenMachine({ listTasks, createTask });
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    actor.send({ type: 'titleChanged', title: '  Pay rent  ' });
    actor.send({ type: 'submitted' });
    actor.send({ type: 'submitted' });

    expect(createTask).toHaveBeenCalledExactlyOnceWith(
      { title: 'Pay rent' },
      expect.any(AbortSignal)
    );
    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'ready',
        context: { title: '', tasks: [savedTask] },
      })
    );
    expect(listTasks).toHaveBeenCalledTimes(1);
  });

  it('keeps a confirmed task visible after a later refresh fails', async () => {
    const savedTask = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const listTasks = vi.fn().mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('Offline'));
    const createTask = vi
      .fn()
      .mockResolvedValueOnce({ task: savedTask })
      .mockRejectedValueOnce(new Error('Offline'));

    const machine = createTaskScreenMachine({ listTasks, createTask });
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    actor.send({ type: 'titleChanged', title: 'Pay rent' });
    actor.send({ type: 'submitted' });

    await vi.waitFor(() => expect(actor.getSnapshot().context.tasks).toEqual([savedTask]));

    actor.send({ type: 'titleChanged', title: 'Call the dentist' });
    actor.send({ type: 'submitted' });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('saveUnconfirmed'));

    actor.send({ type: 'refreshed' });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'loading',
      context: { tasks: [savedTask] },
    });
    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'loadFailed',
        context: { tasks: [savedTask], title: 'Call the dentist' },
      })
    );
  });

  it('cancels the list when the last subscriber leaves and loads on resubscribe', async () => {
    const pending = new Promise<Task[]>(() => {});
    const listTasks = vi
      .fn<(signal: AbortSignal) => Promise<Task[]>>()
      .mockReturnValueOnce(pending)
      .mockResolvedValueOnce([]);

    const machine = createTaskScreenMachine({ listTasks, createTask: vi.fn() });
    const actor = createActor(machine);
    const firstSubscription = actor.subscribe(vi.fn<() => void>());
    const lastSubscription = actor.subscribe(vi.fn<() => void>());
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    const [call] = listTasks.mock.calls;
    const signal = call?.[0];
    firstSubscription.unsubscribe();
    firstSubscription.unsubscribe();

    expect(signal?.aborted).toBe(false);
    lastSubscription.unsubscribe();
    expect(signal?.aborted).toBe(false);

    actor.stop();

    expect(signal?.aborted).toBe(true);

    const nextActor = createActor(machine);
    nextActor.start();
    onTestFinished(() => {
      nextActor.stop();
    });

    await vi.waitFor(() => expect(nextActor.getSnapshot().value).toBe('ready'));
    expect(listTasks).toHaveBeenCalledTimes(2);
  });
});

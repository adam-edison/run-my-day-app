import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { type Task } from '../../src/task/task.domain';
import { createTaskScreenStore } from '../../src/task-screen/task-screen';

describe('task screen store', () => {
  it('keeps a blank title in the form and shows the validation message', async () => {
    const createTask = vi.fn();
    const store = createTaskScreenStore({ listTasks: vi.fn().mockResolvedValue([]), createTask });
    onTestFinished(store.subscribe(vi.fn()));

    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('ready'));

    store.send({ type: 'titleChanged', title: '   ' });
    store.send({ type: 'submitted' });

    expect(store.getSnapshot()).toMatchObject({
      phase: 'ready',
      title: '   ',
      titleError: 'Enter a title.',
      tasks: [],
    });
    expect(createTask).not.toHaveBeenCalled();
  });

  it('submits a trimmed title once and shows the created task without reloading', async () => {
    const savedTask = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const listTasks = vi.fn().mockResolvedValueOnce([]);
    const createTask = vi.fn().mockResolvedValue({ task: savedTask });

    const store = createTaskScreenStore({ listTasks, createTask });
    onTestFinished(store.subscribe(vi.fn()));

    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('ready'));

    store.send({ type: 'titleChanged', title: '  Pay rent  ' });
    store.send({ type: 'submitted' });
    store.send({ type: 'submitted' });

    expect(createTask).toHaveBeenCalledExactlyOnceWith(
      { title: 'Pay rent' },
      expect.any(AbortSignal)
    );
    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({ phase: 'ready', title: '', tasks: [savedTask] })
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

    const store = createTaskScreenStore({ listTasks, createTask });
    onTestFinished(store.subscribe(vi.fn()));

    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('ready'));

    store.send({ type: 'titleChanged', title: 'Pay rent' });
    store.send({ type: 'submitted' });

    await vi.waitFor(() => expect(store.getSnapshot().tasks).toEqual([savedTask]));

    store.send({ type: 'titleChanged', title: 'Call the dentist' });
    store.send({ type: 'submitted' });

    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('saveUnconfirmed'));

    store.send({ type: 'refreshed' });

    expect(store.getSnapshot()).toMatchObject({ phase: 'loading', tasks: [savedTask] });
    await vi.waitFor(() =>
      expect(store.getSnapshot()).toMatchObject({
        phase: 'loadFailed',
        tasks: [savedTask],
        title: 'Call the dentist',
      })
    );
  });

  it('cancels the list when the last subscriber leaves and loads on resubscribe', async () => {
    const pending = new Promise<Task[]>(() => {});
    const listTasks = vi
      .fn<(signal: AbortSignal) => Promise<Task[]>>()
      .mockReturnValueOnce(pending)
      .mockResolvedValueOnce([]);

    const store = createTaskScreenStore({ listTasks, createTask: vi.fn() });
    const listener = vi.fn();
    const unsubscribeFirst = store.subscribe(listener);
    const unsubscribeLast = store.subscribe(listener);
    onTestFinished(unsubscribeFirst);
    onTestFinished(unsubscribeLast);

    const [call] = listTasks.mock.calls;
    const signal = call?.[0];
    unsubscribeFirst();
    unsubscribeFirst();

    expect(signal?.aborted).toBe(false);
    unsubscribeLast();

    expect(signal?.aborted).toBe(true);
    onTestFinished(store.subscribe(vi.fn()));

    await vi.waitFor(() => expect(store.getSnapshot().phase).toBe('ready'));
    expect(listTasks).toHaveBeenCalledTimes(2);
  });
});

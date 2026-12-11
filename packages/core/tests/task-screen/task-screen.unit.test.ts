import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import { type Task } from '../../src/task/task.domain';
import { createTaskScreenMachine } from '../../src/task-screen/task-screen';

describe('task screen machine', () => {
  it('records a validation message without saving a blank title', async () => {
    const createTask = vi.fn();
    const machine = createTaskScreenMachine(
      { listTasks: vi.fn().mockResolvedValue([]), createTask },
      { clearTitle: vi.fn() }
    );
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    actor.send({ type: 'submitted', title: '   ' });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'ready',
      context: { titleError: 'Enter a title.', tasks: [] },
    });
    expect(createTask).not.toHaveBeenCalled();
  });

  it('saves a trimmed title once, clears the form, and adds the task without reloading', async () => {
    const savedTask = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const listTasks = vi.fn().mockResolvedValueOnce([]);
    const createTask = vi.fn().mockResolvedValue({ type: 'created', task: savedTask });

    const clearTitle = vi.fn();
    const machine = createTaskScreenMachine({ listTasks, createTask }, { clearTitle });
    const inspect = vi.fn();
    const actor = createActor(machine, { inspect });
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    actor.send({ type: 'submitted', title: '  Pay rent  ' });
    actor.send({ type: 'submitted', title: 'Call the dentist' });

    expect(createTask).toHaveBeenCalledExactlyOnceWith(
      { title: 'Pay rent' },
      expect.any(AbortSignal)
    );
    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'ready',
        context: { tasks: [savedTask] },
      })
    );
    expect(listTasks).toHaveBeenCalledTimes(1);
    expect(clearTitle).toHaveBeenCalledTimes(1);
    expect(inspect).toHaveBeenCalledWith(
      expect.objectContaining({
        type: '@xstate.event',
        actorRef: actor,
        event: { type: 'saved', task: savedTask },
      })
    );
  });

  it('keeps a confirmed task visible after a later refresh fails', async () => {
    const savedTask = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const listTasks = vi.fn().mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('Offline'));
    const createTask = vi
      .fn()
      .mockResolvedValueOnce({ type: 'created', task: savedTask })
      .mockRejectedValueOnce(new Error('Offline'));

    const machine = createTaskScreenMachine({ listTasks, createTask }, { clearTitle: vi.fn() });
    const inspect = vi.fn();
    const actor = createActor(machine, { inspect });
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));

    actor.send({ type: 'submitted', title: 'Pay rent' });

    await vi.waitFor(() => expect(actor.getSnapshot().context.tasks).toEqual([savedTask]));

    actor.send({ type: 'submitted', title: 'Call the dentist' });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('saveUnconfirmed'));
    expect(inspect).toHaveBeenCalledWith(
      expect.objectContaining({
        type: '@xstate.event',
        actorRef: actor,
        event: { type: 'saveUnconfirmed' },
      })
    );

    actor.send({ type: 'refreshed' });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'loading',
      context: { tasks: [savedTask] },
    });
    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'loadFailed',
        context: { tasks: [savedTask] },
      })
    );
    expect(inspect).toHaveBeenCalledWith(
      expect.objectContaining({
        type: '@xstate.event',
        actorRef: actor,
        event: { type: 'loadFailed' },
      })
    );
  });

  it('replaces the listed task when a save returns the same task ID', async () => {
    const listedTask = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const savedTask = { ...listedTask, title: 'Pay December rent' };
    const listTasks = vi.fn().mockResolvedValue([listedTask]);
    const createTask = vi.fn().mockResolvedValue({ type: 'created', task: savedTask });
    const machine = createTaskScreenMachine({ listTasks, createTask }, { clearTitle: vi.fn() });
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'ready',
        context: { tasks: [listedTask] },
      })
    );

    actor.send({ type: 'submitted', title: savedTask.title });

    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'ready',
        context: { tasks: [savedTask] },
      })
    );
  });

  it('refreshes after a pending add settles when the list was refocused during the add', async () => {
    const listedTask = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const renamedTask = { ...listedTask, title: 'Pay December rent' };
    const addedTask = { id: 'b', createdAt: '2026-12-10T11:00:00.000Z', title: 'Water plants' };
    const createTask = vi.fn().mockResolvedValue({ type: 'created', task: addedTask });
    const listTasks = vi
      .fn()
      .mockResolvedValueOnce([listedTask])
      .mockResolvedValueOnce([renamedTask, addedTask]);
    const machine = createTaskScreenMachine({ listTasks, createTask }, { clearTitle: vi.fn() });
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));
    actor.send({ type: 'submitted', title: 'Water plants' });
    actor.send({ type: 'refreshed' });

    expect(actor.getSnapshot().value).toBe('saving');
    expect(listTasks).toHaveBeenCalledTimes(1);

    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'ready',
        context: { tasks: [renamedTask, addedTask] },
      })
    );
    expect(listTasks).toHaveBeenCalledTimes(2);
  });

  it('aborts loading when the actor stops and loads again when a new actor starts', async () => {
    const pending = new Promise<Task[]>(() => {});
    const listTasks = vi
      .fn<(signal: AbortSignal) => Promise<Task[]>>()
      .mockReturnValueOnce(pending)
      .mockResolvedValueOnce([]);

    const machine = createTaskScreenMachine(
      { listTasks, createTask: vi.fn() },
      { clearTitle: vi.fn() }
    );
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

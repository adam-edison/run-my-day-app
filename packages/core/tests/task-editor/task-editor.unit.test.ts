import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import {
  createTaskEditorMachine,
  type TaskEditorApiInterface,
} from '../../src/task-editor/task-editor';

describe('task editor machine', () => {
  it('retries a failed load and fills the title when the task loads', async () => {
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const getTask = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({
      type: 'loaded',
      task,
    });
    const fillTitle = vi.fn();
    const machine = createTaskEditorMachine(
      { getTask, renameTask: vi.fn(), deleteTask: vi.fn() },
      { fillTitle },
      { id: 'a' }
    );
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('loadFailed'));
    actor.send({ type: 'retried' });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));
    expect(getTask).toHaveBeenCalledTimes(2);
    expect(getTask).toHaveBeenLastCalledWith({ id: 'a' }, expect.any(AbortSignal));
    expect(fillTitle).toHaveBeenCalledExactlyOnceWith('Pay rent');
  });

  it('refuses a blank title without sending a rename request', async () => {
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const getTask = vi.fn().mockResolvedValue({ type: 'loaded', task });
    const renameTask = vi.fn();
    const machine = createTaskEditorMachine(
      { getTask, renameTask, deleteTask: vi.fn() },
      { fillTitle: vi.fn() },
      { id: 'a' }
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
      context: { titleError: 'Enter a title.' },
    });
    expect(renameTask).not.toHaveBeenCalled();
  });

  it('records a refused save without refilling the title', async () => {
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const getTask = vi.fn().mockResolvedValue({ type: 'loaded', task });
    const renameTask = vi.fn().mockResolvedValue({ type: 'rejected', rejection: 'invalidTitle' });
    const fillTitle = vi.fn();
    const machine = createTaskEditorMachine(
      { getTask, renameTask, deleteTask: vi.fn() },
      { fillTitle },
      { id: 'a' }
    );
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));
    actor.send({ type: 'submitted', title: '  Pay December rent  ' });

    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'ready',
        context: { rejection: 'invalidTitle' },
      })
    );
    expect(fillTitle).toHaveBeenCalledExactlyOnceWith('Pay rent');
  });

  it('allows retrying an unconfirmed save without refilling the title', async () => {
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const getTask = vi.fn().mockResolvedValue({ type: 'loaded', task });
    const renameTask = vi.fn().mockRejectedValue(new Error('Offline'));
    const fillTitle = vi.fn();
    const machine = createTaskEditorMachine(
      { getTask, renameTask, deleteTask: vi.fn() },
      { fillTitle },
      { id: 'a' }
    );
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));
    actor.send({ type: 'submitted', title: '  Pay December rent  ' });

    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'ready',
        context: { unconfirmedChange: 'save' },
      })
    );

    actor.send({ type: 'submitted', title: '  Pay December rent  ' });

    expect(actor.getSnapshot()).toMatchObject({
      value: 'saving',
      context: { unconfirmedChange: null },
    });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));
    expect(renameTask.mock.calls).toEqual([
      [{ id: 'a', title: 'Pay December rent' }, expect.any(AbortSignal)],
      [{ id: 'a', title: 'Pay December rent' }, expect.any(AbortSignal)],
    ]);
    expect(fillTitle).toHaveBeenCalledExactlyOnceWith('Pay rent');
  });

  it('saves a trimmed title once and finishes after confirmation', async () => {
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const getTask = vi.fn().mockResolvedValue({ type: 'loaded', task });
    const renameTask = vi.fn().mockResolvedValue({ type: 'saved' });
    const machine = createTaskEditorMachine(
      { getTask, renameTask, deleteTask: vi.fn() },
      { fillTitle: vi.fn() },
      { id: 'a' }
    );
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));
    actor.send({ type: 'submitted', title: '  Pay December rent  ' });
    actor.send({ type: 'submitted', title: 'Pay January rent' });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('done'));
    expect(renameTask).toHaveBeenCalledExactlyOnceWith(
      { id: 'a', title: 'Pay December rent' },
      expect.any(AbortSignal)
    );
  });

  it('requires confirmation for each delete attempt and finishes after a confirmed delete', async () => {
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const getTask = vi.fn().mockResolvedValue({ type: 'loaded', task });
    const deleteTask = vi.fn().mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({
      type: 'deleted',
    });
    const machine = createTaskEditorMachine(
      { getTask, renameTask: vi.fn(), deleteTask },
      { fillTitle: vi.fn() },
      { id: 'a' }
    );
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('ready'));
    actor.send({ type: 'deleteRequested' });
    expect(actor.getSnapshot().value).toBe('confirmingDelete');
    actor.send({ type: 'deleteCanceled' });
    actor.send({ type: 'deleteConfirmed' });
    expect(deleteTask).not.toHaveBeenCalled();

    actor.send({ type: 'deleteRequested' });
    actor.send({ type: 'deleteConfirmed' });
    await vi.waitFor(() =>
      expect(actor.getSnapshot()).toMatchObject({
        value: 'ready',
        context: { unconfirmedChange: 'delete' },
      })
    );

    actor.send({ type: 'deleteConfirmed' });
    expect(deleteTask).toHaveBeenCalledExactlyOnceWith({ id: 'a' }, expect.any(AbortSignal));

    actor.send({ type: 'deleteRequested' });
    actor.send({ type: 'deleteConfirmed' });
    await vi.waitFor(() => expect(actor.getSnapshot().value).toBe('done'));
    expect(deleteTask).toHaveBeenCalledTimes(2);
  });

  it('aborts a pending load when the editor closes', () => {
    const pending = new Promise<never>(() => {});
    const getTask = vi.fn<TaskEditorApiInterface['getTask']>().mockReturnValue(pending);
    const machine = createTaskEditorMachine(
      { getTask, renameTask: vi.fn(), deleteTask: vi.fn() },
      { fillTitle: vi.fn() },
      { id: 'a' }
    );
    const actor = createActor(machine);
    actor.start();
    onTestFinished(() => {
      actor.stop();
    });

    const signal = getTask.mock.calls[0]?.[1];
    expect(signal?.aborted).toBe(false);

    actor.stop();

    expect(signal?.aborted).toBe(true);
  });
});

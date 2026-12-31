import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toMoment } from '../_fixtures/task/device-moment';
import { toCleanKitchen } from '../_fixtures/task/task-completion';
import { toZoneMoment } from '../_fixtures/task/zone-moment';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';
import { createSavingTask } from '../_fixtures/task-editor/saving-task';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('postpone count in the task editor machine', () => {
  it('goes up by 1 when a task that is due today moves to tomorrow, back down on undo, and up again on redo', async () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-16', time: null, isOptional: false },
      postponeCount: 1,
    });
    const saveTask = createSavingTask(task, toMoment('2026-12-16T12:00:00.000Z'));
    const { actor } = await startReadyEditor({ task, saveTask });
    const { draft } = actor.getSnapshot().context;

    const due = { date: '2026-12-17', time: '', isOptional: false };
    actor.send({ type: 'dueChanged', draft: { ...draft, due }, timing: 'tapped' });
    await vi.advanceTimersByTimeAsync(1000);
    expect(actor.getSnapshot().context.savedProgress.postponeCount).toBe(2);

    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(1000);
    expect(actor.getSnapshot().context.savedDraft.due.date).toBe('2026-12-16');
    expect(actor.getSnapshot().context.savedProgress.postponeCount).toBe(1);

    actor.send({ type: 'redoRequested' });
    await vi.advanceTimersByTimeAsync(1000);
    expect(actor.getSnapshot().context.savedDraft.due.date).toBe('2026-12-17');
    expect(actor.getSnapshot().context.savedProgress.postponeCount).toBe(2);
  });

  it('goes back to 0 when two postponements with a move back between them are undone one by one', async () => {
    const task = toCleanKitchen({ due: { date: '2026-12-16', time: null, isOptional: false } });
    const saveTask = createSavingTask(task, toMoment('2026-12-16T12:00:00.000Z'));
    const { actor } = await startReadyEditor({ task, saveTask });

    for (const date of ['2026-12-17', '2026-12-16', '2026-12-17']) {
      const { draft } = actor.getSnapshot().context;
      const due = { date, time: '', isOptional: false };
      actor.send({ type: 'dueChanged', draft: { ...draft, due }, timing: 'tapped' });
      await vi.advanceTimersByTimeAsync(1000);
    }
    const counts = [actor.getSnapshot().context.savedProgress.postponeCount];
    for (let undo = 1; undo <= 3; undo += 1) {
      actor.send({ type: 'undoRequested' });
      await vi.advanceTimersByTimeAsync(1000);
      counts.push(actor.getSnapshot().context.savedProgress.postponeCount);
    }

    expect(counts).toEqual([2, 1, 1, 0]);
  });

  it('stays the same when a cleared date comes back on undo', async () => {
    const task = toCleanKitchen({ due: { date: '2026-12-16', time: null, isOptional: false } });
    const saveTask = createSavingTask(task, toMoment('2026-12-16T12:00:00.000Z'));
    const { actor } = await startReadyEditor({ task, saveTask });

    for (const date of ['2026-12-17', '2026-12-16', '']) {
      const { draft } = actor.getSnapshot().context;
      const due = { date, time: '', isOptional: false };
      actor.send({ type: 'dueChanged', draft: { ...draft, due }, timing: 'tapped' });
      await vi.advanceTimersByTimeAsync(1000);
    }
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(1000);

    expect(actor.getSnapshot().context.savedDraft.due.date).toBe('2026-12-16');
    expect(actor.getSnapshot().context.savedProgress.postponeCount).toBe(1);
  });

  it('stays the same when the undo of a move to an earlier day makes the task due later again', async () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-20', time: null, isOptional: false },
      postponeCount: 1,
    });
    const saveTask = createSavingTask(task, toMoment('2026-12-16T12:00:00.000Z'));
    const { actor } = await startReadyEditor({ task, saveTask });
    const { draft } = actor.getSnapshot().context;

    const due = { date: '2026-12-16', time: '', isOptional: false };
    actor.send({ type: 'dueChanged', draft: { ...draft, due }, timing: 'tapped' });
    await vi.advanceTimersByTimeAsync(1000);
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(1000);

    expect(actor.getSnapshot().context.savedDraft.due.date).toBe('2026-12-20');
    expect(actor.getSnapshot().context.savedProgress.postponeCount).toBe(1);
  });

  it('goes back down only when the time zone change that postponed the task is undone', async () => {
    const task = toCleanKitchen({
      due: { date: '2026-12-23', time: '01:00', timeZone: 'Asia/Tokyo', isOptional: false },
    });
    const inNewYork = toZoneMoment('America/New_York', '2026-12-22T14:00:00.000Z');
    const saveTask = createSavingTask(task, inNewYork);
    const { actor } = await startReadyEditor({ task, saveTask });
    const counts: (number | undefined)[] = [];

    for (const time of ['01:00', '02:00']) {
      const { draft } = actor.getSnapshot().context;
      const due = { date: '2026-12-23', time, isOptional: false };
      actor.send({ type: 'dueChanged', draft: { ...draft, due }, timing: 'tapped' });
      await vi.advanceTimersByTimeAsync(1000);
      counts.push(actor.getSnapshot().context.savedProgress.postponeCount);
    }
    for (let undo = 1; undo <= 2; undo += 1) {
      actor.send({ type: 'undoRequested' });
      await vi.advanceTimersByTimeAsync(1000);
      counts.push(actor.getSnapshot().context.savedProgress.postponeCount);
    }

    expect(counts).toEqual([1, 1, 1, 0]);
    expect(actor.getSnapshot().context.savedDraft.due.timeZone).toBe('Asia/Tokyo');
  });
});

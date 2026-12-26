import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { toTaskEditorStatus } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';
import { toTwoDeviceStep, toTwoDeviceTask } from '../_fixtures/sync/two-device-task';

const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const floorId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';
const countersId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e03';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Undo and Redo after a change from another device', () => {
  it('undoes and redoes the own priority, and keeps the new title from the other device', async () => {
    const task = toTwoDeviceTask('Pay rent', [toTwoDeviceStep(dishesId, 'Pay rent')]);
    const { actor } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'priorityChanged', draft: { ...draft, priority: 'high' } });
    await vi.advanceTimersByTimeAsync(1000);
    actor.send({
      type: 'itemRefreshed',
      task: { ...task, priority: 'high', title: 'Pay March rent' },
    });
    actor.send({ type: 'undoRequested' });
    const undone = actor.getSnapshot().context.draft;
    actor.send({ type: 'redoRequested' });
    const redone = actor.getSnapshot().context.draft;

    expect([undone.title, undone.priority]).toEqual(['Pay March rent', 'none']);
    expect([redone.title, redone.priority]).toEqual(['Pay March rent', 'high']);
  });

  it('puts back the priority from before the own change when the other device changed it after', async () => {
    const task = toTwoDeviceTask('Pay rent', [toTwoDeviceStep(dishesId, 'Pay rent')]);
    const { actor } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'priorityChanged', draft: { ...draft, priority: 'high' } });
    await vi.advanceTimersByTimeAsync(1000);
    actor.send({ type: 'itemRefreshed', task: { ...task, priority: 'urgent' } });
    const priorityFromOtherDevice = actor.getSnapshot().context.draft.priority;
    actor.send({ type: 'undoRequested' });

    expect(priorityFromOtherDevice).toBe('urgent');
    expect(actor.getSnapshot().context.draft.priority).toBe('none');
  });

  it('offers no Redo after the server refuses the undo of a completion', async () => {
    const dishes = toTwoDeviceStep(dishesId, 'Dishes');
    const task = toTwoDeviceTask('Clean kitchen', [dishes]);
    const { actor } = await startReadyEditor({
      task,
      completeTask: async () => ({ type: 'completed', task: { ...task, completionCount: 1 } }),
      undoCompletion: async () => ({ type: 'rejected', rejection: 'undoOutdated' }),
    });

    actor.send({ type: 'taskCompleteConfirmed' });
    await vi.advanceTimersByTimeAsync(1000);
    const canUndoBefore = toTaskEditorStatus(actor.getSnapshot()).canUndo;
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(1000);

    expect(canUndoBefore).toBe(true);
    expect(toTaskEditorStatus(actor.getSnapshot()).canRedo).toBe(false);
    expect(actor.getSnapshot().context.rejection).toBe('undoOutdated');
  });

  it('removes only the own added step when the other device added one too', async () => {
    const dishes = toTwoDeviceStep(dishesId, 'Dishes');
    const floor = toTwoDeviceStep(floorId, 'Floor');
    const task = toTwoDeviceTask('Clean kitchen', [dishes]);
    const { actor } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;
    const [dishesDraft] = draft.steps;
    const floorDraft = { ...dishesDraft!, id: floorId, key: floorId, title: 'Floor' };

    actor.send({
      type: 'stepsChanged',
      draft: { ...draft, steps: [dishesDraft!, floorDraft] },
      timing: 'tapped',
    });
    await vi.advanceTimersByTimeAsync(1000);
    actor.send({
      type: 'itemRefreshed',
      task: { ...task, steps: [dishes, floor, toTwoDeviceStep(countersId, 'Counters')] },
    });
    actor.send({ type: 'undoRequested' });

    expect(actor.getSnapshot().context.draft.steps.map(step => step.title)).toEqual([
      'Dishes',
      'Counters',
    ]);
  });

  it('leaves a step deleted when its own rename is undone after the other device deleted it', async () => {
    const dishes = toTwoDeviceStep(dishesId, 'Dishes');
    const task = toTwoDeviceTask('Clean kitchen', [dishes, toTwoDeviceStep(floorId, 'Floor')]);
    const { actor } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;
    const renamed = draft.steps.map(step =>
      step.key === floorId ? { ...step, title: 'Mop floor' } : step
    );

    actor.send({ type: 'stepsChanged', draft: { ...draft, steps: renamed }, timing: 'typed' });
    await vi.advanceTimersByTimeAsync(1000);
    actor.send({ type: 'itemRefreshed', task: { ...task, steps: [dishes] } });
    actor.send({ type: 'undoRequested' });

    expect(actor.getSnapshot().context.draft.steps.map(step => step.title)).toEqual(['Dishes']);
  });
});

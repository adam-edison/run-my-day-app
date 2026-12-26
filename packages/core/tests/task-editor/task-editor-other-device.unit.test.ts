import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { TaskEditorApiInterface } from '../../src/task-editor/task-editor';
import { startReadyEditor } from '../_fixtures/task-editor/ready-task-editor';
import { toTwoDeviceStep, toTwoDeviceTask } from '../_fixtures/sync/two-device-task';

const dishesId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';
const floorId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e02';
const nothing = { added: [], changed: [], deletedIds: [] };

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('changes from another device in the open task editor', () => {
  it('shows a title from another device while notes are typed, and saves only the notes', async () => {
    const task = toTwoDeviceTask('Clean kitchen', [toTwoDeviceStep(dishesId, 'Dishes')]);
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'notesChanged', draft: { ...draft, notes: 'Use the new sponge' } });
    actor.send({ type: 'itemRefreshed', task: { ...task, title: 'Clean the kitchen' } });

    expect(actor.getSnapshot().context.draft).toMatchObject({
      title: 'Clean the kitchen',
      notes: 'Use the new sponge',
    });

    await vi.advanceTimersByTimeAsync(1000);

    expect(vi.mocked(taskApi.saveTask).mock.calls.map(([request]) => request)).toEqual([
      { id: task.id, notes: 'Use the new sponge', editEventId: expect.any(String) },
    ]);
  });

  it('keeps the title that is being typed when another device renames the task, and saves it', async () => {
    const task = toTwoDeviceTask('Clean kitchen', [toTwoDeviceStep(dishesId, 'Dishes')]);
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'titleChanged', draft: { ...draft, title: 'Clean kitchen today' } });
    actor.send({ type: 'itemRefreshed', task: { ...task, title: 'Tidy kitchen' } });
    await vi.advanceTimersByTimeAsync(1000);

    expect(actor.getSnapshot().context.draft.title).toBe('Clean kitchen today');
    expect(vi.mocked(taskApi.saveTask).mock.calls.map(([request]) => request.title)).toEqual([
      'Clean kitchen today',
    ]);
  });

  it('keeps a typed space at the end of a saved title when other changes arrive', async () => {
    const task = toTwoDeviceTask('Clean', [toTwoDeviceStep(dishesId, 'Dishes')]);
    const { actor } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'titleChanged', draft: { ...draft, title: 'Clean the ' } });
    await vi.advanceTimersByTimeAsync(1000);
    actor.send({ type: 'itemRefreshed', task: { ...task, title: 'Clean the', notes: 'Soon' } });

    expect(actor.getSnapshot().context.draft).toMatchObject({ title: 'Clean the ', notes: 'Soon' });
  });

  it('removes a step that another device deleted while it is renamed, and saves nothing', async () => {
    const dishes = toTwoDeviceStep(dishesId, 'Dishes');
    const task = toTwoDeviceTask('Clean kitchen', [dishes, toTwoDeviceStep(floorId, 'Floor')]);
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;
    const renamed = draft.steps.map(step =>
      step.key === floorId ? { ...step, title: 'Mop floor' } : step
    );

    actor.send({ type: 'stepsChanged', draft: { ...draft, steps: renamed }, timing: 'typed' });
    actor.send({ type: 'itemRefreshed', task: { ...task, steps: [dishes] } });
    await vi.advanceTimersByTimeAsync(1000);

    expect(actor.getSnapshot().context.draft.steps.map(step => step.title)).toEqual(['Dishes']);
    expect(taskApi.saveTask).not.toHaveBeenCalled();
  });

  it.each([
    { name: 'steps are selected', started: 'selectStarted', ended: 'selectEnded' },
    { name: 'a step is dragged', started: 'dragStarted', ended: 'dragEnded' },
  ] as const)(
    'waits with changes from another device while $name, and then shows them',
    async ({ started, ended }) => {
      const dishes = toTwoDeviceStep(dishesId, 'Dishes');
      const task = toTwoDeviceTask('Clean kitchen', [dishes]);
      const { actor } = await startReadyEditor({ task });

      actor.send({ type: started });
      actor.send({
        type: 'itemRefreshed',
        task: { ...task, steps: [dishes, toTwoDeviceStep(floorId, 'Floor')] },
      });
      const whileBusy = actor.getSnapshot().context.draft.steps.map(step => step.title);
      actor.send({ type: ended });

      expect(whileBusy).toEqual(['Dishes']);
      expect(actor.getSnapshot().context.draft.steps.map(step => step.title)).toEqual([
        'Dishes',
        'Floor',
      ]);
    }
  );

  it('keeps a step added by another device when the own title change is undone', async () => {
    const dishes = toTwoDeviceStep(dishesId, 'Dishes');
    const task = toTwoDeviceTask('Clean kitchen', [dishes]);
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'titleChanged', draft: { ...draft, title: 'Tidy kitchen' } });
    await vi.advanceTimersByTimeAsync(1000);
    actor.send({
      type: 'itemRefreshed',
      task: {
        ...task,
        title: 'Tidy kitchen',
        steps: [dishes, toTwoDeviceStep(floorId, 'Floor')],
      },
    });
    actor.send({ type: 'undoRequested' });

    const { title, steps } = actor.getSnapshot().context.draft;
    expect([title, steps.map(step => step.title)]).toEqual(['Clean kitchen', ['Dishes', 'Floor']]);
    expect(vi.mocked(taskApi.saveTask).mock.lastCall?.[0]).toEqual({
      id: task.id,
      title: 'Clean kitchen',
      editEventId: expect.any(String),
    });
  });

  it('saves nothing when a typed title is undone before its save', async () => {
    const task = toTwoDeviceTask('Clean kitchen', [toTwoDeviceStep(dishesId, 'Dishes')]);
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'titleChanged', draft: { ...draft, title: 'Tidy kitchen' } });
    actor.send({ type: 'undoRequested' });
    await vi.advanceTimersByTimeAsync(1000);

    expect(actor.getSnapshot().matches({ open: { autosave: 'saved' } })).toBe(true);
    expect(taskApi.saveTask).not.toHaveBeenCalled();
  });

  it('sends an unanswered save again before a newer change to another field', async () => {
    const task = toTwoDeviceTask('Clean kitchen', [toTwoDeviceStep(dishesId, 'Dishes')]);
    const saveTask = vi
      .fn<TaskEditorApiInterface['saveTask']>()
      .mockRejectedValueOnce(new Error('The answer did not arrive'))
      .mockResolvedValueOnce({
        type: 'saved',
        savedTask: { task: { ...task, priority: 'high' }, editEventId: null },
      })
      .mockResolvedValue({
        type: 'saved',
        savedTask: { task: { ...task, priority: 'high', status: 'started' }, editEventId: null },
      });
    const { actor } = await startReadyEditor({ task, saveTask });
    const { draft } = actor.getSnapshot().context;

    actor.send({ type: 'priorityChanged', draft: { ...draft, priority: 'high' } });
    await vi.advanceTimersByTimeAsync(0);
    actor.send({
      type: 'statusChanged',
      draft: { ...draft, priority: 'high', status: 'started' },
    });
    await vi.advanceTimersByTimeAsync(0);

    expect(saveTask.mock.calls.map(([{ priority, status }]) => ({ priority, status }))).toEqual([
      { priority: 'high', status: undefined },
      { priority: 'high', status: undefined },
      { priority: undefined, status: 'started' },
    ]);
  });

  it('sends a deleted step as a deletion', async () => {
    const task = toTwoDeviceTask('Clean kitchen', [
      toTwoDeviceStep(dishesId, 'Dishes'),
      toTwoDeviceStep(floorId, 'Floor'),
    ]);
    const { actor, taskApi } = await startReadyEditor({ task });
    const { draft } = actor.getSnapshot().context;

    actor.send({
      type: 'stepsChanged',
      draft: { ...draft, steps: draft.steps.filter(step => step.key !== floorId) },
      timing: 'tapped',
    });

    expect(vi.mocked(taskApi.saveTask).mock.calls[0]?.[0]).toEqual({
      id: task.id,
      stepChanges: { groups: nothing, steps: { ...nothing, deletedIds: [floorId] } },
      editEventId: expect.any(String),
    });
  });
});

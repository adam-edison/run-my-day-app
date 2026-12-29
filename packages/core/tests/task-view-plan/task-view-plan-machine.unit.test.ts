import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { createActor } from 'xstate';

import {
  createTaskViewPlanMachine,
  toTaskViewPlanState,
} from '../../src/task-view-plan/task-view-plan.machine';
import { everyWeeks, planView, toPlanInput } from '../_fixtures/task-view-plan/plan-tasks';

describe('loading and moving through a plan', () => {
  it('chooses the span once, and keeps your place when the tasks load again', async () => {
    const { deviceTimeZone, now, view, ...openTasks } = toPlanInput([everyWeeks(1)]);
    const openTaskApi = { readOpenTasks: vi.fn().mockResolvedValue(openTasks) };
    const taskViewApi = { listTaskViews: vi.fn().mockResolvedValue([view]) };
    const source = {
      viewId: planView.id,
      taskViewApi,
      openTaskApi,
      readClock: () => ({ deviceTimeZone, now }),
    };
    const actor = createActor(createTaskViewPlanMachine(source)).start();
    onTestFinished(() => {
      actor.stop();
    });

    expect(toTaskViewPlanState(actor.getSnapshot())).toEqual({ phase: 'loading' });
    await vi.waitFor(() =>
      expect(toTaskViewPlanState(actor.getSnapshot())).toMatchObject({
        phase: 'ready',
        place: { span: 'week', move: 0, chosenId: null },
      })
    );

    actor.send({ type: 'spanChosen', span: 'month' });
    actor.send({ type: 'moved', by: 1 });
    actor.send({ type: 'cellChosen', id: '2027-02-03' });
    openTaskApi.readOpenTasks.mockResolvedValue({ ...openTasks, tasks: [everyWeeks(8)] });
    actor.send({ type: 'refreshed' });
    await vi.waitFor(() =>
      expect(actor.getSnapshot().context.read?.tasks[0]?.title).toBe('Every 8 weeks')
    );

    expect(toTaskViewPlanState(actor.getSnapshot())).toMatchObject({
      place: { span: 'month', move: 1, chosenId: '2027-02-03' },
    });

    actor.send({ type: 'moved', by: -1 });
    actor.send({ type: 'moved', by: -1 });

    expect(toTaskViewPlanState(actor.getSnapshot())).toMatchObject({
      place: { span: 'month', move: 0, chosenId: null },
    });
  });

  it('keeps saying that the view was deleted while the plan loads again', async () => {
    const { deviceTimeZone, now, view, ...openTasks } = toPlanInput([]);
    const taskViewApi = { listTaskViews: vi.fn().mockResolvedValueOnce([view]) };
    const actor = createActor(
      createTaskViewPlanMachine({
        viewId: planView.id,
        taskViewApi,
        openTaskApi: { readOpenTasks: vi.fn().mockResolvedValue(openTasks) },
        readClock: () => ({ deviceTimeZone, now }),
      })
    ).start();
    onTestFinished(() => {
      actor.stop();
    });
    await vi.waitFor(() => expect(actor.getSnapshot().matches('ready')).toBe(true));

    taskViewApi.listTaskViews.mockResolvedValue([]);
    actor.send({ type: 'refreshed' });
    await vi.waitFor(() => expect(actor.getSnapshot().matches('missing')).toBe(true));
    actor.send({ type: 'refreshed' });

    expect(actor.getSnapshot().matches('loading')).toBe(true);
    expect(toTaskViewPlanState(actor.getSnapshot())).toEqual({ phase: 'deletedElsewhere' });
  });
});

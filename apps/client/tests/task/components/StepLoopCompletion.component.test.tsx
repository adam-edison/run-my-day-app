import { act, screen, userEvent } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { checkOffStep, completeOpenTask } from '../../_fixtures/task/step-done';
import { toTabataTask } from '../../_fixtures/task/tabata-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('finishing the loops of a task', () => {
  it('completes a step with 1 of 3 loops checked off at 7 min, and undoes it back to 1 of 3 with 3 min', async () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const pushUps = toOneStepTask(id, '10 push-ups', 'ready');
    const steps = pushUps.steps.map(step => ({ ...step, estimateSeconds: 120, loopCount: 3 }));
    const taskApi = new TaskApiFake([{ ...pushUps, steps }]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${id}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await checkOffStep(user, '10 push-ups', '300');

    expect(await screen.findByText('1 of 3')).toBeOnTheScreen();

    await completeOpenTask(user);
    await screen.findByRole('button', { name: 'Status, Done' });

    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 420 });

    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByText('1 of 3')).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({
      status: 'ready',
      timeSpentSeconds: 180,
      finishedLoops: 1,
    });
  });

  it('completes the task with the check of its last loop, and clears every loop and time when it goes back to Ready', async () => {
    const id = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';
    const pushUps = toOneStepTask(id, '10 push-ups', 'ready');
    const steps = pushUps.steps.map(step => ({ ...step, estimateSeconds: 120, loopCount: 3 }));
    const taskApi = new TaskApiFake([{ ...pushUps, steps }]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${id}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await checkOffStep(user, '10 push-ups', '300');

    expect(await screen.findByText('1 of 3')).toBeOnTheScreen();

    await checkOffStep(user, '10 push-ups', '200');

    expect(await screen.findByText('2 of 3')).toBeOnTheScreen();

    await checkOffStep(user, '10 push-ups', '200');

    expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 420 });

    await user.press(screen.getByRole('button', { name: 'Status, Done' }));
    await user.press(screen.getByRole('menuitem', { name: 'Ready' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({
      status: 'ready',
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    });
  });

  it('completes the started group Round with an estimate for each loop left, beside an empty group, and leaves Round without editing controls', async () => {
    const tabata = toTabataTask(true);
    const later = { id: '2c3d4e5f-6a7b-4c8d-9e0f-1a2b3c4d5e6f', name: 'Later', loopCount: 2 };
    const task = {
      ...tabata,
      groups: [...tabata.groups, { ...later, position: 2 }],
      steps: tabata.steps.slice(0, 2),
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));
    await checkOffStep(user, 'Work', '40');

    expect(await screen.findByText('1 of 8')).toBeOnTheScreen();

    await completeOpenTask(user);

    expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.status).toBe('done');
    expect(taskApi.tasks[0]?.steps.map(step => step.timeSpentSeconds)).toEqual([250, 240]);
    expect(screen.getByLabelText('Loops: 8')).toBeOnTheScreen();
    expect(screen.getByText('Work')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Settings of Round' })).toBeNull();
    expect(screen.queryByLabelText('Move Round')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Add' })).toBeNull();
  });

  it('keeps the group Round through the completion of a repeating task, with its step Work Ready again', async () => {
    const tabata = toTabataTask(true);
    const task = {
      ...tabata,
      groups: tabata.groups.map(group => ({ ...group, loopCount: 2 })),
      steps: tabata.steps.slice(0, 1),
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Expand Round' }));
    await checkOffStep(user, 'Work', '20');

    expect(await screen.findByText('1 of 2')).toBeOnTheScreen();

    await checkOffStep(user, 'Work', '20');

    expect(await screen.findByRole('checkbox', { name: 'Mark Work done' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]).toMatchObject({
      due: { date: '2026-12-19' },
      completionCount: 1,
      groups: [{ name: 'Round', loopCount: 2, position: 0 }],
      steps: [{ status: 'ready', finishedRounds: 0, timeSpentSeconds: null }],
    });
    expect(taskApi.tasks[0]?.steps[0]?.groupId).toBe(taskApi.tasks[0]?.groups[0]?.id);
  });
});

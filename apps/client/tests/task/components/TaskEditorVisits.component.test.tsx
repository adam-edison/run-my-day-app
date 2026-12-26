import { act, screen, userEvent } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { checkOffStep, completeOpenTask } from '../../_fixtures/task/step-done';
import { closeStep, openStep } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('a task over several visits to its editor', () => {
  it('moves a Done task back to Ready after the app opens again, with its steps Ready and nothing to undo, and completes it again', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await completeOpenTask(user);

    expect(await screen.findByText('Done, read-only')).toBeOnTheScreen();

    await screen.unmount();
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    expect(await screen.findByRole('checkbox', { name: 'Pack gym bag done' })).toBeDisabled();
    expect(screen.getByLabelText('Title')).toHaveTextContent('Get ready for the gym');

    await user.press(screen.getByRole('button', { name: 'Status, Done' }));
    await user.press(screen.getByRole('menuitem', { name: 'Ready' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByText('All changes saved')).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Mark Pack gym bag done' })).toBeEnabled();
    expect(screen.getByRole('checkbox', { name: 'Mark Put on shoes done' })).toBeEnabled();
    expect(screen.getByLabelText('Title')).toHaveDisplayValue('Get ready for the gym');
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();

    await screen.unmount();
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    expect(await screen.findByRole('checkbox', { name: 'Mark Pack gym bag done' })).toBeEnabled();

    await completeOpenTask(user);

    expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(screen.getByRole('checkbox', { name: 'Put on shoes done' })).toBeOnTheScreen();
  });

  it('keeps an undone step Ready after the app opens again', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await checkOffStep(user, 'Pack gym bag', '1200');

    expect(await screen.findByRole('checkbox', { name: 'Pack gym bag done' })).toBeChecked();
    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({ status: 'done', timeSpentSeconds: 720 });

    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(
      await screen.findByRole('checkbox', { name: 'Mark Pack gym bag done' })
    ).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();

    await screen.unmount();
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    expect(
      await screen.findByRole('checkbox', { name: 'Mark Pack gym bag done' })
    ).not.toBeChecked();
    expect(taskApi.tasks[0]?.steps[0]).toMatchObject({ status: 'ready', timeSpentSeconds: null });
  });

  it('keeps Wait for done of only the step that turned it on after the app opens again', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Pack gym bag');

    expect(screen.queryByLabelText('Waits for done')).toBeNull();

    await openStep(user, 'Pack gym bag');
    const waitForDone = await screen.findByRole('switch', { name: 'Wait for done' });

    expect(waitForDone).not.toBeChecked();

    await user.press(waitForDone);

    expect(screen.getByRole('switch', { name: 'Wait for done' })).toBeChecked();

    await closeStep(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByText('All changes saved')).toBeOnTheScreen();

    await screen.unmount();
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    expect(await screen.findAllByLabelText('Waits for done')).toHaveLength(1);
    expect(taskApi.tasks[0]?.steps.map(step => step.waitForDone)).toEqual([true, false]);
  });

  it('undoes each burst of typing on its own, clears Redo on a new change, and clears both after leaving the task', async () => {
    const taskApi = new TaskApiFake([
      toOneStepTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', 'Call', 'ready'),
    ]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('link', { name: 'Call' }));
    const title = await screen.findByLabelText('Title');

    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled();

    await user.type(title, ' the');
    await act(() => jest.advanceTimersByTimeAsync(2000));
    await user.type(title, ' bank');

    expect(title).toHaveDisplayValue('Call the bank');

    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(title).toHaveDisplayValue('Call the');

    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(title).toHaveDisplayValue('Call');
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();

    await user.press(screen.getByRole('button', { name: 'Redo' }));

    expect(title).toHaveDisplayValue('Call the');
    expect(screen.getByRole('button', { name: 'Redo' })).toBeEnabled();

    await user.type(title, ' office');

    expect(title).toHaveDisplayValue('Call the office');
    expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled();

    await act(() => jest.advanceTimersByTimeAsync(2000));
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));
    await user.press(await screen.findByRole('link', { name: 'Call the office' }));

    expect(await screen.findByLabelText('Title')).toHaveDisplayValue('Call the office');
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Redo' })).toBeDisabled();
  });
});

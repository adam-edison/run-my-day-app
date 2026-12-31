import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { addToSteps, closeStep, openStep } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the page of a step', () => {
  it('opens "Pack gym bag", turns on its Wait for done, marks its row, and saves only that step', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openStep(user, 'Pack gym bag');
    const waitSwitch = await screen.findByRole('switch', { name: 'Wait for done' });
    expect(waitSwitch).not.toBeChecked();
    await user.press(waitSwitch);
    await act(() => jest.runOnlyPendingTimersAsync());

    expect(waitSwitch).toBeChecked();
    await closeStep(user);
    expect(await screen.findByLabelText('Waits for done')).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps).toMatchObject([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        title: 'Pack gym bag',
        estimateSeconds: 300,
        loopCount: 1,
        waitForDone: true,
        groupId: null,
      },
      {
        id: '6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7',
        title: 'Put on shoes',
        estimateSeconds: 60,
        loopCount: 1,
        waitForDone: false,
        groupId: null,
      },
    ]);
  });

  it('marks the new step "Fill bottle" as waiting for done, and Undo and Redo change it after you turn that off', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Pack gym bag');

    await addToSteps(user, 'Step', 'Fill bottle');
    expect(await screen.findAllByLabelText('Waits for done')).toHaveLength(1);
    await openStep(user, 'Fill bottle');
    const waitSwitch = await screen.findByRole('switch', { name: 'Wait for done' });
    expect(waitSwitch).toBeChecked();
    await user.press(waitSwitch);
    await closeStep(user);
    expect(screen.queryByLabelText('Waits for done')).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.getAllByLabelText('Waits for done')).toHaveLength(1);
    await user.press(screen.getByRole('button', { name: 'Redo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText('Waits for done')).toBeNull();
    expect(taskApi.tasks[0]?.steps.map(step => step.waitForDone)).toEqual([false, false, false]);
  });

  it('turns on Runs in the background, hides Wait for done, and saves only that step', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openStep(user, 'Pack gym bag');
    const backgroundSwitch = await screen.findByRole('switch', { name: 'Runs in the background' });
    expect(backgroundSwitch).not.toBeChecked();
    await user.press(backgroundSwitch);
    await act(() => jest.runOnlyPendingTimersAsync());

    expect(backgroundSwitch).toBeChecked();
    expect(screen.getByText('Do other tasks while it runs.')).toBeOnTheScreen();
    expect(screen.queryByRole('switch', { name: 'Wait for done' })).toBeNull();
    expect(taskApi.tasks[0]?.steps.map(step => step.runsInBackground ?? false)).toEqual([
      true,
      false,
    ]);
  });

  it('renames "Pack gym bag", and shows the new name in the list after Back', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openStep(user, 'Pack gym bag');
    const name = await screen.findByLabelText('Step name');
    await user.clear(name);
    await user.type(name, 'Pack towel');
    await closeStep(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByLabelText('Step 1')).toHaveTextContent('Pack towel');
    expect(taskApi.tasks[0]?.steps.map(step => step.title)).toEqual(['Pack towel', 'Put on shoes']);
  });

  it('shows the settings of a done step as text', async () => {
    const taskApi = new TaskApiFake([toGymTask('done')]);
    await openTasks(
      createAppClientsFake({ taskApi }),
      '/tasks/a/steps/7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f'
    );

    expect(await screen.findByLabelText('Step name')).toHaveTextContent('Pack gym bag');
    expect(screen.getByLabelText('Length, 5 min')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Length, 5 min' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Loops, 1' })).toBeNull();
    expect(screen.getByRole('switch', { name: 'Wait for done' })).toBeDisabled();
  });

  it('shows the settings of a ready step as text when its task is Archived', async () => {
    const taskApi = new TaskApiFake([{ ...toGymTask('ready'), status: 'archived' }]);
    await openTasks(
      createAppClientsFake({ taskApi }),
      '/tasks/a/steps/7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f'
    );

    expect(await screen.findByLabelText('Step name')).toHaveTextContent('Pack gym bag');
    expect(screen.queryByRole('button', { name: /^(Length|Loops), / })).toBeNull();
    expect(screen.getByRole('switch', { name: 'Wait for done' })).toBeDisabled();
  });

  it('says so when the step is no longer in the task, and goes back to the task', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a/steps/unknown');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    expect(await screen.findByText('This step is no longer in the task.')).toBeOnTheScreen();

    await closeStep(user);

    expect(
      await screen.findByRole('button', { name: 'Settings of Pack gym bag' })
    ).toBeOnTheScreen();
  });

  it('opens the page of a done step from its row', async () => {
    const taskApi = new TaskApiFake([toGymTask('done')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openStep(user, 'Pack gym bag');

    expect(await screen.findByLabelText('Step name')).toHaveTextContent('Pack gym bag');
    expect(screen.getByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
  });
});

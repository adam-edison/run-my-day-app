import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { openStep, readRowTitles } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('"Split" on the page of a step', () => {
  it('splits "Pack gym bag" of 5 min into 3 min and 2 min, shows them on the page of the task, and brings the step back with "Undo"', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openStep(user, 'Pack gym bag');

    await user.press(await screen.findByRole('button', { name: 'Split' }));
    expect(screen.getByRole('button', { name: 'Length of step 1, 3 min' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Length of step 2, 2 min' })).toBeOnTheScreen();
    expect(screen.getByText('5 min in total')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Split into 2 steps' }));

    expect(await screen.findByText('Split into 2 steps.')).toBeOnTheScreen();
    expect(screen).toHavePathname('/tasks/a');
    expect(readRowTitles()).toEqual(['Pack gym bag 1', 'Pack gym bag 2', 'Put on shoes']);
    await act(() => jest.advanceTimersByTimeAsync(0));
    expect(taskApi.tasks[0]?.steps).toMatchObject([
      { title: 'Pack gym bag 1', estimateSeconds: 180 },
      { title: 'Pack gym bag 2', estimateSeconds: 120 },
      { title: 'Put on shoes', estimateSeconds: 60 },
    ]);

    await user.press(screen.getByRole('button', { name: 'Undo the split' }));

    expect(readRowTitles()).toEqual(['Pack gym bag', 'Put on shoes']);
    expect(screen.queryByText('Split into 2 steps.')).toBeNull();
    await act(() => jest.advanceTimersByTimeAsync(0));
    expect(taskApi.tasks[0]?.steps).toMatchObject([
      { title: 'Pack gym bag', estimateSeconds: 300 },
      { title: 'Put on shoes', estimateSeconds: 60 },
    ]);
  });

  it('splits into 3 steps with the name and the length that you choose', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openStep(user, 'Pack gym bag');
    await user.press(await screen.findByRole('button', { name: 'Split' }));
    expect(screen.getByRole('button', { name: 'One step fewer' })).toBeDisabled();

    await user.clear(screen.getByLabelText('Name of step 1'));
    await user.type(screen.getByLabelText('Name of step 1'), 'Pack clothes');
    await user.press(screen.getByRole('button', { name: 'One step more' }));
    await user.press(screen.getByRole('button', { name: 'Length of step 3, 1 min' }));
    for (const digit of ['4', '0', '0']) {
      await user.press(screen.getByRole('button', { name: digit }));
    }
    await user.press(screen.getByRole('button', { name: 'OK' }));
    expect(screen.getByText('8 min in total, was 5 min')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Split into 3 steps' }));
    await act(() => jest.advanceTimersByTimeAsync(0));

    expect(taskApi.tasks[0]?.steps).toMatchObject([
      { title: 'Pack clothes', estimateSeconds: 120 },
      { title: 'Pack gym bag 2', estimateSeconds: 120 },
      { title: 'Pack gym bag 3', estimateSeconds: 240 },
      { title: 'Put on shoes', estimateSeconds: 60 },
    ]);
  });

  it('keeps the sheet open with an error when a name is empty, and saves nothing', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openStep(user, 'Pack gym bag');
    await user.press(await screen.findByRole('button', { name: 'Split' }));

    await user.clear(screen.getByLabelText('Name of step 2'));
    await user.press(screen.getByRole('button', { name: 'Split into 2 steps' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Step 2: Enter a title.');
    expect(screen.getByLabelText('Name of step 2')).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('changes nothing when you close the sheet', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openStep(user, 'Pack gym bag');
    await user.press(await screen.findByRole('button', { name: 'Split' }));

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByLabelText('Name of step 1')).toBeNull();
    expect(screen.getByDisplayValue('Pack gym bag')).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('is missing on the page of a Done step', async () => {
    const taskApi = new TaskApiFake([toGymTask('done')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openStep(user, 'Pack gym bag');

    expect(await screen.findByLabelText('Edit step')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Split' })).toBeNull();
  });

  it('is off for a step of 1 second', async () => {
    const task = toGymTask('ready');
    const steps = task.steps.map(step => ({ ...step, estimateSeconds: 1 }));
    const taskApi = new TaskApiFake([{ ...task, steps }]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openStep(user, 'Pack gym bag');

    expect(await screen.findByRole('button', { name: 'Split' })).toBeDisabled();
  });

  it('is off while the step has no name', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openStep(user, 'Pack gym bag');
    expect(await screen.findByRole('button', { name: 'Split' })).toBeEnabled();

    await user.clear(screen.getByDisplayValue('Pack gym bag'));

    expect(screen.getByRole('button', { name: 'Split' })).toBeDisabled();
  });

  it('is missing on the page of a step of an Archived task', async () => {
    const taskApi = new TaskApiFake([{ ...toGymTask('ready'), status: 'archived' }]);
    await openTasks(
      createAppClientsFake({ taskApi }),
      '/tasks/a/steps/7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f'
    );

    expect(await screen.findByLabelText('Edit step')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Split' })).toBeNull();
  });

  it('hides the message with "Undo" after you change the task again', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openStep(user, 'Pack gym bag');
    await user.press(await screen.findByRole('button', { name: 'Split' }));
    await user.press(screen.getByRole('button', { name: 'Split into 2 steps' }));
    expect(await screen.findByText('Split into 2 steps.')).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Title'), '!');

    expect(screen.queryByText('Split into 2 steps.')).toBeNull();
  });
});

import { act, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { readRowTitles } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';
import { toSavedView } from '../../_fixtures/task-view/saved-view';
import { chooseView } from '../../_fixtures/task-view/view-tools';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('"Split" under "Longer than the limit"', () => {
  it('splits a step of 5 min into 3 steps that fit a limit of 2 min, and brings it back with "Undo"', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    const limit = { unit: 'minutes' as const, count: 2 };
    const taskViewApi = new TaskViewApiFake([toSavedView('gym', 'Gym', { limit })]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'Gym');

    await user.press(screen.getByRole('button', { name: 'Split Pack gym bag' }));
    expect(screen.getByRole('button', { name: 'Length of step 1, 2 min' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Length of step 2, 2 min' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Length of step 3, 1 min' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Split into 3 steps' }));

    expect(await screen.findByText('Split into 3 steps.')).toBeOnTheScreen();
    expect(screen.queryByLabelText('Name of step 1')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Split Pack gym bag' })).toBeNull();
    expect(taskApi.tasks[0]?.steps).toMatchObject([
      { title: 'Pack gym bag 1', estimateSeconds: 120 },
      { title: 'Pack gym bag 2', estimateSeconds: 120 },
      { title: 'Pack gym bag 3', estimateSeconds: 60 },
      { title: 'Put on shoes', estimateSeconds: 60 },
    ]);

    await user.press(screen.getByRole('button', { name: 'Undo the split' }));

    expect(await screen.findByRole('button', { name: 'Split Pack gym bag' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.steps).toMatchObject([
      { title: 'Pack gym bag', estimateSeconds: 300 },
      { title: 'Put on shoes', estimateSeconds: 60 },
    ]);

    await user.press(screen.getByRole('button', { name: 'Redo' }));
    await act(() => jest.advanceTimersByTimeAsync(0));

    expect(taskApi.tasks[0]?.steps).toHaveLength(4);
  });

  it('offers as many steps on the page of the step as the limit of the chosen view needs, and then shows the page of the task', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    const limit = { unit: 'minutes' as const, count: 2 };
    const taskViewApi = new TaskViewApiFake([toSavedView('gym', 'Gym', { limit })]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'Gym');

    await user.press(screen.getByRole('link', { name: /^Pack gym bag, step of / }));
    await user.press(await screen.findByRole('button', { name: 'Split' }));
    await user.press(screen.getByRole('button', { name: 'Split into 3 steps' }));

    expect(await screen.findByText('Split into 3 steps.')).toBeOnTheScreen();
    expect(screen).toHavePathname('/tasks/a');
    expect(readRowTitles()).toEqual([
      'Pack gym bag 1',
      'Pack gym bag 2',
      'Pack gym bag 3',
      'Put on shoes',
    ]);
  });
});

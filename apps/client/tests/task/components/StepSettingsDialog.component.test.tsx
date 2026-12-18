import { fireEvent, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('step settings dialog', () => {
  it('turns on wait for done for "Pack gym bag", marks its row, and saves only that step', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByDisplayValue('Pack gym bag');

    await user.press(screen.getByRole('button', { name: 'Step settings of Pack gym bag' }));

    expect(screen.getByText('Pack gym bag')).toBeOnTheScreen();
    expect(screen.getByRole('switch', { name: 'Wait for done' })).not.toBeChecked();

    await fireEvent(screen.getByRole('switch', { name: 'Wait for done' }), 'valueChange', true);

    expect(screen.getByRole('switch', { name: 'Wait for done' })).toBeChecked();

    await user.press(screen.getByRole('button', { name: 'Close' }));
    await jest.runOnlyPendingTimersAsync();

    expect(screen.queryByRole('switch', { name: 'Wait for done' })).not.toBeOnTheScreen();
    expect(
      screen.getByRole('button', { name: 'Step settings of Pack gym bag, waits for done' })
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Step settings of Put on shoes' })).toBeOnTheScreen();
    expect(taskApi.savedRequests.at(-1)?.steps).toEqual([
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

  it('locks the settings of a done step', async () => {
    const taskApi = new TaskApiFake([toGymTask('done')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    await screen.findByDisplayValue('Put on shoes');

    expect(screen.getByRole('button', { name: 'Step settings of Pack gym bag' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Step settings of Put on shoes' })).toBeEnabled();
  });
});

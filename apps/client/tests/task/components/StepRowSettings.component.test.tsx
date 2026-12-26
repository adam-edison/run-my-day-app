import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { openStep } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the settings of an open step', () => {
  it('opens "Pack gym bag", turns on its Wait for done, marks its row, and saves only that step', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByDisplayValue('Pack gym bag');

    await openStep(user, 'Pack gym bag');
    const waitButton = screen.getByRole('button', { name: 'Wait for done' });
    expect(waitButton).toHaveProp('aria-pressed', false);
    await user.press(waitButton);
    await jest.runOnlyPendingTimersAsync();

    expect(waitButton).toHaveProp('aria-pressed', true);
    expect(screen.getByLabelText('Waits for done')).toBeOnTheScreen();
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

  it('opens one step at a time, and closes it with a second press', async () => {
    const taskApi = new TaskApiFake([toGymTask('ready')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openStep(user, 'Pack gym bag');
    expect(
      screen.getByRole('button', { name: 'Change the loop count of Pack gym bag, 1 loop' })
    ).toBeOnTheScreen();
    await openStep(user, 'Put on shoes');
    expect(
      screen.queryByRole('button', { name: 'Change the loop count of Pack gym bag, 1 loop' })
    ).toBeNull();
    expect(
      screen.getByRole('button', { name: 'Change the loop count of Put on shoes, 1 loop' })
    ).toBeOnTheScreen();
    await openStep(user, 'Put on shoes');

    expect(screen.queryByRole('button', { name: /^Change the loop count/ })).toBeNull();
  });

  it('offers no settings for a done step', async () => {
    const taskApi = new TaskApiFake([toGymTask('done')]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    await screen.findByDisplayValue('Put on shoes');

    expect(screen.queryByRole('button', { name: 'Settings of Pack gym bag' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Settings of Put on shoes' })).toBeOnTheScreen();
  });
});

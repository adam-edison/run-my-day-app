import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

const wednesday = '2026-12-16T15:00:00.000Z';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('archive from the menu of a held task', () => {
  it('offers only Archive for a Done task, archives it with no question, and brings it back with Undo', async () => {
    const task = toOneStepTask('a', 'Pay rent', 'done');
    const taskApi = new TaskApiFake([task], wednesday);
    const clock = new ClockClientFake(new Date(wednesday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'More' }));
    await user.press(
      screen.getByRole('menuitemcheckbox', { name: 'Show Done and Canceled tasks' })
    );

    await user.longPress(await screen.findByRole('link', { name: 'Pay rent' }), { duration: 600 });
    expect(screen.queryByRole('menuitem', { name: 'Today' })).toBeNull();
    expect(screen.queryByRole('menuitem', { name: 'Pick a date' })).toBeNull();
    await user.press(screen.getByRole('menuitem', { name: 'Archive' }));

    expect(await screen.findByText('Archived.')).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.status).toBe('archived');

    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.status).toBe('done');
  });

  it('undoes the archive of the only task that a search found, while the search is open', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Pay rent', 'ready')], wednesday);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('button', { name: 'Search tasks' }));
    await user.type(screen.getByLabelText('Search tasks'), 'rent');

    await user.longPress(await screen.findByRole('link', { name: 'Pay rent' }), { duration: 600 });
    await user.press(screen.getByRole('menuitem', { name: 'Archive' }));
    expect(await screen.findByText('Archived.')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Pay rent' })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Search tasks')).toHaveDisplayValue('rent');
  });
});

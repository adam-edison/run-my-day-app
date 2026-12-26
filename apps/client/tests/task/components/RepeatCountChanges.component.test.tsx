import { act, screen, userEvent } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import {
  chooseInDueDialog,
  chooseRepeatCount,
  completeRepeatingTask,
  openDueDialog,
  setDueDate,
} from '../../_fixtures/task/due-dialog';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

const now = '2026-12-18T15:00:00.000Z';

const vitamins = {
  ...toOneStepTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', 'Vitamins', 'ready'),
  due: { date: '2026-12-18', time: null, isOptional: false },
  repeat: {
    type: 'dueDates' as const,
    ifMissed: 'oweAll' as const,
    rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
    ends: { type: 'afterCount' as const, count: 3, completedCount: 0 },
  },
};

describe('a repeat that ends after 3 times', () => {
  it('counts a completion once after it is undone and made again, keeps the count when the pattern changes, and starts over after the repeat is removed', async () => {
    const taskApi = new TaskApiFake([vitamins], now);
    const clock = new ClockClientFake(new Date(now));
    await openTasks(createAppClientsFake({ taskApi, clock }), `/tasks/${vitamins.id}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await completeRepeatingTask(user, 'Due, Tomorrow (Sat 19th)');
    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 2 left' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Undo the completion' }));
    await screen.findByRole('button', { name: 'Due, Today (Fri 18th)' });
    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 3 left' })).toBeOnTheScreen();

    await completeRepeatingTask(user, 'Due, Tomorrow (Sat 19th)');
    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 2 left' })).toBeOnTheScreen();

    await openDueDialog(user);
    await chooseInDueDialog(user, 'Repeat, Daily', 'Weekly on Saturday');
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 2 left' })).toBeOnTheScreen();

    await openDueDialog(user);
    await chooseInDueDialog(user, 'Repeat, Weekly on Saturday', 'Daily');
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 2 left' })).toBeOnTheScreen();
    await completeRepeatingTask(user, 'Due, Sun');
    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 1 left' })).toBeOnTheScreen();

    await openDueDialog(user);
    await chooseInDueDialog(user, 'Repeat, Daily', "Doesn't repeat");
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.queryByRole('button', { name: /^Ends, / })).toBeNull();

    await openDueDialog(user);
    await chooseInDueDialog(user, "Repeat, Doesn't repeat", 'Daily');
    await chooseRepeatCount(user, 'Repeat ends, Endless', '3');
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 3 left' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.repeat).toMatchObject({ ends: { count: 3, completedCount: 0 } });
  });

  it('refuses 1 time after a completion on another device, and shows that completion once 5 times are saved', async () => {
    const taskApi = new TaskApiFake([vitamins], now);
    const clock = new ClockClientFake(new Date(now));
    await openTasks(createAppClientsFake({ taskApi, clock }), `/tasks/${vitamins.id}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByRole('button', { name: 'Ends, After 3 times, 3 left' });
    await taskApi.completeTask({ id: vitamins.id });

    await openDueDialog(user);
    await chooseRepeatCount(user, 'Repeat ends, After 3 times, 3 left', '1');
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'This task was completed elsewhere, so the number of times is now too low. ' +
        'Choose a higher number to save.'
    );
    expect(screen.getByText('Not saved.')).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.repeat).toMatchObject({ ends: { count: 3, completedCount: 1 } });

    await openDueDialog(user);
    await chooseRepeatCount(user, 'Repeat ends, After 1 time, 1 left', '5');
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByText('All changes saved')).toBeOnTheScreen();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: 'Ends, After 5 times, 4 left' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.repeat).toMatchObject({ ends: { count: 5, completedCount: 1 } });
  });
});

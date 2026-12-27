import { act, fireEvent, userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

const wednesday = '2026-12-16T15:00:00.000Z';
const daily = {
  type: 'dueDates' as const,
  ifMissed: 'oweAll' as const,
  rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
  ends: { type: 'never' as const },
};

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('menu of a held task', () => {
  it('opens on press and hold, moves a task that is due today to tomorrow, and brings the date back with Undo', async () => {
    const task = {
      ...toOneStepTask('a', 'Pay rent', 'ready'),
      due: { date: '2026-12-16', time: '20:00', isOptional: false },
    };
    const taskApi = new TaskApiFake([task], wednesday);
    const clock = new ClockClientFake(new Date(wednesday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.longPress(await screen.findByRole('link', { name: 'Pay rent, Today 20:00' }), {
      duration: 600,
    });
    expect(screen.getByRole('menuitem', { name: 'Archive' })).toBeOnTheScreen();
    await user.press(screen.getByRole('menuitem', { name: 'Tomorrow' }));

    expect(await screen.findByText('Due Tomorrow (Thu 17th) 20:00.')).toBeOnTheScreen();
    expect(screen.queryByRole('menuitem', { name: 'Archive' })).toBeNull();
    expect(taskApi.tasks[0]).toMatchObject({
      due: { date: '2026-12-17', time: '20:00' },
      postponeCount: 1,
    });

    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('link', { name: 'Pay rent, Today 20:00' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]).toMatchObject({ due: { date: '2026-12-16' }, postponeCount: 0 });
    expect(screen.queryByText('Due Tomorrow (Thu 17th) 20:00.')).toBeNull();
  });

  it('opens on a right-click, and closes with no change', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Pay rent', 'ready')], wednesday);
    const clock = new ClockClientFake(new Date(wednesday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const preventDefault = jest.fn();

    const row = await screen.findByRole('link', { name: 'Pay rent' });
    await act(() =>
      fireEvent(row, 'contextMenu', { nativeEvent: { pointerType: 'mouse' }, preventDefault })
    );

    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('menuitem', { name: 'Archive' })).toBeOnTheScreen();
    expect(screen.queryByRole('menuitem', { name: 'No date' })).toBeNull();
    expect(screen.queryByRole('menuitem', { name: 'Next date' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('menuitem', { name: 'Archive' })).toBeNull();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('moves a daily task to its next date, and removes its date and repeat with "No date"', async () => {
    const task = {
      ...toOneStepTask('a', 'Vitamins', 'started'),
      due: { date: '2026-12-16', time: null, isOptional: false },
      repeat: daily,
    };
    const taskApi = new TaskApiFake([task], wednesday);
    const clock = new ClockClientFake(new Date(wednesday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.longPress(await screen.findByRole('link', { name: 'Vitamins, Today' }), {
      duration: 600,
    });
    await user.press(screen.getByRole('menuitem', { name: 'Next date' }));

    const moved = await screen.findByRole('link', { name: 'Vitamins, Tomorrow' });
    expect(taskApi.tasks[0]).toMatchObject({
      status: 'ready',
      due: { date: '2026-12-17' },
      completionCount: 0,
    });

    await user.longPress(moved, { duration: 600 });
    await user.press(screen.getByRole('menuitem', { name: 'No date' }));

    expect(await screen.findByText('The date is removed.')).toBeOnTheScreen();
    expect(taskApi.tasks[0]).toMatchObject({ due: null, repeat: null });

    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('link', { name: 'Vitamins, Tomorrow' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.repeat).toEqual(daily);
  });

  it('saves the date that is set on the due date page', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Pay rent', 'ready')], wednesday);
    const clock = new ClockClientFake(new Date(wednesday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.longPress(await screen.findByRole('link', { name: 'Pay rent' }), { duration: 600 });
    await user.press(screen.getByRole('menuitem', { name: 'Pick a date' }));
    await user.type(await screen.findByLabelText('Date'), '2026-12-24');
    await user.press(screen.getByRole('button', { name: 'Set date' }));

    expect(await screen.findByText('Due Thu, Dec 24.')).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.due).toEqual({ date: '2026-12-24', time: null, isOptional: false });
  });

  it('sends only the date that is picked for a task that repeats 3 times', async () => {
    const task = {
      ...toOneStepTask('a', 'Vitamins', 'ready'),
      due: { date: '2026-12-16', time: null, isOptional: false },
      repeat: { ...daily, ends: { type: 'afterCount' as const, count: 3, completedCount: 1 } },
    };
    const taskApi = new TaskApiFake([task], wednesday);
    const clock = new ClockClientFake(new Date(wednesday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.longPress(await screen.findByRole('link', { name: 'Vitamins, Today' }), {
      duration: 600,
    });
    await user.press(screen.getByRole('menuitem', { name: 'Pick a date' }));
    await user.clear(await screen.findByLabelText('Date'));
    await user.type(screen.getByLabelText('Date'), '2026-12-24');
    await user.press(screen.getByRole('button', { name: 'Set date' }));

    expect(await screen.findByText('Due Thu, Dec 24.')).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([
      {
        id: task.id,
        due: { date: '2026-12-24', time: null, isOptional: false },
        editEventId: null,
        changeId: expect.any(String),
      },
    ]);
  });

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

  it('says why a date is refused, and offers no Undo', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Pay rent', 'ready')], wednesday);
    jest.spyOn(taskApi, 'saveTask').mockResolvedValue({
      type: 'rejected',
      rejection: 'repeatDoesNotFit',
    });
    const clock = new ClockClientFake(new Date(wednesday));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.longPress(await screen.findByRole('link', { name: 'Pay rent' }), { duration: 600 });
    await user.press(screen.getByRole('menuitem', { name: 'Tomorrow' }));

    expect(
      await screen.findByText(
        'The repeat of this task does not allow this date. Your change is not saved.'
      )
    ).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Undo' })).toBeNull();
  });

  it('cancels the click that follows when the finger lifts after a hold, and keeps the click of a short press', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Pay rent', 'ready')], wednesday);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const row = await screen.findByRole('link', { name: 'Pay rent' });
    const cancelShortPress = jest.fn();
    const cancelHold = jest.fn();

    await act(() => fireEvent(row, 'touchEnd', { preventDefault: cancelShortPress }));
    await user.longPress(row, { duration: 600 });
    await act(() => fireEvent(row, 'touchEnd', { preventDefault: cancelHold }));

    expect(cancelShortPress).not.toHaveBeenCalled();
    expect(cancelHold).toHaveBeenCalledTimes(1);
  });

  it('opens the task editor on a short press, which shows how often the task was postponed', async () => {
    const task = { ...toOneStepTask('a', 'Pay rent', 'ready'), postponeCount: 2 };
    const taskApi = new TaskApiFake([task], wednesday);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('link', { name: 'Pay rent' }));

    expect(await screen.findByText('Postponed')).toBeOnTheScreen();
    expect(screen.getByText('2 times')).toBeOnTheScreen();
    expect(screen.queryByRole('menuitem', { name: 'Archive' })).toBeNull();
  });
});

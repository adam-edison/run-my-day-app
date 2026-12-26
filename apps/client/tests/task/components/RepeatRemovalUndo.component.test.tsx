import { act, screen, userEvent } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import {
  chooseInDueDialog,
  chooseRepeatCount,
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

const repeat = {
  type: 'dueDates' as const,
  ifMissed: 'oweAll' as const,
  rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
  ends: { type: 'afterCount' as const, count: 3, completedCount: 1 },
};

const antibiotics = {
  ...toOneStepTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', 'Antibiotics', 'ready'),
  due: { date: '2026-12-19', time: null, isOptional: false },
  repeat,
};

describe('undoing a removed repeat in the task editor', () => {
  it('brings back 2 times left after the repeat is removed, and after the due date is cleared, undone, redone, and undone again', async () => {
    const taskApi = new TaskApiFake([antibiotics]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${antibiotics.id}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openDueDialog(user);
    await chooseInDueDialog(user, 'Repeat, Daily', "Doesn't repeat");
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.queryByRole('button', { name: /^Ends, / })).toBeNull();
    expect(taskApi.tasks[0]?.repeat).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 2 left' })).toBeOnTheScreen();
    expect(taskApi.savedRequests.at(-1)).toMatchObject({ repeat, undoRepeatRemoval: true });

    await user.press(screen.getByRole('button', { name: 'Clear the due date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.queryByRole('button', { name: /^Ends, / })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 2 left' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Redo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.queryByRole('button', { name: /^Ends, / })).toBeNull();
    expect(taskApi.tasks[0]).toMatchObject({ due: null, repeat: null });
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 2 left' })).toBeOnTheScreen();
    expect(screen.getByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.savedRequests.at(-1)).toMatchObject({
      due: { date: '2026-12-19', time: null, isOptional: false },
      repeat,
      undoRepeatRemoval: true,
    });
    expect(taskApi.tasks[0]?.repeat).toEqual(repeat);
  });

  it('brings back 3 times left after the end changed to Endless and back to 3 times, when removing the repeat and then clearing the due date are undone', async () => {
    const taskApi = new TaskApiFake([antibiotics]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${antibiotics.id}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openDueDialog(user);
    await chooseInDueDialog(user, 'Repeat ends, After 3 times, 2 left', 'Endless');
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.queryByRole('button', { name: /^Ends, / })).toBeNull();
    await openDueDialog(user);
    await chooseRepeatCount(user, 'Repeat ends, Endless', '3');
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 3 left' })).toBeOnTheScreen();

    await openDueDialog(user);
    await chooseInDueDialog(user, 'Repeat, Daily', "Doesn't repeat");
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.queryByRole('button', { name: /^Ends, / })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 3 left' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Clear the due date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.queryByRole('button', { name: /^Ends, / })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 3 left' })).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.repeat).toMatchObject({ ends: { count: 3, completedCount: 0 } });
  });
});

import { act, screen, userEvent, within } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import {
  chooseInDueDialog,
  openDueDialog,
  replaceText,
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

const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('changes in the due date dialog before Set date', () => {
  it('fills the date from each shortcut on January 31', async () => {
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Renew passport', 'ready')]);
    const clock = new ClockClientFake(new Date('2027-01-31T17:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), `/tasks/${taskId}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const dialog = await openDueDialog(user);
    const shortcuts = within(dialog.getByLabelText('Date shortcuts'));
    const names = ['Today (Sun 31st)', 'Tomorrow (Mon 1st)', 'Next week', 'Next month'];
    expect(shortcuts.getAllByRole('button')).toHaveLength(names.length);
    names.forEach((name, index) => {
      expect(shortcuts.getAllByRole('button')[index]).toHaveAccessibleName(name);
    });
    expect(dialog.getByText('January 2027')).toBeOnTheScreen();
    const weekdays = dialog.getAllByText(/^[MTWFS]$/, { includeHiddenElements: true });
    expect(weekdays.map(weekday => weekday.props.children).join('')).toBe('MTWTFSS');

    await user.press(shortcuts.getByRole('button', { name: 'Next month' }));
    expect(dialog.getByLabelText('Date')).toHaveDisplayValue('2027-02-28');
    expect(dialog.getByText('February 2027')).toBeOnTheScreen();
    expect(dialog.getByRole('button', { name: 'February 28, 2027' })).toHaveProp(
      'aria-pressed',
      true
    );
    await user.press(shortcuts.getByRole('button', { name: 'Tomorrow (Mon 1st)' }));
    expect(dialog.getByLabelText('Date')).toHaveDisplayValue('2027-02-01');
    await user.press(shortcuts.getByRole('button', { name: 'Next week' }));
    expect(dialog.getByLabelText('Date')).toHaveDisplayValue('2027-02-07');
  });

  it('moves to the month of a muted day, stays on March for a date that does not exist, and keeps nothing after Close', async () => {
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Renew passport', 'ready')]);
    const clock = new ClockClientFake(new Date('2027-01-31T17:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), `/tasks/${taskId}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const dialog = await openDueDialog(user);
    await user.press(dialog.getByRole('button', { name: 'December 31, 2026' }));
    expect(dialog.getByLabelText('Date')).toHaveDisplayValue('2026-12-31');
    expect(dialog.getByText('December 2026')).toBeOnTheScreen();
    await replaceText(user, 'Date', '2027-03-05');
    await replaceText(user, 'Date', '2027-02-30');
    expect(dialog.getByText('March 2027')).toBeOnTheScreen();

    await user.press(dialog.getByRole('button', { name: 'Close' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'Due, No due date' })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('sets Today when Enter is pressed in the date', async () => {
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Renew passport', 'ready')]);
    const clock = new ClockClientFake(new Date('2027-01-31T17:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), `/tasks/${taskId}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const dialog = await openDueDialog(user);
    await user.press(dialog.getByRole('button', { name: 'Today (Sun 31st)' }));
    await user.type(dialog.getByLabelText('Date'), '', { submitEditing: true });
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText('Choose the due date')).toBeNull();
    expect(screen.getByRole('button', { name: 'Due, Today (Sun 31st)' })).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.due)).toEqual([
      { date: '2027-01-31', time: null, isOptional: false },
    ]);
  });

  it('empties the date, the time, and the repeat with the X, fills today when Daily is chosen, and keeps nothing after Close', async () => {
    const task = {
      ...toOneStepTask(taskId, 'Water the plants', 'ready'),
      due: { date: '2026-12-16', time: '09:30', isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'onDate' as const, date: '2026-12-31' },
      },
    };
    const message = 'A repeating task needs a due date. Enter a date, or remove the repeat.';
    const taskApi = new TaskApiFake([task]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), `/tasks/${taskId}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const dialog = await openDueDialog(user);
    await user.clear(dialog.getByLabelText('Date'));
    expect(dialog.queryByRole('button', { name: 'Clear the date' })).toBeNull();
    await setDueDate(user);
    expect(dialog.getByText(message)).toBeOnTheScreen();
    expect(dialog.getByRole('button', { name: 'Repeat ends, On Dec 31' })).toBeOnTheScreen();
    await user.type(dialog.getByLabelText('Date'), '2026-12-18');
    expect(dialog.queryByText(message)).toBeNull();

    await user.press(dialog.getByRole('button', { name: 'Clear the date' }));
    expect(dialog.getByLabelText('Date')).toHaveDisplayValue('');
    expect(dialog.getByLabelText('Time')).toHaveDisplayValue('');
    expect(dialog.queryByRole('button', { name: 'Clear the date' })).toBeNull();
    expect(dialog.queryByRole('button', { name: /^Repeat ends, / })).toBeNull();
    await chooseInDueDialog(user, "Repeat, Doesn't repeat", 'Daily');
    expect(dialog.getByRole('button', { name: 'Repeat ends, Endless' })).toBeOnTheScreen();
    expect(dialog.getByLabelText('Date')).toHaveDisplayValue('2026-12-18');
    await user.press(dialog.getByRole('button', { name: 'Close' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText('Choose the due date')).toBeNull();
    expect(screen.getByRole('button', { name: 'Ends, On Dec 31' })).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('keeps the date and the time after Back on the custom repeat page, and takes If missed away for an optional due date', async () => {
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Water the plants', 'ready')]);
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), `/tasks/${taskId}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const dialog = await openDueDialog(user);
    await user.type(dialog.getByLabelText('Date'), '2026-12-18');
    await user.type(dialog.getByLabelText('Time'), '09:30');
    await chooseInDueDialog(user, "Repeat, Doesn't repeat", 'Custom');
    await replaceText(user, 'Every', '4');
    await user.press(dialog.getByRole('button', { name: 'Back' }));
    expect(dialog.getByLabelText('Date')).toHaveDisplayValue('2026-12-18');
    expect(dialog.getByLabelText('Time')).toHaveDisplayValue('09:30');

    await chooseInDueDialog(user, "Repeat, Doesn't repeat", 'Custom');
    await replaceText(user, 'Every', '4');
    await user.press(dialog.getByRole('button', { name: 'Set repeat' }));
    expect(dialog.getByRole('button', { name: 'Repeat, Every 4 days' })).toBeOnTheScreen();
    expect(dialog.getByRole('button', { name: /^If missed, / })).toBeOnTheScreen();
    await user.press(dialog.getByRole('switch', { name: 'Optional' }));
    expect(dialog.queryByRole('button', { name: /^If missed, / })).toBeNull();
    await setDueDate(user);

    expect(
      screen.getByRole('button', { name: 'Due, Today (Fri 18th) 09:30, optional' })
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Repeat, Every 4 days' })).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: /^Ends, / })).toBeNull();
  });

  it('brings back a cleared due date with its time when Undo is pressed', async () => {
    const task = {
      ...toOneStepTask(taskId, 'Renew passport', 'ready'),
      due: { date: '2099-02-20', time: '09:30', isOptional: false },
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Clear the due date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole('button', { name: 'Due, No due date' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'Due, Feb 20 2099 09:30' })).toBeOnTheScreen();
    expect(screen.getByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.due)).toEqual([
      { date: '2099-02-20', time: '09:30', isOptional: false },
    ]);
  });
});

import { act, fireEvent, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { getOnlyHostElement } from '../../_fixtures/host-element';
import { openCustomRepeatPage } from '../../_fixtures/task/custom-repeat';
import { chooseInDueDialog, getDueDialog, openDueDialog } from '../../_fixtures/task/due-dialog';
import { toSavableTask } from '../../_fixtures/task/savable-task';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('lists of years and months in the calendars', () => {
  it('goes from April 2025 to June 2027 without changing or saving the due date', async () => {
    const due = { date: '2025-04-10', time: null, isOptional: false };
    const taskApi = new TaskApiFake([{ ...toSavableTask('Renew passport', 'ready'), due }]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const dialog = await openDueDialog(user);
    await user.press(dialog.getByRole('button', { name: 'April 2025, choose a year and a month' }));

    expect(screen.getByText('Choose a year')).toBeOnTheScreen();
    expect(screen.getAllByRole('radio')).toHaveLength(11);
    expect(screen.getByRole('radio', { name: '2020' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { name: '2030' })).toBeOnTheScreen();
    expect(screen.getByRole('radio', { checked: true })).toHaveTextContent('2025');
    await user.press(screen.getByRole('radio', { name: '2027' }));

    expect(screen.getByText('Choose a month in 2027')).toBeOnTheScreen();
    expect(screen.getAllByRole('radio')).toHaveLength(12);
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
    expect(dialog.getByText('April 2025')).toBeOnTheScreen();
    await user.press(screen.getByRole('radio', { name: 'June' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryAllByRole('radio')).toEqual([]);
    expect(dialog.getByText('June 2027')).toBeOnTheScreen();
    expect(dialog.getByRole('button', { name: 'June 15, 2027' })).toBeEnabled();
    expect(dialog.getByLabelText('Date')).toHaveDisplayValue('2025-04-10');
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('marks June in the months of 2027 while the calendar shows June 2027', async () => {
    const due = { date: '2027-06-15', time: null, isOptional: false };
    const taskApi = new TaskApiFake([{ ...toSavableTask('Renew passport', 'ready'), due }]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const dialog = await openDueDialog(user);
    await user.press(dialog.getByRole('button', { name: 'June 2027, choose a year and a month' }));
    await user.press(screen.getByRole('radio', { name: '2027' }));

    expect(screen.getByRole('radio', { checked: true })).toHaveTextContent('June');
  });

  it('keeps June 2027 after a close request, a press outside, and a press of Close, and starts with the years again', async () => {
    const due = { date: '2027-06-15', time: null, isOptional: false };
    const taskApi = new TaskApiFake([{ ...toSavableTask('Renew passport', 'ready'), due }]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const dialog = await openDueDialog(user);

    await user.press(dialog.getByRole('button', { name: 'June 2027, choose a year and a month' }));
    await user.press(screen.getByRole('radio', { name: '2028' }));
    const modals = screen.container.queryAll(
      node => typeof node.props.onRequestClose === 'function'
    );
    await fireEvent(modals.at(-1)!, 'requestClose');
    expect(screen.queryAllByRole('radio')).toEqual([]);
    expect(dialog.getByText('June 2027')).toBeOnTheScreen();

    await user.press(dialog.getByRole('button', { name: 'June 2027, choose a year and a month' }));
    await user.press(screen.getByRole('radio', { name: '2028' }));
    await user.press(
      getOnlyHostElement(
        node => node.props['aria-hidden'] === true && typeof node.props.onClick === 'function'
      )
    );
    expect(screen.queryAllByRole('radio')).toEqual([]);
    expect(dialog.getByText('June 2027')).toBeOnTheScreen();

    await user.press(dialog.getByRole('button', { name: 'June 2027, choose a year and a month' }));
    await user.press(screen.getByRole('radio', { name: '2028' }));
    await user.press(screen.getAllByRole('button', { name: 'Close' }).at(-1)!);
    expect(screen.queryAllByRole('radio')).toEqual([]);
    expect(dialog.getByText('June 2027')).toBeOnTheScreen();

    await user.press(dialog.getByRole('button', { name: 'June 2027, choose a year and a month' }));
    expect(screen.getByText('Choose a year')).toBeOnTheScreen();
  });

  it('shows 2027 to 2037 after the calendar goes from June 2027 to June 2032', async () => {
    const due = { date: '2027-06-15', time: null, isOptional: false };
    const taskApi = new TaskApiFake([{ ...toSavableTask('Renew passport', 'ready'), due }]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const dialog = await openDueDialog(user);
    await user.press(dialog.getByRole('button', { name: 'June 2027, choose a year and a month' }));
    await user.press(screen.getByRole('radio', { name: '2032' }));
    await user.press(screen.getByRole('radio', { name: 'June' }));
    await user.press(dialog.getByRole('button', { name: 'June 2032, choose a year and a month' }));

    const years = screen.getAllByRole('radio');
    expect(years[0]).toHaveTextContent('2027');
    expect(years.at(-1)).toHaveTextContent('2037');
  });

  it('goes to another year in the end date calendar, and leaves the due date calendar on its month', async () => {
    const due = { date: '2026-12-14', time: null, isOptional: false };
    const taskApi = new TaskApiFake([{ ...toSavableTask('Water plants', 'ready'), due }]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await openDueDialog(user);
    await chooseInDueDialog(user, "Repeat, Doesn't repeat", 'Daily');
    await chooseInDueDialog(user, 'Repeat ends, Endless', 'End by a date');
    const endCalendar = within(screen.getByLabelText('Choose the end date'));
    await user.press(
      endCalendar.getByRole('button', { name: 'December 2026, choose a year and a month' })
    );
    await user.press(screen.getByRole('radio', { name: '2025' }));
    await user.press(screen.getByRole('radio', { name: 'May' }));
    expect(endCalendar.getByText('May 2025')).toBeOnTheScreen();
    expect(endCalendar.getByRole('button', { name: 'May 20, 2025' })).toBeDisabled();
    await user.press(
      endCalendar.getByRole('button', { name: 'May 2025, choose a year and a month' })
    );
    await user.press(screen.getByRole('radio', { name: '2028' }));
    await user.press(screen.getByRole('radio', { name: 'March' }));
    await user.press(endCalendar.getByRole('button', { name: 'March 3, 2028' }));

    expect(getDueDialog().getByText('December 2026')).toBeOnTheScreen();
    expect(
      getDueDialog().getByRole('button', { name: 'Repeat ends, On Mar 3 2028' })
    ).toBeOnTheScreen();
  });

  it('goes to another year in the calendar of specific dates, and keeps the chosen dates', async () => {
    const { user } = await openCustomRepeatPage('2026-12-14');
    await chooseInDueDialog(user, 'Repeat by, By due dates', 'By specific dates');
    await user.press(getDueDialog().getByRole('button', { name: 'December 20, 2026' }));

    await user.press(
      getDueDialog().getByRole('button', { name: 'December 2026, choose a year and a month' })
    );
    await user.press(screen.getByRole('radio', { name: '2028' }));
    await user.press(screen.getByRole('radio', { name: 'March' }));
    await user.press(getDueDialog().getByRole('button', { name: 'March 3, 2028' }));
    await user.press(getDueDialog().getByRole('button', { name: 'Set repeat' }));

    expect(
      getDueDialog().getByRole('button', { name: 'Repeat, On 2 specific dates' })
    ).toBeOnTheScreen();
  });
});

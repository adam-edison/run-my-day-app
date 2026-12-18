import { act, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { openCustomRepeatPage } from '../../_fixtures/task/custom-repeat';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the custom repeat page in the due date dialog', () => {
  it('opens from Custom with a back arrow and every 1 day by due dates', async () => {
    const { dialog } = await openCustomRepeatPage('2027-01-14');

    expect(
      within(dialog).getByRole('button', { name: 'Back to the date dialog' })
    ).toBeOnTheScreen();
    expect(within(dialog).getByText('Custom repeat')).toBeOnTheScreen();
    expect(
      within(dialog).getByRole('button', { name: 'Repeat by, By due dates' })
    ).toBeOnTheScreen();
    expect(
      within(dialog).queryByText('Due dates keep the rhythm. Completion date keeps the gap.')
    ).not.toBeOnTheScreen();
    expect(within(dialog).getByLabelText('Every')).toHaveDisplayValue('1');
    expect(within(dialog).getByRole('button', { name: 'Unit, Day' })).toBeOnTheScreen();
    expect(within(dialog).queryByRole('button', { name: 'Set date' })).not.toBeOnTheScreen();
  });

  it('keeps Every at 3 after Days is chosen again', async () => {
    const { user, dialog } = await openCustomRepeatPage('2027-01-14');

    await user.clear(within(dialog).getByLabelText('Every'));
    await user.type(within(dialog).getByLabelText('Every'), '3');
    await user.press(within(dialog).getByRole('button', { name: 'Unit, Days' }));
    await user.press(screen.getByRole('radio', { name: 'Days' }));

    expect(within(dialog).getByLabelText('Every')).toHaveDisplayValue('3');
  });

  it('checks Skip weekends with its box, unchecks it with its label, and shows its explanation', async () => {
    const { user, dialog } = await openCustomRepeatPage('2027-01-14');
    const skipWeekends = within(dialog).getByRole('checkbox', { name: 'Skip weekends' });

    await user.press(skipWeekends);
    expect(skipWeekends).toBeChecked();
    await user.press(within(skipWeekends).getByText('Skip weekends'));

    expect(skipWeekends).not.toBeChecked();
    expect(
      within(dialog).getByText('Saturday and Sunday dates are dropped, and counting goes on.')
    ).toBeOnTheScreen();
  });

  it('stays on the page with the error when Every is 0', async () => {
    const { user, dialog } = await openCustomRepeatPage('2027-01-14');

    await user.clear(within(dialog).getByLabelText('Every'));
    await user.type(within(dialog).getByLabelText('Every'), '0');
    await user.press(within(dialog).getByRole('button', { name: 'Back to the date dialog' }));

    expect(
      within(dialog).getByText('Enter how often it repeats as a number from 1 to 999.')
    ).toBeOnTheScreen();
    expect(within(dialog).getByText('Custom repeat')).toBeOnTheScreen();
  });

  it('saves every 2 weeks on Tuesday and Thursday by due dates', async () => {
    const { taskApi, user, dialog } = await openCustomRepeatPage('2027-01-14');

    await user.clear(within(dialog).getByLabelText('Every'));
    await user.type(within(dialog).getByLabelText('Every'), '2');
    await user.press(within(dialog).getByRole('button', { name: 'Unit, Days' }));
    await user.press(screen.getByRole('radio', { name: 'Weeks' }));
    expect(within(dialog).getByRole('checkbox', { name: 'Thursday' })).toBeChecked();
    await user.press(within(dialog).getByRole('checkbox', { name: 'Tuesday' }));
    await user.press(within(dialog).getByRole('button', { name: 'Back to the date dialog' }));
    expect(
      within(dialog).getByRole('button', { name: 'Repeat, Every 2 weeks on Tuesday and Thursday' })
    ).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'weekly', interval: 2, days: ['tuesday', 'thursday'] },
        ends: { type: 'never' },
      },
    ]);
  });

  it('saves 3 days after completion with the Repeat ends box still shown', async () => {
    const { taskApi, user, dialog } = await openCustomRepeatPage('2027-01-14');

    await user.press(within(dialog).getByRole('button', { name: 'Repeat by, By due dates' }));
    await user.press(screen.getByRole('radio', { name: 'By completion date' }));
    expect(within(dialog).queryByRole('checkbox', { name: 'Skip weekends' })).not.toBeOnTheScreen();
    expect(within(dialog).getByText('after completion')).toBeOnTheScreen();
    expect(within(dialog).queryByText('Every')).not.toBeOnTheScreen();
    await user.clear(within(dialog).getByLabelText('Every'));
    await user.type(within(dialog).getByLabelText('Every'), '3');
    await user.press(within(dialog).getByRole('button', { name: 'Back to the date dialog' }));
    expect(within(dialog).getByRole('button', { name: 'Repeat ends, Never' })).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      { type: 'completionDate', interval: 3, unit: 'days', ends: { type: 'never' } },
    ]);
  });

  it('saves specific dates after the due date and hides the Repeat ends box', async () => {
    const { taskApi, user, dialog } = await openCustomRepeatPage('2027-01-14');

    await user.press(within(dialog).getByRole('button', { name: 'Repeat by, By due dates' }));
    await user.press(screen.getByRole('radio', { name: 'By specific dates' }));
    expect(within(dialog).getByText('Press each date the task is due on.')).toBeOnTheScreen();
    expect(within(dialog).getByRole('button', { name: /^January 14, 2027/ })).toBeDisabled();
    await user.press(within(dialog).getByRole('button', { name: 'Back to the date dialog' }));
    expect(within(dialog).getByText('Choose at least one date.')).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: /^January 28, 2027/ }));
    await user.press(within(dialog).getByRole('button', { name: /^January 20, 2027/ }));
    await user.press(within(dialog).getByRole('button', { name: 'Back to the date dialog' }));
    expect(
      within(dialog).getByRole('button', { name: 'Repeat, On 2 specific dates' })
    ).toBeOnTheScreen();
    expect(within(dialog).queryByRole('button', { name: /^Repeat ends, / })).not.toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      { type: 'specificDates', dates: ['2027-01-20', '2027-01-28'] },
    ]);
  });
});

import { act, screen, within } from '@testing-library/react-native';

import { openCustomRepeatPage } from '../../_fixtures/task/custom-repeat';
import {
  chooseInDueDialog,
  openDueDialog,
  replaceText,
  setDueDate,
} from '../../_fixtures/task/due-dialog';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('changing a custom repeat in the due date dialog', () => {
  it('refuses every 7 days without weekends and a week with no day, and then sets every 2 weeks on Friday', async () => {
    const { user } = await openCustomRepeatPage('2027-01-14');
    const dialog = within(screen.getByLabelText('Choose the due date'));

    await replaceText(user, 'Every', '7');
    await user.press(dialog.getByRole('switch', { name: 'Skip weekends' }));
    await user.press(dialog.getByRole('button', { name: 'Set repeat' }));
    expect(
      dialog.getByText(
        'Every 7 days, or any multiple of 7, always lands on the same day of the week. ' +
          'Turn off Skip weekends or change the number.'
      )
    ).toBeOnTheScreen();

    await replaceText(user, 'Every', '2');
    await user.press(dialog.getByRole('switch', { name: 'Skip weekends' }));
    await chooseInDueDialog(user, 'Unit, Days', 'Weeks');
    expect(dialog.queryByRole('switch', { name: 'Skip weekends' })).toBeNull();
    await user.press(dialog.getByRole('checkbox', { name: 'Thursday' }));
    await user.press(dialog.getByRole('button', { name: 'Set repeat' }));
    expect(dialog.getByText('Choose at least one day.')).toBeOnTheScreen();

    await user.press(dialog.getByRole('checkbox', { name: 'Friday' }));
    await user.press(dialog.getByRole('button', { name: 'Set repeat' }));
    expect(
      dialog.getByRole('button', { name: 'Repeat, Every 2 weeks on Friday' })
    ).toBeOnTheScreen();
    expect(dialog.getByRole('button', { name: 'Repeat ends, Endless' })).toBeOnTheScreen();
  });

  it('keeps Every at 2 through months, years, and weeks, and opens with the saved weeks again', async () => {
    const { taskApi, user } = await openCustomRepeatPage('2027-01-14');
    const dialog = within(screen.getByLabelText('Choose the due date'));

    await replaceText(user, 'Every', '2');
    await chooseInDueDialog(user, 'Unit, Days', 'Months');
    expect(dialog.getByLabelText('Every')).toHaveDisplayValue('2');
    await chooseInDueDialog(user, 'On, On the 14th', 'On the 2nd Thursday');
    await user.press(dialog.getByRole('button', { name: 'Set repeat' }));
    await chooseInDueDialog(user, 'Repeat, Every 2 months on the 2nd Thursday', 'Custom');
    await chooseInDueDialog(user, 'Unit, Months', 'Years');
    await user.press(dialog.getByRole('button', { name: 'Set repeat' }));
    await chooseInDueDialog(user, 'Repeat, Every 2 years on January 14', 'Custom');
    await chooseInDueDialog(user, 'Unit, Years', 'Weeks');
    await user.press(dialog.getByRole('button', { name: 'Set repeat' }));
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(
      screen.getByRole('button', { name: 'Repeat, Every 2 weeks on Thursday' })
    ).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => task.repeat)).toEqual([
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'weekly', interval: 2, days: ['thursday'] },
        ends: { type: 'never' },
      },
    ]);

    const openedAgain = await openDueDialog(user);
    await chooseInDueDialog(user, 'Repeat, Every 2 weeks on Thursday', 'Custom');
    expect(openedAgain.getByLabelText('Every')).toHaveDisplayValue('2');
    expect(openedAgain.getByRole('button', { name: 'Unit, Weeks' })).toBeOnTheScreen();
    expect(openedAgain.getByRole('checkbox', { name: 'Thursday' })).toBeChecked();
  });

  it('keeps 2 years when the repeat changes to By completion date, sets 2 specific dates in two months, and keeps them after the X', async () => {
    const { taskApi, user } = await openCustomRepeatPage('2027-01-14');
    const dialog = within(screen.getByLabelText('Choose the due date'));

    await replaceText(user, 'Every', '2');
    await chooseInDueDialog(user, 'Unit, Days', 'Years');
    await chooseInDueDialog(user, 'Repeat by, By due dates', 'By completion date');
    expect(dialog.getByLabelText('Every')).toHaveDisplayValue('2');
    expect(dialog.getByRole('button', { name: 'Unit, Years' })).toBeOnTheScreen();

    await chooseInDueDialog(user, 'Repeat by, By completion date', 'By specific dates');
    expect(dialog.getByRole('button', { name: /^January 13, 2027/ })).toBeDisabled();
    await user.press(dialog.getByRole('button', { name: /^January 20, 2027/ }));
    await user.press(dialog.getByRole('button', { name: /^January 28, 2027/ }));
    await user.press(dialog.getByRole('button', { name: /^January 20, 2027/ }));
    await user.press(dialog.getByRole('button', { name: 'Show the next month' }));
    await user.press(dialog.getByRole('button', { name: /^February 3, 2027/ }));
    await user.press(dialog.getByRole('button', { name: 'Set repeat' }));
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));
    const savedRepeat = { type: 'specificDates', dates: ['2027-01-28', '2027-02-03'] };
    expect(taskApi.tasks.map(task => task.repeat)).toEqual([savedRepeat]);

    const openedAgain = await openDueDialog(user);
    await chooseInDueDialog(user, 'Repeat, On 2 specific dates', 'Custom');
    await chooseInDueDialog(user, 'Repeat by, By specific dates', 'By due dates');
    await user.press(openedAgain.getByRole('button', { name: 'Set repeat' }));
    await user.press(openedAgain.getByRole('button', { name: 'Close' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.queryByLabelText('Choose the due date')).toBeNull();
    expect(screen.getByRole('button', { name: 'Repeat, On 2 specific dates' })).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => task.repeat)).toEqual([savedRepeat]);
  });
});

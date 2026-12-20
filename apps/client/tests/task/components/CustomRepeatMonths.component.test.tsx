import { act, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { openCustomRepeatPage } from '../../_fixtures/task/custom-repeat';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the month choices on the custom repeat page', () => {
  it('offers each month choice of a Monday January 25 due date', async () => {
    const { user, dialog } = await openCustomRepeatPage('2027-01-25');

    await user.press(within(dialog).getByRole('button', { name: 'Unit, Day' }));
    await user.press(screen.getByRole('radio', { name: 'Month' }));
    expect(
      within(dialog).getByText('A month without this day, such as the 31st in April, is skipped.')
    ).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'On, On the 25th' }));

    const choices = ['On the 25th', 'On the 4th Monday', 'On the last Monday', 'On the last day'];

    expect(screen.getAllByRole('radio')).toHaveLength(choices.length);
    for (const choice of choices) {
      expect(screen.getByRole('radio', { name: choice })).toBeOnTheScreen();
    }
  });

  it.each([
    ['On the 25th', { type: 'day', day: 25 }],
    ['On the 4th Monday', { type: 'position', position: 4, day: 'monday' }],
    ['On the last Monday', { type: 'position', position: -1, day: 'monday' }],
    ['On the last day', { type: 'lastDay' }],
  ])('saves a monthly repeat %s', async (choice, on) => {
    const { taskApi, user, dialog } = await openCustomRepeatPage('2027-01-25');

    await user.press(within(dialog).getByRole('button', { name: 'Unit, Day' }));
    await user.press(screen.getByRole('radio', { name: 'Month' }));
    await user.press(within(dialog).getByRole('button', { name: 'On, On the 25th' }));
    await user.press(screen.getByRole('radio', { name: choice }));
    await user.press(within(dialog).getByRole('button', { name: 'Back to the date dialog' }));
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'monthly', interval: 1, on },
        ends: { type: 'never' },
      },
    ]);
  });

  it('saves a yearly repeat on the due date month and day', async () => {
    const { taskApi, user, dialog } = await openCustomRepeatPage('2027-01-25');

    await user.press(within(dialog).getByRole('button', { name: 'Unit, Day' }));
    await user.press(screen.getByRole('radio', { name: 'Year' }));
    await user.press(within(dialog).getByRole('button', { name: 'Back to the date dialog' }));
    expect(
      within(dialog).getByRole('button', { name: 'Repeat, Yearly on January 25' })
    ).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.savedRequests.map(request => request.repeat)).toEqual([
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'yearly', interval: 1, month: 1, day: 25 },
        ends: { type: 'never' },
      },
    ]);
  });
});

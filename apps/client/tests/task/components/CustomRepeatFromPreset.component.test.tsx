import { userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openCustomRepeatPage } from '../../_fixtures/task/custom-repeat';
import {
  chooseInDueDialog,
  chooseRepeatCount,
  getDueDialog,
  replaceText,
} from '../../_fixtures/task/due-dialog';
import { openTasks } from '../../_fixtures/task/task-routes';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('Custom chosen after a repeat preset in the due date dialog', () => {
  it('fills every 1 week on Monday, the due date weekday, after Weekly on Monday', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      completionCount: 0,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: { date: '2026-12-14', time: null, isOptional: false },
      repeat: null,
      title: 'Take out recycling',
      groups: [],
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Take out recycling',
          estimateSeconds: 300,
          loopCount: 1,
          waitForDone: false,
          groupId: null,
          status: 'ready' as const,
          timeSpentSeconds: null,
          finishedRounds: 0,
          finishedLoops: 0,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: /^Due, / }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.press(within(dialog).getByRole('button', { name: "Repeat, Doesn't repeat" }));
    await user.press(screen.getByRole('menuitem', { name: 'Weekly on Monday' }));
    await user.press(within(dialog).getByRole('button', { name: 'Repeat, Weekly on Monday' }));
    await user.press(screen.getByRole('menuitem', { name: 'Custom' }));

    expect(
      within(dialog).getByRole('button', { name: 'Repeat by, By due dates' })
    ).toBeOnTheScreen();
    expect(within(dialog).getByLabelText('Every')).toHaveDisplayValue('1');
    expect(within(dialog).getByRole('button', { name: 'Unit, Week' })).toBeOnTheScreen();
    expect(within(dialog).getByRole('checkbox', { name: 'Monday' })).toBeChecked();
    expect(within(dialog).getAllByRole('checkbox', { checked: true })).toHaveLength(1);
  });

  it.each([
    { preset: 'Daily', unit: 'Unit, Day', days: [] },
    {
      preset: 'Every weekday',
      unit: 'Unit, Week',
      days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
    },
    { preset: 'Monthly on the 14th', unit: 'Unit, Month', days: [] },
    { preset: 'Yearly on January 14', unit: 'Unit, Year', days: [] },
  ])(
    'replaces an earlier every 2 weeks on Thursday with every 1 and $unit after $preset',
    async ({ preset, unit, days }) => {
      const { user } = await openCustomRepeatPage('2027-01-14');
      const dialog = getDueDialog();
      await replaceText(user, 'Every', '2');
      await chooseInDueDialog(user, 'Unit, Days', 'Weeks');
      await user.press(dialog.getByRole('button', { name: 'Set repeat' }));

      await chooseInDueDialog(user, 'Repeat, Every 2 weeks on Thursday', preset);
      await chooseInDueDialog(user, `Repeat, ${preset}`, 'Custom');

      expect(dialog.getByLabelText('Every')).toHaveDisplayValue('1');
      expect(dialog.getByRole('button', { name: unit })).toBeOnTheScreen();
      expect(dialog.queryAllByRole('checkbox', { checked: true })).toHaveLength(days.length);
      for (const day of days) {
        expect(dialog.getByRole('checkbox', { name: day })).toBeChecked();
      }
    }
  );

  it('keeps the end after 3 times when the custom repeat is set', async () => {
    const { user } = await openCustomRepeatPage('2027-01-14');
    const dialog = getDueDialog();
    await user.press(dialog.getByRole('button', { name: 'Set repeat' }));
    await chooseInDueDialog(user, 'Repeat, Daily', 'Weekly on Thursday');
    await chooseRepeatCount(user, 'Repeat ends, Endless', '3');

    await chooseInDueDialog(user, 'Repeat, Weekly on Thursday', 'Custom');
    await user.press(dialog.getByRole('button', { name: 'Set repeat' }));

    expect(
      dialog.getByRole('button', { name: 'Repeat ends, After 3 times, 3 left' })
    ).toBeOnTheScreen();
  });
});

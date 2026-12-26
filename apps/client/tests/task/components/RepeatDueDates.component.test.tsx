import { act, screen, userEvent } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import {
  chooseInDueDialog,
  completeRepeatingTask,
  openDueDialog,
  replaceText,
  setDueDate,
} from '../../_fixtures/task/due-dialog';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { goBackToTasks } from '../../_fixtures/task/task-status';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

const now = '2026-12-18T15:00:00.000Z';
const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

describe('the next due date of a repeating task in the task editor', () => {
  it('moves a daily task due Tuesday to Wednesday when it is completed on Friday, and shows it overdue in the task list', async () => {
    const task = {
      ...toOneStepTask(taskId, 'Take vitamins', 'ready'),
      due: { date: '2026-12-15', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
    };
    const taskApi = new TaskApiFake([task], now);
    const clock = new ClockClientFake(new Date(now));
    await openTasks(createAppClientsFake({ taskApi, clock }), `/tasks/${taskId}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByRole('button', { name: 'Due, Tue, overdue' });

    await completeRepeatingTask(user, 'Due, Wed, overdue');

    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(screen.getByText('All changes saved')).toBeOnTheScreen();
    await goBackToTasks(user);
    expect(
      await screen.findByRole('link', { name: 'Take vitamins, Wed, overdue' })
    ).toBeOnTheScreen();
  });

  it('keeps Monthly on the 31st when the due date moves to April 30 and completes it to May 31, and completes Monthly on the 30th to May 30', async () => {
    const task = {
      ...toOneStepTask(taskId, 'Pay rent', 'ready'),
      due: { date: '2027-03-31', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'monthly' as const, interval: 1, on: { type: 'day' as const, day: 31 } },
        ends: { type: 'never' as const },
      },
    };
    const taskApi = new TaskApiFake([task], now);
    const clock = new ClockClientFake(new Date(now));
    await openTasks(createAppClientsFake({ taskApi, clock }), `/tasks/${taskId}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const dialog = await openDueDialog(user);
    await replaceText(user, 'Date', '2027-04-30');
    expect(dialog.getByRole('button', { name: 'Repeat, Monthly on the 31st' })).toBeOnTheScreen();
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));
    expect(screen.getByRole('button', { name: 'Due, Apr 30 2027' })).toBeOnTheScreen();
    await completeRepeatingTask(user, 'Due, May 31 2027');

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await screen.findByRole('button', { name: 'Due, Apr 30 2027' });
    const openedAgain = await openDueDialog(user);
    await user.press(openedAgain.getByRole('button', { name: 'Repeat, Monthly on the 31st' }));
    const presets = [
      "Doesn't repeat",
      'Daily',
      'Weekly on Friday',
      'Every weekday',
      'Monthly on the 30th',
      'Yearly on April 30',
      'Custom',
    ];
    expect(screen.getAllByRole('menuitem')).toHaveLength(presets.length);
    presets.forEach((preset, index) => {
      expect(screen.getAllByRole('menuitem')[index]).toHaveAccessibleName(preset);
    });
    await user.press(screen.getByRole('menuitem', { name: 'Monthly on the 30th' }));
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await completeRepeatingTask(user, 'Due, May 30 2027');

    expect(taskApi.tasks.map(saved => saved.due?.date)).toEqual(['2027-05-30']);
  });

  it('moves a task due yesterday that repeats 7 days after completion to 7 days from today', async () => {
    const task = {
      ...toOneStepTask(taskId, 'Clean the fridge', 'ready'),
      due: { date: '2026-12-17', time: null, isOptional: false },
    };
    const taskApi = new TaskApiFake([task], now);
    const clock = new ClockClientFake(new Date(now));
    await openTasks(createAppClientsFake({ taskApi, clock }), `/tasks/${taskId}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    const dialog = await openDueDialog(user);
    await chooseInDueDialog(user, "Repeat, Doesn't repeat", 'Custom');
    await replaceText(user, 'Every', '7');
    await chooseInDueDialog(user, 'Repeat by, By due dates', 'By completion date');
    await user.press(dialog.getByRole('button', { name: 'Set repeat' }));
    expect(
      dialog.getByRole('button', { name: 'Repeat, 7 days after completion' })
    ).toBeOnTheScreen();
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));
    await completeRepeatingTask(user, 'Due, Dec 25');

    expect(taskApi.tasks.map(saved => saved.due?.date)).toEqual(['2026-12-25']);
  });
});

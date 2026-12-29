import { act, screen, userEvent } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import {
  chooseInDueDialog,
  getDueDialog,
  openDueDialog,
  setDueDate,
} from '../../_fixtures/task/due-dialog';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

const taskId = '5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('the setting for a missed due date', () => {
  it('appears with the date, explains its two choices for a one-time task, and replaces the Optional switch', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Buy milk', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}`);
    const dialog = await openDueDialog(user);

    expect(dialog.queryByRole('button', { name: /^If you miss/ })).toBeNull();
    expect(dialog.queryByRole('switch', { name: 'Optional' })).toBeNull();

    await user.press(dialog.getByRole('button', { name: /^Tomorrow/ }));
    await user.press(dialog.getByRole('button', { name: 'If you miss it, Keep it overdue' }));

    expect(screen.getAllByRole('menuitem').map(item => item.props.accessibilityLabel)).toEqual([
      'Keep it overdue, It stays overdue until you do it',
      'Move it to the next day, It is due again each day until you do it',
    ]);
    expect(screen.getByText('It stays overdue until you do it')).toBeOnTheScreen();
  });

  it('saves "Keep just one", then "Skip it", and then "Keep them all", and shows each on the task page', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const task = {
      ...toOneStepTask(taskId, 'Push-ups', 'ready'),
      due: { date: '2026-12-17', time: null, isOptional: false },
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}`);
    await openDueDialog(user);
    await chooseInDueDialog(user, "Repeat, Doesn't repeat", 'Daily');
    await chooseInDueDialog(user, 'If you miss one, Keep them all', 'Keep just one, One stays due');
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.tasks[0]).toMatchObject({
      due: { isOptional: false },
      repeat: { ifMissed: 'stayOverdue' },
    });

    await user.press(screen.getByRole('button', { name: 'If missed, Keep just one' }));
    await chooseInDueDialog(
      user,
      'If you miss one, Keep just one',
      'Skip it, It moves to its next date'
    );
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.tasks[0]).toMatchObject({ due: { isOptional: true } });

    await user.press(screen.getByRole('button', { name: 'If missed, Skip it' }));
    await chooseInDueDialog(
      user,
      'If you miss one, Skip it',
      'Keep them all, Every missed one stays due'
    );
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(taskApi.tasks[0]).toMatchObject({
      due: { isOptional: false },
      repeat: { ifMissed: 'oweAll' },
    });
    expect(screen.getByRole('button', { name: 'If missed, Keep them all' })).toBeOnTheScreen();
  });

  it('changes "Skip it" to "Move it to the next day" when the repeat is removed', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const task = {
      ...toOneStepTask(taskId, 'Stretch', 'ready'),
      due: { date: '2026-12-19', time: null, isOptional: true },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ifMissed: 'oweAll' as const,
        ends: { type: 'never' as const },
      },
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}`);
    const dialog = await openDueDialog(user);

    expect(dialog.getByRole('button', { name: 'If you miss one, Skip it' })).toBeOnTheScreen();

    await chooseInDueDialog(user, 'Repeat, Daily', "Doesn't repeat");

    expect(
      dialog.getByRole('button', { name: 'If you miss it, Move it to the next day' })
    ).toBeOnTheScreen();

    await setDueDate(user);

    expect(
      await screen.findByRole('button', { name: 'If missed, Move it to the next day' })
    ).toBeOnTheScreen();
  });

  it('offers "Keep them all" and "Skip it" for specific dates, and "Move it to the next day" after a change to completion date', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const task = {
      ...toOneStepTask(taskId, 'Watch the lecture', 'ready'),
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: { type: 'specificDates' as const, dates: ['2026-12-18', '2026-12-20'] },
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}`);
    const dialog = await openDueDialog(user);
    await user.press(dialog.getByRole('button', { name: 'If you miss one, Keep them all' }));

    expect(screen.getAllByRole('menuitem').map(item => item.props.accessibilityLabel)).toEqual([
      'Keep them all, Every missed one stays due',
      'Skip it, It moves to its next date',
    ]);

    await user.press(screen.getByRole('menuitem', { name: 'Skip it, It moves to its next date' }));
    await user.press(dialog.getByRole('button', { name: /^Repeat, / }));
    await user.press(screen.getByRole('menuitem', { name: 'Custom' }));
    await chooseInDueDialog(user, 'Repeat by, By specific dates', 'By completion date');
    await user.press(dialog.getByRole('button', { name: 'Set repeat' }));

    expect(
      dialog.getByRole('button', { name: 'If you miss it, Move it to the next day' })
    ).toBeOnTheScreen();
  });

  it('keeps the earlier setting when the dialog closes without saving, and brings it back with Undo after a save', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const task = {
      ...toOneStepTask(taskId, 'Call the bank', 'ready'),
      due: { date: '2026-12-19', time: null, isOptional: true },
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}`);
    await user.press(
      await screen.findByRole('button', { name: 'If missed, Move it to the next day' })
    );
    await chooseInDueDialog(
      user,
      'If you miss it, Move it to the next day',
      'Keep it overdue, It stays overdue until you do it'
    );
    await user.press(getDueDialog().getByRole('button', { name: 'Close' }));

    expect(
      screen.getByRole('button', { name: 'If missed, Move it to the next day' })
    ).toBeOnTheScreen();
    expect(taskApi.savedRequests).toEqual([]);

    await openDueDialog(user);
    await chooseInDueDialog(
      user,
      'If you miss it, Move it to the next day',
      'Keep it overdue, It stays overdue until you do it'
    );
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'If missed, Keep it overdue' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(
      screen.getByRole('button', { name: 'If missed, Move it to the next day' })
    ).toBeOnTheScreen();
    expect(taskApi.tasks[0]?.due).toEqual({ date: '2026-12-19', time: null, isOptional: true });
  });

  it.each(['done', 'canceled'] as const)(
    'shows the setting of a %s task without a way to change it',
    async status => {
      const task = {
        ...toOneStepTask(taskId, 'Stretch', status),
        due: { date: '2026-12-19', time: null, isOptional: true },
      };
      const taskApi = new TaskApiFake([task]);
      await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}`);

      expect(await screen.findByLabelText('If missed, Move it to the next day')).toBeOnTheScreen();
      expect(screen.queryByRole('button', { name: /^If missed, / })).toBeNull();
    }
  );
});

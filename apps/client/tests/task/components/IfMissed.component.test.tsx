import { screen, userEvent } from '@testing-library/react-native';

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

describe('the If missed setting in the due date dialog', () => {
  it('saves Stay overdue, and shows it again after the due date was optional', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const task = {
      ...toOneStepTask(taskId, 'Push-ups', 'ready'),
      due: { date: '2026-12-17', time: null, isOptional: false },
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}`);
    await openDueDialog(user);

    expect(getDueDialog().queryByRole('button', { name: /^If missed, / })).toBeNull();

    await chooseInDueDialog(user, "Repeat, Doesn't repeat", 'Daily');
    await chooseInDueDialog(user, 'If missed, Owe all', 'Stay overdue');
    await setDueDate(user);
    await screen.findByText('All changes saved');

    expect(taskApi.tasks[0]?.repeat).toMatchObject({ ifMissed: 'stayOverdue' });

    await openDueDialog(user);
    await user.press(getDueDialog().getByRole('switch', { name: 'Optional' }));
    await setDueDate(user);
    await screen.findByText('All changes saved');
    await openDueDialog(user);

    expect(getDueDialog().queryByRole('button', { name: /^If missed, / })).toBeNull();

    await user.press(getDueDialog().getByRole('switch', { name: 'Optional' }));

    expect(
      getDueDialog().getByRole('button', { name: 'If missed, Stay overdue' })
    ).toBeOnTheScreen();
  });
});

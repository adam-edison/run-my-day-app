import { screen, userEvent } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openAddWindow } from '../../_fixtures/task/add-window';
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

describe('a repeat that is chosen before a date', () => {
  it('makes a new task due today from a custom repeat', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openTasks(createAppClientsFake());
    await openAddWindow(user);
    await user.press(screen.getByRole('button', { name: 'Repeat' }));

    await chooseInDueDialog(user, "Repeat, Doesn't repeat", 'Custom');
    await user.press(getDueDialog().getByRole('button', { name: 'Set repeat' }));
    const filledDate = getDueDialog().getByLabelText('Date').props.value;
    await setDueDate(user);

    expect(filledDate).toBe('2026-12-17');
    expect(await screen.findByRole('button', { name: 'Date, Today (Thu 17th)' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Repeat, Daily' })).toBeOnTheScreen();
  });

  it('makes a saved task due today, and one Undo takes the repeat and the date back', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    const taskApi = new TaskApiFake([toOneStepTask(taskId, 'Pay rent', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi }), `/tasks/${taskId}`);
    await openDueDialog(user);

    await chooseInDueDialog(user, "Repeat, Doesn't repeat", 'Monthly');
    await setDueDate(user);
    const due = await screen.findByRole('button', { name: 'Due, Today (Thu 17th)' });
    const repeat = screen.getByRole('button', { name: /^Repeat, Monthly on the / });
    expect(due).toBeOnTheScreen();
    expect(repeat).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('button', { name: 'Due, No due date' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: "Repeat, Doesn't repeat" })).toBeOnTheScreen();
  });
});

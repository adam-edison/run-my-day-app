import { act, screen, userEvent, within } from '@testing-library/react-native';
import { router } from 'expo-router';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { CurrentTasksRoutineApiFake } from '../../_fakes/routine/current-tasks-routine-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { chooseInEditorMenu } from '../../_fixtures/form/editor-menu';
import { toRoutine } from '../../_fixtures/routine/routine-editor';
import { toGymTask } from '../../_fixtures/task/gym-task';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { completeOpenTask } from '../../_fixtures/task/step-done';
import { closeStep, openStep } from '../../_fixtures/task/step-list';
import { openTasks } from '../../_fixtures/task/task-routes';
import {
  changeOpenTaskStatus,
  goBackToTasks,
  openListedTask,
} from '../../_fixtures/task/task-status';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('task details that change in the editor', () => {
  it('sets a priority, a past due date, and a daily repeat of 3 times, and shows the date as overdue in the editor and the list', async () => {
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    const taskApi = new TaskApiFake([
      toOneStepTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', 'Water plants', 'ready'),
    ]);
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByRole('link', { name: 'Water plants' });
    await openListedTask(user, 'Water plants');
    await user.press(screen.getByRole('button', { name: 'Priority, No priority' }));
    await user.press(screen.getByRole('menuitem', { name: 'P2 - High' }));
    await user.press(screen.getByRole('button', { name: 'Due, No due date' }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    await user.type(dialog.getByLabelText('Date'), '2026-12-15');
    await user.type(dialog.getByLabelText('Time'), '08:00');
    await user.press(dialog.getByRole('button', { name: "Repeat, Doesn't repeat" }));
    await user.press(screen.getByRole('menuitem', { name: 'Daily' }));
    await user.press(dialog.getByRole('button', { name: 'Repeat ends, Endless' }));
    await user.press(screen.getByRole('menuitem', { name: 'End by a repeat count' }));
    await user.type(screen.getByPlaceholderText('Type a number'), '3');
    await user.press(screen.getByRole('button', { name: 'Set' }));
    await user.press(dialog.getByRole('button', { name: 'Set date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'Priority, P2 - High' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Due, Tue 08:00, overdue' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Repeat, Daily' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 3 left' })).toBeOnTheScreen();

    await goBackToTasks(user);

    expect(
      await screen.findByRole('link', { name: 'Water plants, Tue 08:00, overdue' })
    ).toBeOnTheScreen();
  });

  it('counts a completion of an overdue daily task, and does not mark its next date overdue once it is Canceled', async () => {
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    const daily = {
      ...toOneStepTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', 'Water plants', 'ready'),
      due: { date: '2026-12-15', time: '08:00', isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'afterCount' as const, count: 3, completedCount: 0 },
      },
    };
    const taskApi = new TaskApiFake([daily], '2026-12-18T15:00:00.000Z');
    await openTasks(createAppClientsFake({ taskApi, clock }), `/tasks/${daily.id}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await completeOpenTask(user);

    expect(
      await screen.findByRole('button', { name: 'Due, Wed 08:00, overdue' })
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Last done, Today (Fri 18th)')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Ends, After 3 times, 2 left' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Canceled' }));
    await user.press(screen.getByRole('button', { name: 'Cancel task' }));

    expect(await screen.findByRole('button', { name: 'Status, Canceled' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Due, Wed 08:00')).toBeOnTheScreen();
  });

  it('marks a past due date overdue only while the task is Ready, and never when it is optional', async () => {
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    const due = { date: '2026-12-15', time: null, isOptional: false };
    const rent = toOneStepTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', 'Pay rent', 'ready');
    const water = toOneStepTask('7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f', 'Drink water', 'ready');
    const taxes = toOneStepTask('8a2d3e4f-5c6b-4d7e-9fa0-1b2c3d4e5f60', 'File taxes', 'done');
    const report = toOneStepTask('6e8a0c2d-4f6b-4d8e-a0b1-c2d3e4f5a6b7', 'Old report', 'archived');
    const taskApi = new TaskApiFake([
      { ...rent, due },
      { ...water, due: { ...due, isOptional: true } },
      { ...taxes, due },
      { ...report, due },
    ]);
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    expect(await screen.findByRole('link', { name: 'Pay rent, Tue, overdue' })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: /^Drink water/ })).not.toHaveAccessibleName(/overdue/);

    await openListedTask(user, 'Pay rent, Tue, overdue');

    expect(screen.getByRole('button', { name: 'Due, Tue, overdue' })).toBeOnTheScreen();

    await changeOpenTaskStatus(user, 'Ready', 'Canceled');

    expect(screen.getByLabelText('Due, Tue')).toBeOnTheScreen();

    await goBackToTasks(user);
    await user.press(screen.getByRole('button', { name: 'More' }));
    await user.press(screen.getByText('Show Done and Canceled tasks'));

    expect(await screen.findByRole('link', { name: 'Pay rent, Tue' })).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'File taxes, Tue' })).toBeOnTheScreen();

    for (const [id, label] of [
      [taxes.id, 'Done'],
      [report.id, 'Archived'],
    ] as const) {
      await act(() => router.push(`/tasks/${id}`));

      expect(await screen.findByRole('button', { name: `Status, ${label}` })).toBeOnTheScreen();
      expect(screen.getByLabelText('Due, Tue')).toBeOnTheScreen();
    }

    await act(() => router.push(`/tasks/${rent.id}`));
    await screen.findByRole('button', { name: 'Status, Canceled' });
    await changeOpenTaskStatus(user, 'Canceled', 'Ready');

    expect(screen.getByRole('button', { name: 'Due, Tue, overdue' })).toBeOnTheScreen();
  });

  it('shows 2 steps of 18 min in the editor and in the routine after both steps join a group with 3 loops', async () => {
    const clock = new ClockClientFake(new Date('2026-12-18T15:00:00.000Z'));
    const gym = {
      ...toGymTask('ready'),
      due: { date: '2026-12-15', time: null, isOptional: false },
    };
    const taskApi = new TaskApiFake([gym]);
    const routineApi = new CurrentTasksRoutineApiFake(
      [toRoutine('morning', 'Morning', [gym])],
      taskApi
    );
    await openTasks(createAppClientsFake({ taskApi, routineApi, clock }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByText('Pack gym bag');
    await chooseInEditorMenu(user, 'Select steps');
    await user.press(screen.getByRole('checkbox', { name: 'Select Pack gym bag' }));
    await user.press(screen.getByRole('checkbox', { name: 'Select Put on shoes' }));
    await user.press(screen.getByRole('button', { name: 'Group selected steps' }));
    await user.press(screen.getByRole('button', { name: 'Done' }));
    await openStep(user, 'Group 1');
    await user.press(await screen.findByRole('button', { name: 'Loops, 1' }));
    await user.press(screen.getByRole('button', { name: '3' }));
    await user.press(screen.getByRole('button', { name: 'OK' }));
    await closeStep(user);

    expect(screen.getByText('2 steps, 18 min')).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(1000));
    await act(() => router.push('/routines/morning'));
    const row = within(await screen.findByRole('link', { name: /^Get ready for the gym/ }));

    expect(row.getByText('2 steps · 18 min')).toBeOnTheScreen();
    expect(row.getByText("Doesn't repeat")).toBeOnTheScreen();
    expect(row.getByLabelText('Tue, overdue')).toBeOnTheScreen();
  });
});

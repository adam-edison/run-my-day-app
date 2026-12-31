import { act, screen, userEvent, within } from '@testing-library/react-native';

import { ClockClient } from '../../../src/clock/api/clock.client';
import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openAddWindow } from '../../_fixtures/task/add-window';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { openViews } from '../../_fixtures/task-view/view-tools';

afterEach(() => {
  jest.useRealTimers();
});

describe('due dates at 1:00 on Friday, December 25, before the day starts at 4:00', () => {
  it('adds a task from the "Due today" view with the due date December 24, and shows it in the view', async () => {
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Pay rent', 'ready')]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        createdAt: '2026-12-01T15:00:00.000Z',
        name: 'Due today',
        manualOrder: [],
        limit: null,
        filter: {
          type: 'group',
          match: 'all',
          conditions: [
            { type: 'condition', property: 'due', operator: 'is', value: { daysFromToday: 0 } },
          ],
        },
        sorts: [],
      },
    ]);
    const clock = new ClockClientFake(new Date('2026-12-25T06:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, taskViewApi, clock }));
    const user = userEvent.setup();
    const views = await openViews(user);
    await user.press(await within(views).findByRole('button', { name: 'Due today' }));

    await user.type(await openAddWindow(user), 'Buy stamps');
    expect(screen.getByRole('button', { name: 'Date, Today (Thu 24th)' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByRole('link', { name: 'Buy stamps, Today' })).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => task.due)).toEqual([
      null,
      { date: '2026-12-24', time: null, isOptional: false },
    ]);
  });

  it('sets December 25 with the Tomorrow button', async () => {
    const taskApi = new TaskApiFake([{ ...toOneStepTask('a', 'Pay rent', 'ready'), due: null }]);
    const clock = new ClockClientFake(new Date('2026-12-25T06:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Due, No due date' }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    await user.press(dialog.getByRole('button', { name: 'Tomorrow (Fri 25th)' }));
    expect(dialog.getByLabelText('Date')).toHaveDisplayValue('2026-12-25');
    await user.press(dialog.getByRole('button', { name: 'Set date' }));

    expect(
      await screen.findByRole('button', { name: 'Due, Tomorrow (Fri 25th)' })
    ).toBeOnTheScreen();
  });

  it('says Today for December 25 in the open task editor once the day starts at 4:00', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-25T08:58:30.000Z') });
    const taskApi = new TaskApiFake([
      {
        ...toOneStepTask('a', 'Pay rent', 'ready'),
        due: { date: '2026-12-25', time: null, isOptional: false },
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi, clock: new ClockClient() }), '/tasks/a');

    expect(
      await screen.findByRole('button', { name: 'Due, Tomorrow (Fri 25th)' })
    ).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(90_000));

    expect(screen.getByRole('button', { name: 'Due, Today (Fri 25th)' })).toBeOnTheScreen();
  });

  it('says Today for December 25 in the open add window once the day starts at 4:00', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-25T08:55:00.000Z') });
    await openTasks(createAppClientsFake({ clock: new ClockClient() }));
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openAddWindow(user);
    await user.press(screen.getByRole('button', { name: 'Date' }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    await user.press(dialog.getByRole('button', { name: 'Tomorrow (Fri 25th)' }));
    await user.press(dialog.getByRole('button', { name: 'Set date' }));

    expect(
      await screen.findByRole('button', { name: 'Date, Tomorrow (Fri 25th)' })
    ).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(300_000));

    expect(screen.getByRole('button', { name: 'Date, Today (Fri 25th)' })).toBeOnTheScreen();
  });

  it('moves the dates on the buttons of the open date dialog on once the day starts at 4:00, and sets the date that the button shows', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-25T08:58:30.000Z') });
    await openTasks(createAppClientsFake({ clock: new ClockClient() }));
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openAddWindow(user);
    await user.press(screen.getByRole('button', { name: 'Date' }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    expect(dialog.getByRole('button', { name: 'Tomorrow (Fri 25th)' })).toBeOnTheScreen();

    await act(() => jest.advanceTimersByTimeAsync(90_000));
    await user.press(dialog.getByRole('button', { name: 'Tomorrow (Sat 26th)' }));

    expect(dialog.getByLabelText('Date')).toHaveDisplayValue('2026-12-26');
  });

  it('fills in December 25 for a daily repeat chosen once the day starts at 4:00 in the open date dialog', async () => {
    jest.useFakeTimers({ now: new Date('2026-12-25T08:58:30.000Z') });
    await openTasks(createAppClientsFake({ clock: new ClockClient() }));
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await openAddWindow(user);
    await user.press(screen.getByRole('button', { name: 'Date' }));
    const dialog = within(screen.getByLabelText('Choose the due date'));

    await act(() => jest.advanceTimersByTimeAsync(90_000));
    await user.press(dialog.getByRole('button', { name: /^Repeat, / }));
    await user.press(screen.getByRole('menuitem', { name: 'Daily' }));

    expect(dialog.getByLabelText('Date')).toHaveDisplayValue('2026-12-25');
  });

  it('says "Today (Thu 24th)" in the Last done row after a completion, names December 25 in the message, and undoes the completion', async () => {
    const taskApi = new TaskApiFake(
      [
        {
          ...toOneStepTask('a', 'Water plants', 'ready'),
          due: { date: '2026-12-24', time: null, isOptional: false },
          repeat: {
            type: 'dueDates',
            ifMissed: 'oweAll',
            rule: { frequency: 'daily', interval: 1, skipWeekends: false },
            ends: { type: 'never' },
          },
        },
      ],
      '2026-12-25T06:00:00.000Z'
    );
    const clock = new ClockClientFake(new Date('2026-12-25T06:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));

    expect(await screen.findByText('Completed. Next due Tomorrow (Fri 25th).')).toBeOnTheScreen();
    expect(await screen.findByLabelText('Last done, Today (Thu 24th)')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Undo the completion' }));

    expect(await screen.findByRole('button', { name: 'Due, Today (Thu 24th)' })).toBeOnTheScreen();
  });

  it('shows "Today (Thu 24th)" in the Due row of a Done task', async () => {
    const taskApi = new TaskApiFake([
      {
        ...toOneStepTask('a', 'Pay rent', 'done'),
        due: { date: '2026-12-24', time: null, isOptional: false },
      },
    ]);
    const clock = new ClockClientFake(new Date('2026-12-25T06:00:00.000Z'));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks/a');

    expect(await screen.findByRole('button', { name: 'Status, Done' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Due, Today (Thu 24th)')).toBeOnTheScreen();
  });

  it('gives a repeat chosen without a date the due date December 24', async () => {
    const clock = new ClockClientFake(new Date('2026-12-25T06:00:00.000Z'));
    await openTasks(createAppClientsFake({ clock }));
    const user = userEvent.setup();
    await openAddWindow(user);

    await user.press(screen.getByRole('button', { name: 'Repeat' }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    await user.press(dialog.getByRole('button', { name: /^Repeat, / }));
    await user.press(screen.getByRole('menuitem', { name: 'Daily' }));
    await user.press(dialog.getByRole('button', { name: 'Set date' }));

    expect(await screen.findByRole('button', { name: 'Date, Today (Thu 24th)' })).toBeOnTheScreen();
  });
});

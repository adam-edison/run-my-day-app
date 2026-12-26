import { act, screen, userEvent } from '@testing-library/react-native';

import { ClockClientFake } from '../../_fakes/clock/clock-client.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { completeRepeatingTask } from '../../_fixtures/task/due-dialog';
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

describe('a canceled repeating task', () => {
  it('keeps its due date and repeat as text, comes back with Undo, and leaves the task list', async () => {
    const task = {
      ...toOneStepTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', 'Water the plants', 'ready'),
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
    };
    const taskApi = new TaskApiFake([task], now);
    const clock = new ClockClientFake(new Date(now));
    await openTasks(createAppClientsFake({ taskApi, clock }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('link', { name: /^Water the plants/ }));

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Canceled' }));
    await user.press(screen.getByRole('button', { name: 'Cancel task' }));
    await screen.findByText('Canceled, read-only');
    expect(screen.getByLabelText('Due, Today (Fri 18th)')).toBeOnTheScreen();
    expect(screen.getByLabelText('Repeat, Daily')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Clear the due date' })).toBeNull();

    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await screen.findByRole('button', { name: 'Status, Ready' });
    expect(screen.getByRole('button', { name: 'Repeat, Daily' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Canceled' }));
    await user.press(screen.getByRole('button', { name: 'Cancel task' }));
    await screen.findByText('Canceled, read-only');
    await goBackToTasks(user);

    expect(screen.queryByRole('link', { name: /^Water the plants/ })).toBeNull();
    expect(taskApi.tasks.map(saved => saved.status)).toEqual(['canceled']);
  });

  it('moves to tomorrow when it is Ready again and completed, and loses its repeat with its due date', async () => {
    const task = {
      ...toOneStepTask('5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11', 'Water the plants', 'canceled'),
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        ifMissed: 'oweAll' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ends: { type: 'never' as const },
      },
    };
    const taskApi = new TaskApiFake([task], now);
    const clock = new ClockClientFake(new Date(now));
    await openTasks(createAppClientsFake({ taskApi, clock }), `/tasks/${task.id}`);
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Canceled' }));
    await user.press(screen.getByRole('menuitem', { name: 'Ready' }));
    await completeRepeatingTask(user, 'Due, Tomorrow (Sat 19th)');
    expect(await screen.findByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Clear the due date' }));
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: 'Due, No due date' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: "Repeat, Doesn't repeat" })).toBeOnTheScreen();
    expect(taskApi.tasks[0]).toMatchObject({ status: 'ready', due: null, repeat: null });
  });
});

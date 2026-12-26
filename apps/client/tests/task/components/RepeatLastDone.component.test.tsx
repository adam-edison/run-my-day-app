import { act, userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import {
  chooseInDueDialog,
  completeRepeatingTask,
  openDueDialog,
  setDueDate,
} from '../../_fixtures/task/due-dialog';
import { openTasks } from '../../_fixtures/task/task-routes';
import { goBackToTasks } from '../../_fixtures/task/task-status';

beforeEach(() => {
  jest.useFakeTimers();
});

afterEach(() => {
  jest.useRealTimers();
});

const repeat = {
  type: 'dueDates' as const,
  ifMissed: 'oweAll' as const,
  rule: { frequency: 'weekly' as const, interval: 1, days: ['monday' as const] },
  ends: { type: 'never' as const },
};

const steps = [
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
];

const recycling = {
  id: 'a',
  createdAt: '2026-12-01T10:00:00.000Z',
  lastCompletedAt: '2026-12-07T15:00:00.000Z',
  completionCount: 0,
  status: 'ready' as const,
  priority: 'none' as const,
  notes: '',
  due: { date: '2026-12-14', time: null, isOptional: false },
  repeat,
  title: 'Take out recycling',
  groups: [],
  steps,
};

describe('the last done date of a repeating task in the task editor', () => {
  it('shows Mon, Dec 7 in the Last done row of a repeating task completed on that day', async () => {
    const taskApi = new TaskApiFake([recycling]);

    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    expect(await screen.findByLabelText('Last done, Dec 7')).toBeOnTheScreen();
  });

  it.each([
    { description: 'a repeating task never done', lastCompletedAt: null, repeat },
    {
      description: 'a completed task without a repeat',
      lastCompletedAt: '2026-12-07T15:00:00.000Z',
      repeat: null,
    },
  ])('shows no Last done row for $description', async ({ lastCompletedAt, repeat }) => {
    const taskApi = new TaskApiFake([{ ...recycling, lastCompletedAt, repeat }]);

    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    expect(await screen.findByRole('button', { name: /^Repeat, / })).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^Last done/)).toBeNull();
  });

  it('shows the date of a completion made in the task editor', async () => {
    const taskApi = new TaskApiFake([recycling], '2026-12-13T15:00:00.000Z');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));
    await screen.findByRole('button', { name: 'Due, Mon' });

    expect(screen.getByLabelText('Last done, Sun')).toBeOnTheScreen();
  });

  it('shows the earlier date again after the completion is undone in the task editor', async () => {
    const taskApi = new TaskApiFake([recycling], '2026-12-13T15:00:00.000Z');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));
    await screen.findByRole('button', { name: 'Due, Mon' });
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await screen.findByRole('button', { name: 'Due, Mon, overdue' });

    expect(taskApi.tasks[0]?.lastCompletedAt).toBe('2026-12-07T15:00:00.000Z');
    expect(screen.getByLabelText('Last done, Dec 7')).toBeOnTheScreen();
  });

  it('leaves the row out after the first completion is undone, never shows it in the task list, and leaves it out once the repeat is removed', async () => {
    const taskApi = new TaskApiFake(
      [{ ...recycling, lastCompletedAt: null }],
      '2026-12-13T15:00:00.000Z'
    );
    await openTasks(createAppClientsFake({ taskApi }), '/tasks');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await user.press(await screen.findByRole('link', { name: /^Take out recycling/ }));

    await completeRepeatingTask(user, 'Due, Mon');
    expect(screen.getByLabelText('Last done, Sun')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await screen.findByRole('button', { name: 'Due, Mon, overdue' });
    expect(screen.queryByLabelText(/^Last done/)).toBeNull();

    await completeRepeatingTask(user, 'Due, Mon');
    await goBackToTasks(user);
    const row = await screen.findByRole('link', { name: 'Take out recycling, Mon' });
    expect(within(row).queryByText(/last done/i)).toBeNull();

    await user.press(row);
    await openDueDialog(user);
    await chooseInDueDialog(user, 'Repeat, Weekly on Monday', "Doesn't repeat");
    await setDueDate(user);
    await act(() => jest.advanceTimersByTimeAsync(1000));

    expect(screen.getByRole('button', { name: "Repeat, Doesn't repeat" })).toBeOnTheScreen();
    expect(screen.queryByLabelText(/^Last done/)).toBeNull();
  });
});

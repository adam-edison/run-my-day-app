import { userEvent, within } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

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

describe('the last done date of a repeating task in the task list', () => {
  it('shows "last done Dec 7" with the short repeat of a task done before, and leaves it out of a repeating task never done and a task without a repeat', async () => {
    const tasks = [
      {
        id: 'a',
        createdAt: '2026-12-01T10:00:00.000Z',
        lastCompletedAt: '2026-12-07T15:00:00.000Z',
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        due: { date: '2026-12-21', time: null, isOptional: false },
        repeat,
        title: 'Take out recycling',
        groups: [],
        steps,
      },
      {
        id: 'b',
        createdAt: '2026-12-01T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        due: { date: '2026-12-21', time: null, isOptional: false },
        repeat,
        title: 'Clean the gutters',
        groups: [],
        steps,
      },
      {
        id: 'c',
        createdAt: '2026-12-01T10:00:00.000Z',
        lastCompletedAt: '2026-12-07T15:00:00.000Z',
        completionCount: 0,
        status: 'ready' as const,
        priority: 'none' as const,
        notes: '',
        due: { date: '2026-12-21', time: null, isOptional: false },
        repeat: null,
        title: 'Buy stamps',
        groups: [],
        steps,
      },
    ];
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake(tasks) }));

    const recycling = await screen.findByRole('link', { name: 'Take out recycling' });
    const gutters = screen.getByRole('link', { name: 'Clean the gutters' });
    const stamps = screen.getByRole('link', { name: 'Buy stamps' });

    expect(within(recycling).getByLabelText('Repeats Mon')).toBeOnTheScreen();
    expect(within(recycling).getByText('last done Dec 7')).toBeOnTheScreen();
    expect(within(gutters).queryByText(/^last done/)).not.toBeOnTheScreen();
    expect(within(stamps).queryByText(/^last done/)).not.toBeOnTheScreen();
  });

  it('shows the date of a completion made in the task editor', async () => {
    const taskApi = new TaskApiFake([recycling], '2026-12-13T15:00:00.000Z');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));
    await screen.findByDisplayValue('2026-12-21');
    await user.press(screen.getByRole('button', { name: 'Back' }));
    const row = await screen.findByRole('link', { name: 'Take out recycling' });

    expect(within(row).getByText(/^last done/)).toHaveTextContent('last done Dec 13');
  });

  it('shows the earlier date again after the completion is undone in the task editor', async () => {
    const taskApi = new TaskApiFake([recycling], '2026-12-13T15:00:00.000Z');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));
    await user.press(screen.getByRole('menuitem', { name: 'Done' }));
    await user.press(screen.getByRole('button', { name: 'Complete all steps' }));
    await screen.findByDisplayValue('2026-12-21');
    await user.press(screen.getByRole('button', { name: 'Undo' }));
    await screen.findByDisplayValue('2026-12-14');
    await user.press(screen.getByRole('button', { name: 'Back' }));
    const row = await screen.findByRole('link', { name: 'Take out recycling' });

    expect(taskApi.tasks[0]?.lastCompletedAt).toBe('2026-12-07T15:00:00.000Z');
    expect(within(row).getByText(/^last done/)).toHaveTextContent('last done Dec 7');
  });
});

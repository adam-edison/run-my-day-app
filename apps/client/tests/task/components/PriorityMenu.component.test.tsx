import { userEvent } from '@testing-library/react-native';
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

describe('task priority choice', () => {
  it('shows No priority, opens a menu of each priority in order, and saves Urgent', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      priority: 'none' as const,
      due: null,
      repeat: null,
      title: 'Call the bank',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call the bank',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByLabelText('Title');

    await user.press(screen.getByRole('button', { name: 'Priority, No priority' }));

    expect(screen.getAllByRole('menuitem').map(item => item.props.accessibilityLabel)).toEqual([
      'No priority',
      'Low',
      'Medium',
      'High',
      'Urgent',
    ]);

    await user.press(screen.getByRole('menuitem', { name: 'Urgent' }));

    expect(screen.queryByRole('menuitem', { name: 'Urgent' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Priority, Urgent' })).toBeOnTheScreen();
    expect(await screen.findByText('All changes saved')).toBeOnTheScreen();
    expect(taskApi.savedRequests.map(request => request.priority)).toEqual(['urgent']);
    expect(taskApi.tasks.map(saved => saved.priority)).toEqual(['urgent']);
  });

  it.each([
    ['low' as const, 'Low'],
    ['medium' as const, 'Medium'],
    ['high' as const, 'High'],
    ['urgent' as const, 'Urgent'],
  ])('shows the saved %s priority on the Priority button', async (priority, label) => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      priority,
      due: null,
      repeat: null,
      title: 'Call the bank',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call the bank',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    await openTasks(createAppClientsFake({ taskApi: new TaskApiFake([task]) }), '/tasks/a');

    expect(await screen.findByRole('button', { name: `Priority, ${label}` })).toBeOnTheScreen();
  });

  it('undoes a priority change back to No priority', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      status: 'ready' as const,
      priority: 'none' as const,
      due: null,
      repeat: null,
      title: 'Call the bank',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Call the bank',
          estimateSeconds: 300,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
    await screen.findByLabelText('Title');

    await user.press(screen.getByRole('button', { name: 'Priority, No priority' }));
    await user.press(screen.getByRole('menuitem', { name: 'High' }));
    await screen.findByText('All changes saved');
    await user.press(screen.getByRole('button', { name: 'Undo' }));

    expect(await screen.findByRole('button', { name: 'Priority, No priority' })).toBeOnTheScreen();
    expect(taskApi.tasks.map(saved => saved.priority)).toEqual(['none']);
  });
});

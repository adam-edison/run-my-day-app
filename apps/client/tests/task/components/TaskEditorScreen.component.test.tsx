import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { FailingTaskLoadApiFake } from '../../_fakes/task/failing-task-load-api.fake';
import { FailingTaskSaveApiFake } from '../../_fakes/task/failing-task-save-api.fake';
import { RefusingTaskLoadApiFake } from '../../_fakes/task/refusing-task-load-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { UnendingTaskLoadApiFake } from '../../_fakes/task/unending-task-load-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task editor screen', () => {
  it('opens a task from the list, saves the edited title, and reloads the list', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('link', { name: 'Pay rent' }));

    const title = await screen.findByDisplayValue('Pay rent');
    await user.clear(title);
    await user.type(title, '  Pay December rent  ');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('link', { name: 'Pay December rent' })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Pay rent' })).toBeNull();
    expect(taskApi.savedRequests).toEqual([
      {
        id: 'a',
        title: 'Pay December rent',
        status: 'ready',
        priority: 'none',
        steps: [
          {
            id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
            title: 'Transfer money',
            estimateSeconds: 300,
            loopCount: 1,
          },
        ],
        groups: [],
      },
    ]);
    expect(taskApi.listSignals).toHaveLength(2);
  });

  it('shows a title error and keeps a blank draft without saving it', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    const user = userEvent.setup();
    const title = await screen.findByDisplayValue('Pay rent');
    await user.clear(title);
    await user.type(title, '   ');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a title.');
    expect(screen.getByLabelText('Title')).toHaveDisplayValue('   ');
    expect(taskApi.savedRequests).toEqual([]);
  });

  it('shows a not-found message when the requested task is missing', async () => {
    const taskApi = new RefusingTaskLoadApiFake('notFound');
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients, '/tasks/5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11');

    expect(await screen.findByRole('alert')).toHaveTextContent('This task could not be found.');
    expect(screen.queryByLabelText('Title')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Back to tasks' })).toBeOnTheScreen();
  });

  it('loads the task when the user retries after a loading error', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const taskApi = new FailingTaskLoadApiFake(task, new Error('Request failed'));
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    expect(await screen.findByRole('alert')).toHaveTextContent('Your task could not be loaded.');

    await userEvent.setup().press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByDisplayValue('Pay rent')).toBeOnTheScreen();
  });

  it('keeps the typed title after the server refuses a save', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const taskApi = new FailingTaskSaveApiFake(task, 'invalidTitle');
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    const title = await screen.findByDisplayValue('Pay rent');

    await user.type(title, ' Friday');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server rejected this title. Edit it and try again.'
    );
    expect(title).toHaveDisplayValue('Pay rent Friday');
  });

  it('keeps the typed title after an unconfirmed save', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      priority: 'none' as const,
      status: 'ready' as const,
      title: 'Pay rent',
      steps: [
        {
          id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
          title: 'Transfer money',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
          groupId: null,
        },
      ],
      groups: [],
    };
    const taskApi = new FailingTaskSaveApiFake(task, new Error('Offline'));
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    const title = await screen.findByDisplayValue('Pay rent');

    await user.type(title, ' Friday');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server did not confirm your changes. Save again to make sure they are kept.'
    );
    expect(title).toHaveDisplayValue('Pay rent Friday');
  });

  it('cancels loading the task when the user leaves the editor', async () => {
    const taskApi = new UnendingTaskLoadApiFake();
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    expect(await screen.findByText('Loading your task…')).toBeOnTheScreen();
    expect(taskApi.loadSignals.map(signal => signal.aborted)).toEqual([false]);

    await screen.unmount();

    expect(taskApi.loadSignals.map(signal => signal.aborted)).toEqual([true]);
  });
});

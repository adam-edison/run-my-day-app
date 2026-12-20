import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('adding a task on the Tasks page with a view chosen', () => {
  it('lists the Inbox view with its count, shows only Inbox tasks in it, and adds an Inbox task there', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      toOneStepTask('a', 'Call the dentist', 'inbox'),
      toOneStepTask('b', 'Prep slides', 'ready'),
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi: new TaskViewApiFake([]) }));
    const views = await screen.findByLabelText('Views');
    const inbox = await within(views).findByRole('button', { name: 'Inbox' });
    expect(within(inbox).getByText('1')).toBeOnTheScreen();
    await user.press(inbox);

    const list = screen.getByLabelText('Tasks');
    expect(screen.getByRole('heading', { name: 'Inbox' })).toBeOnTheScreen();
    expect(within(list).getAllByRole('link')).toHaveLength(1);
    expect(within(list).getByRole('link', { name: 'Call the dentist' })).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Task title'), 'Book flight');
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await within(list).findByRole('link', { name: 'Book flight' })).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => [task.title, task.status])).toEqual([
      ['Call the dentist', 'inbox'],
      ['Prep slides', 'ready'],
      ['Book flight', 'inbox'],
    ]);
  });

  it('starts the new task as Ready and due today in a view of Ready tasks with a due date, and keeps a status chosen before adding', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        createdAt: '2026-12-01T15:00:00.000Z',
        name: 'Due soon',
        filter: {
          type: 'group',
          match: 'all',
          conditions: [
            {
              type: 'condition',
              property: 'status',
              operator: 'isAnyOf',
              value: ['ready', 'started'],
            },
            { type: 'condition', property: 'due', operator: 'isNotEmpty' },
          ],
        },
        sorts: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const views = await screen.findByLabelText('Views');
    await user.press(await within(views).findByRole('button', { name: 'Due soon' }));

    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Task title'), 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Add task' }));
    const list = screen.getByLabelText('Tasks');
    expect(await within(list).findByRole('link', { name: /^Pay rent/ })).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Task title'), 'Call bank');
    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Inbox' }));
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => [task.title, task.status, task.due])).toEqual([
      ['Pay rent', 'ready', { date: '2026-12-18', time: null, isOptional: false }],
      ['Call bank', 'inbox', { date: '2026-12-18', time: null, isOptional: false }],
    ]);
  });
});

import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { goBackFromAddWindow, openAddWindow } from '../../_fixtures/task/add-window';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { openViews } from '../../_fixtures/task-view/view-tools';

describe('the choices of the add window', () => {
  it('adds a task with a status, a priority, a date, a repeat, and "Skip it", then starts empty for the next task', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await user.type(await openAddWindow(user), 'Confirm catering');

    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Started' }));
    await user.press(screen.getByRole('button', { name: 'Priority' }));
    await user.press(await screen.findByRole('menuitem', { name: 'P2 - High' }));
    await user.press(screen.getByRole('button', { name: 'Repeat' }));
    const dialog = within(screen.getByLabelText('Choose the due date'));
    await user.press(dialog.getByRole('button', { name: /^Repeat, / }));
    await user.press(screen.getByRole('menuitem', { name: 'Daily' }));
    await user.press(dialog.getByRole('button', { name: 'If you miss one, Keep them all' }));
    await user.press(screen.getByRole('menuitem', { name: /^Skip it/ }));
    await user.press(dialog.getByRole('button', { name: 'Set date' }));
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByRole('link', { name: /^Confirm catering, / })).toBeOnTheScreen();
    expect(taskApi.tasks).toMatchObject([
      {
        title: 'Confirm catering',
        status: 'started',
        priority: 'high',
        due: { date: '2026-12-17', isOptional: true },
        repeat: { rule: { frequency: 'daily', interval: 1 } },
      },
    ]);

    expect(await openAddWindow(user)).toHaveDisplayValue('');
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Date' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Repeat' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Priority' })).toBeOnTheScreen();
  });

  it('starts with Ready and no date on All tasks and on History after a view of Started tasks with a due date', async () => {
    const taskViewApi = new TaskViewApiFake([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        createdAt: '2026-12-01T15:00:00.000Z',
        name: 'Due soon',
        manualOrder: [],
        limit: null,
        filter: {
          type: 'group',
          match: 'all',
          conditions: [
            { type: 'condition', property: 'status', operator: 'isAnyOf', value: ['started'] },
            { type: 'condition', property: 'due', operator: 'isNotEmpty' },
          ],
        },
        sorts: [],
      },
    ]);
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Prep slides', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const user = userEvent.setup();
    await user.press(within(await openViews(user)).getByRole('button', { name: 'Due soon' }));
    await openAddWindow(user);
    expect(screen.getByRole('button', { name: 'Status, Started' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Date, Today (Thu 17th)' })).toBeOnTheScreen();
    await goBackFromAddWindow();

    await user.press(within(await openViews(user)).getByRole('button', { name: 'All tasks' }));
    await openAddWindow(user);
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Date' })).toBeOnTheScreen();
    await goBackFromAddWindow();

    await user.press(within(await openViews(user)).getByRole('button', { name: 'Due soon' }));
    await user.press(screen.getByRole('tab', { name: 'Progress' }));
    await screen.findByText('Nothing has happened yet.');
    await openAddWindow(user);
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Date' })).toBeOnTheScreen();
  });

  it('gives two tasks added in a row the status of the open view', async () => {
    const taskViewApi = new TaskViewApiFake([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        createdAt: '2026-12-01T15:00:00.000Z',
        name: 'In work',
        manualOrder: [],
        filter: {
          type: 'group',
          match: 'all',
          conditions: [
            { type: 'condition', property: 'status', operator: 'isAnyOf', value: ['started'] },
          ],
        },
        sorts: [],
        limit: null,
      },
    ]);
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Prep slides', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const user = userEvent.setup();
    await user.press(within(await openViews(user)).getByRole('button', { name: 'In work' }));
    const title = await openAddWindow(user);

    await user.type(title, 'Shower', { submitEditing: true });
    await screen.findByText('Added "Shower".');
    expect(screen.getByRole('button', { name: 'Status, Started' })).toBeOnTheScreen();
    await user.type(title, 'Vitamins', { submitEditing: true });
    await screen.findByText('Added "Vitamins".');

    expect(taskApi.tasks.map(task => [task.title, task.status])).toEqual([
      ['Prep slides', 'ready'],
      ['Shower', 'started'],
      ['Vitamins', 'started'],
    ]);
  });

  it('keeps the title and the status after the window closes without adding', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await user.type(await openAddWindow(user), 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Started' }));

    await goBackFromAddWindow();

    expect(screen.queryByLabelText('Task title')).toBeNull();
    expect(await openAddWindow(user)).toHaveDisplayValue('Pay rent');
    expect(screen.getByRole('button', { name: 'Status, Started' })).toBeOnTheScreen();
    expect(taskApi.tasks).toEqual([]);
  });
});

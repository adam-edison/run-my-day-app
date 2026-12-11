import { userEvent } from '@testing-library/react-native';
import { screen } from 'expo-router/testing-library';

import { FailingTaskDeleteApiFake } from '../../_fakes/task/failing-task-delete-api.fake';
import { FailingTaskLoadApiFake } from '../../_fakes/task/failing-task-load-api.fake';
import { FailingTaskRenameApiFake } from '../../_fakes/task/failing-task-rename-api.fake';
import { RefusingTaskLoadApiFake } from '../../_fakes/task/refusing-task-load-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { UnendingTaskLoadApiFake } from '../../_fakes/task/unending-task-load-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task editor screen', () => {
  it('opens a task from the list, saves the edited title, and reloads the list', async () => {
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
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
    expect(taskApi.renamedTasks).toEqual([{ id: 'a', title: 'Pay December rent' }]);
    expect(taskApi.listSignals).toHaveLength(2);
  });

  it('shows a title error and keeps a blank draft without saving it', async () => {
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    const user = userEvent.setup();
    const title = await screen.findByDisplayValue('Pay rent');
    await user.clear(title);
    await user.type(title, '   ');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a title.');
    expect(screen.getByLabelText('Title (required)')).toHaveDisplayValue('   ');
    expect(taskApi.renamedTasks).toEqual([]);
  });

  it('shows a not-found message when the requested task is missing', async () => {
    const taskApi = new RefusingTaskLoadApiFake('notFound');
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients, '/tasks/5d8c6b0e-8d3a-4a43-8d2e-0a1f4f7a9c11');

    expect(await screen.findByRole('alert')).toHaveTextContent('This task could not be found.');
    expect(screen.queryByLabelText('Title (required)')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Back to tasks' })).toBeOnTheScreen();
  });

  it('loads the task when the user retries after a loading error', async () => {
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const taskApi = new FailingTaskLoadApiFake(task, new Error('Request failed'));
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');

    expect(await screen.findByRole('alert')).toHaveTextContent('Your task could not be loaded.');

    await userEvent.setup().press(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByDisplayValue('Pay rent')).toBeOnTheScreen();
  });

  it('keeps the typed title after the server refuses a save', async () => {
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const taskApi = new FailingTaskRenameApiFake(task, 'invalidTitle');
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
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const taskApi = new FailingTaskRenameApiFake(task, new Error('Offline'));
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();
    const title = await screen.findByDisplayValue('Pay rent');

    await user.type(title, ' Friday');
    await user.press(screen.getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server did not confirm the new title. Save again to make sure it is kept.'
    );
    expect(title).toHaveDisplayValue('Pay rent Friday');
  });

  it('keeps the task on Cancel and deletes it only when confirmed', async () => {
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('link', { name: 'Pay rent' }));
    await user.press(await screen.findByRole('button', { name: 'Delete task' }));

    expect(screen.getByText('Delete this task?')).toBeOnTheScreen();
    expect(taskApi.deletedTasks).toEqual([]);

    await user.press(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByText('Delete this task?')).toBeNull();
    expect(taskApi.tasks).toEqual([task]);

    await user.press(screen.getByRole('button', { name: 'Delete task' }));
    await user.press(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Pay rent' })).toBeNull();
    expect(taskApi.deletedTasks).toEqual([{ id: 'a' }]);
  });

  it('returns to the task list without saving the typed title', async () => {
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const taskApi = new TaskApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('link', { name: 'Pay rent' }));

    const title = await screen.findByDisplayValue('Pay rent');
    await user.type(title, ' Friday');
    await user.press(screen.getByRole('button', { name: 'Back to tasks' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(taskApi.renamedTasks).toEqual([]);
  });

  it('keeps the task on screen and explains how to check it after an unconfirmed delete', async () => {
    const task = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    const taskApi = new FailingTaskDeleteApiFake(task, new Error('Offline'));
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/a');
    const user = userEvent.setup();

    await screen.findByDisplayValue('Pay rent');
    await user.press(screen.getByRole('button', { name: 'Delete task' }));
    await user.press(screen.getByRole('button', { name: 'Delete' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The server did not confirm the deletion. See whether your task list still has it.'
    );
    expect(screen.getByDisplayValue('Pay rent')).toBeOnTheScreen();
    expect(taskApi.deletedTasks).toEqual([{ id: 'a' }]);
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

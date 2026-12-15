import { screen, userEvent, waitFor } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('quick add', () => {
  it('keeps Add task and Add with all details disabled until the title has text', async () => {
    await openTasks(createAppClientsFake());
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();

    expect(screen.getByRole('button', { name: 'Add task' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Add with all details' })).toBeDisabled();

    await user.type(screen.getByLabelText('Task title'), 'Pay rent');

    expect(screen.getByRole('button', { name: 'Add task' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Add with all details' })).toBeEnabled();
  });

  it('adds a task with the status chosen on the Status chip', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Task title'), 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Backlog' }));
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByText('Pay rent')).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => [task.title, task.status])).toEqual([['Pay rent', 'backlog']]);
    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('');
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
  });

  it('opens the editor on the new task after Add with all details', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Task title'), 'Confirm catering');
    await user.press(screen.getByRole('button', { name: 'Add with all details' }));

    expect(await screen.findByLabelText('Edit task')).toBeOnTheScreen();
    expect(await screen.findByLabelText('Title')).toHaveDisplayValue('Confirm catering');
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Confirm catering']);
  });

  it('clears the title and the chosen status when the user presses Clear', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Task title'), 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Started' }));
    await user.press(screen.getByRole('button', { name: 'Clear' }));

    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('');
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(taskApi.createSignals).toEqual([]);
  });

  it('removes the title message when the user presses Clear', async () => {
    await openTasks(createAppClientsFake());
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Task title'), ' ', { submitEditing: true });
    expect(await screen.findByText('Enter a title.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Clear' }));

    expect(screen.queryByText('Enter a title.')).toBeNull();
  });

  it('closes Capture and opens the editor on the new task after Add with all details', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Quick capture a task' }));
    await user.type(screen.getByLabelText('Task title'), 'Call the dentist');
    await user.press(screen.getByRole('button', { name: 'Add with all details' }));

    expect(await screen.findByLabelText('Edit task')).toBeOnTheScreen();
    expect(await screen.findByLabelText('Title')).toHaveDisplayValue('Call the dentist');
    await waitFor(() => expect(screen.queryByLabelText('Capture a task')).toBeNull());
  });

  it('adds a task from Capture with the Inbox status', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Quick capture a task' }));
    expect(screen.getByRole('button', { name: 'Status, Inbox' })).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Task title'), 'Call the dentist', {
      submitEditing: true,
    });

    await waitFor(() => expect(screen.queryByLabelText('Capture a task')).toBeNull());
    expect(taskApi.tasks.map(task => [task.title, task.status])).toEqual([
      ['Call the dentist', 'inbox'],
    ]);
  });
});

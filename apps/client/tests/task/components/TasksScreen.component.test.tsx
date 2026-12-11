import { render, screen, userEvent } from '@testing-library/react-native';

import { TasksScreen } from '../../../src/task/components/TasksScreen.screen';
import { createAppClientsWrapper } from '../../_fixtures/app-clients-provider';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { withWebPlatform } from '../../_fixtures/web-platform';

describe('task screen', () => {
  it('shows that tasks are loading while waiting for the list', async () => {
    const clients = createAppClientsFake();
    const wrapper = createAppClientsWrapper(clients);
    clients.taskApi.listTasks.mockReturnValue(new Promise(() => {}));

    await render(<TasksScreen />, { wrapper });

    expect(screen.getByText('Loading your tasks…')).toBeOnTheScreen();
  });

  it('shows an empty list when the user has no tasks', async () => {
    const clients = createAppClientsFake();
    const wrapper = createAppClientsWrapper(clients);
    clients.taskApi.listTasks.mockResolvedValue([]);

    await render(<TasksScreen />, { wrapper });

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
  });

  it('shows task titles in the order the server returns them', async () => {
    const clients = createAppClientsFake();
    const wrapper = createAppClientsWrapper(clients);
    clients.taskApi.listTasks.mockResolvedValue([
      { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' },
      { id: 'b', createdAt: '2026-12-10T11:00:00.000Z', title: 'Call the dentist' },
    ]);

    await render(<TasksScreen />, { wrapper });

    const items = await screen.findAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Pay rent');
    expect(items[1]).toHaveTextContent('Call the dentist');
  });

  it('shows a message next to the title when it contains only spaces', async () => {
    const clients = createAppClientsFake();
    const wrapper = createAppClientsWrapper(clients);
    clients.taskApi.listTasks.mockResolvedValue([]);

    await render(<TasksScreen />, { wrapper });
    const user = userEvent.setup();
    await screen.findByText('No tasks yet.');

    const title = screen.getByLabelText('Title (required)');
    await user.type(title, '   ');

    const addTaskButton = await screen.findByRole('button', { name: 'Add task' });
    await user.press(addTaskButton);

    expect(await screen.findByText('Enter a title.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Title (required)')).toHaveProp(
      'accessibilityHint',
      'Enter a title.'
    );
    expect(clients.taskApi.createTask).not.toHaveBeenCalled();
  });

  it('associates the validation message with the title on web', async () => {
    await withWebPlatform(async () => {
      const clients = createAppClientsFake();
      clients.taskApi.listTasks.mockResolvedValue([]);

      await render(<TasksScreen />, { wrapper: createAppClientsWrapper(clients) });
      await screen.findByText('No tasks yet.');

      const user = userEvent.setup();
      const addTaskButton = screen.getByRole('button', { name: 'Add task' });
      await user.press(addTaskButton);

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent('Enter a title.');
      expect(alert).toHaveProp('nativeID', expect.any(String));

      const title = screen.getByLabelText('Title (required)');
      expect(title).toHaveProp('aria-invalid', true);
      expect(title).toHaveProp('aria-describedby', alert.props.nativeID);
    });
  });

  it('reloads the task list when the user retries after a loading error', async () => {
    const clients = createAppClientsFake();
    const wrapper = createAppClientsWrapper(clients);
    clients.taskApi.listTasks.mockRejectedValueOnce(new Error('Request failed'));
    clients.taskApi.listTasks.mockResolvedValueOnce([]);

    await render(<TasksScreen />, { wrapper });

    expect(await screen.findByText('Your tasks could not be loaded.')).toBeOnTheScreen();

    await userEvent.setup().press(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
  });

  it('clears the title and shows the saved task after adding it', async () => {
    const clients = createAppClientsFake();
    const wrapper = createAppClientsWrapper(clients);
    const savedTask = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    clients.taskApi.listTasks.mockResolvedValueOnce([]);
    clients.taskApi.createTask.mockResolvedValue({ task: savedTask });

    await render(<TasksScreen />, { wrapper });
    await screen.findByText('No tasks yet.');

    const title = screen.getByLabelText('Title (required)');
    const user = userEvent.setup();
    await user.type(title, '  Pay rent  ');

    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(clients.taskApi.createTask).toHaveBeenCalledWith(
      { title: 'Pay rent' },
      expect.anything()
    );
    expect(await screen.findByText('Pay rent')).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('');
    expect(clients.taskApi.listTasks).toHaveBeenCalledTimes(1);
  });

  it('lets the user edit immediately after a rejected save', async () => {
    const clients = createAppClientsFake();
    const wrapper = createAppClientsWrapper(clients);
    clients.taskApi.listTasks.mockResolvedValue([]);
    clients.taskApi.createTask.mockResolvedValue({ rejection: 'invalidTitle' });

    await render(<TasksScreen />, { wrapper });
    await screen.findByText('No tasks yet.');

    const user = userEvent.setup();
    const title = screen.getByLabelText('Title (required)');
    await user.type(title, 'Pay rent');

    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(
      await screen.findByText('The server rejected this title. Edit it and try again.')
    ).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add task' })).toBeEnabled();

    await user.type(title, ' on Friday');

    expect(title).toHaveDisplayValue('Pay rent on Friday');
    expect(clients.taskApi.listTasks).toHaveBeenCalledTimes(1);
  });

  it('refreshes the list without losing an unconfirmed title', async () => {
    const clients = createAppClientsFake();
    const wrapper = createAppClientsWrapper(clients);
    const savedTask = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    clients.taskApi.listTasks.mockResolvedValueOnce([]).mockResolvedValueOnce([savedTask]);
    clients.taskApi.createTask.mockRejectedValue(new Error('Request failed'));

    await render(<TasksScreen />, { wrapper });
    await screen.findByText('No tasks yet.');

    const title = screen.getByLabelText('Title (required)');
    const user = userEvent.setup();
    await user.type(title, 'Pay rent');

    await user.press(screen.getByRole('button', { name: 'Add task' }));

    const message =
      'The server did not confirm the task. Refresh your tasks to check whether it was added.';
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add task' })).toBeDisabled();

    await user.press(screen.getByRole('button', { name: 'Refresh tasks' }));

    expect(await screen.findByText('Pay rent')).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('Pay rent');
  });
});

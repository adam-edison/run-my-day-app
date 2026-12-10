import { render, screen, userEvent } from '@testing-library/react-native';

import { TasksScreen } from '../../src/task/TasksScreen.screen';
import { createAppClientsWrapper } from '../_fixtures/app-clients-provider';
import { createAppClientsFake } from '../_fixtures/app-clients.fake';

const clients = createAppClientsFake();
const wrapper = createAppClientsWrapper(clients);

beforeEach(() => {
  jest.resetAllMocks();
  clients.healthApi.checkHealth.mockResolvedValue({ status: 'ok', version: '0.0.0' });
});

describe('task screen', () => {
  it('shows that tasks are loading while waiting for the list', async () => {
    clients.taskApi.listTasks.mockReturnValue(new Promise(() => {}));
    await render(<TasksScreen />, { wrapper });
    expect(screen.getByText('Loading your tasks…')).toBeOnTheScreen();
  });

  it('shows an empty list when the user has no tasks', async () => {
    clients.taskApi.listTasks.mockResolvedValue([]);
    await render(<TasksScreen />, { wrapper });
    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
  });

  it('shows task titles in the order the server returns them', async () => {
    clients.taskApi.listTasks.mockResolvedValue([
      { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' },
      { id: 'b', createdAt: '2026-12-10T11:00:00.000Z', title: 'Call the dentist' },
    ]);
    await render(<TasksScreen />, { wrapper });
    await screen.findByText('Pay rent');
    const items = screen.getAllByRole('listitem');
    expect(items.map(item => item.props.children)).toEqual(['Pay rent', 'Call the dentist']);
  });

  it('shows a message next to the title when it contains only spaces', async () => {
    clients.taskApi.listTasks.mockResolvedValue([]);
    await render(<TasksScreen />, { wrapper });
    const user = userEvent.setup();
    await screen.findByText('No tasks yet.');
    await user.type(screen.getByLabelText('Title (required)'), '   ');
    await user.press(await screen.findByRole('button', { name: 'Add task' }));
    expect(await screen.findByText('Enter a title.')).toBeOnTheScreen();
    expect(clients.taskApi.createTask).not.toHaveBeenCalled();
  });

  it('reloads the task list when the user retries after a loading error', async () => {
    clients.taskApi.listTasks.mockRejectedValueOnce(new Error('Request failed'));
    clients.taskApi.listTasks.mockResolvedValueOnce([]);
    await render(<TasksScreen />, { wrapper });
    expect(await screen.findByText('Your tasks could not be loaded.')).toBeOnTheScreen();
    await userEvent.setup().press(await screen.findByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
  });

  it('clears the title and shows the saved task after adding it', async () => {
    const savedTask = { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' };
    clients.taskApi.listTasks.mockResolvedValueOnce([]).mockResolvedValueOnce([savedTask]);
    clients.taskApi.createTask.mockResolvedValue(savedTask);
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
  });

  it('refreshes the list without losing an unconfirmed title', async () => {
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

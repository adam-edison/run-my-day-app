import { render, screen, userEvent } from '@testing-library/react-native';

import { TasksScreen } from '../../../src/task/components/TasksScreen.screen';
import { FailingTaskListApiFake } from '../../_fakes/task/failing-task-list-api.fake';
import { RefusingTaskSaveApiFake } from '../../_fakes/task/refusing-task-save-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { UnconfirmedTaskSaveApiFake } from '../../_fakes/task/unconfirmed-task-save-api.fake';
import { UnendingTaskListApiFake } from '../../_fakes/task/unending-task-list-api.fake';
import { createAppClientsWrapper } from '../../_fixtures/app-clients-provider';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { withWebPlatform } from '../../_fixtures/web-platform';

describe('task screen', () => {
  it('shows that tasks are loading while waiting for the list', async () => {
    const taskApi = new UnendingTaskListApiFake();
    const clients = createAppClientsFake({ taskApi });
    const wrapper = createAppClientsWrapper(clients);

    await render(<TasksScreen />, { wrapper });

    expect(screen.getByText('Loading your tasks…')).toBeOnTheScreen();
  });

  it('shows an empty list when the user has no tasks', async () => {
    const clients = createAppClientsFake();
    const wrapper = createAppClientsWrapper(clients);

    await render(<TasksScreen />, { wrapper });

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
  });

  it('shows task titles in the order the server returns them', async () => {
    const taskApi = new TaskApiFake([
      { id: 'a', createdAt: '2026-12-10T10:00:00.000Z', title: 'Pay rent' },
      { id: 'b', createdAt: '2026-12-10T11:00:00.000Z', title: 'Call the dentist' },
    ]);
    const clients = createAppClientsFake({ taskApi });
    const wrapper = createAppClientsWrapper(clients);

    await render(<TasksScreen />, { wrapper });

    const items = await screen.findAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('Pay rent');
    expect(items[1]).toHaveTextContent('Call the dentist');
  });

  it('shows a message next to the title when it contains only spaces', async () => {
    const taskApi = new TaskApiFake();
    const clients = createAppClientsFake({ taskApi });
    const wrapper = createAppClientsWrapper(clients);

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
    expect(taskApi.createSignals).toEqual([]);
  });

  it('associates the validation message with the title on web', async () => {
    await withWebPlatform(async () => {
      const clients = createAppClientsFake();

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
    const taskApi = new FailingTaskListApiFake(new Error('Request failed'));
    const clients = createAppClientsFake({ taskApi });
    const wrapper = createAppClientsWrapper(clients);

    await render(<TasksScreen />, { wrapper });

    expect(await screen.findByText('Your tasks could not be loaded.')).toBeOnTheScreen();

    await userEvent.setup().press(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
  });

  it('clears the title and shows the saved task after adding it', async () => {
    const taskApi = new TaskApiFake();
    const clients = createAppClientsFake({ taskApi });
    const wrapper = createAppClientsWrapper(clients);

    await render(<TasksScreen />, { wrapper });
    await screen.findByText('No tasks yet.');

    const title = screen.getByLabelText('Title (required)');
    const user = userEvent.setup();
    await user.type(title, '  Pay rent  ');

    await user.press(screen.getByRole('button', { name: 'Add task' }));

    const savedTitle = await screen.findByText('Pay rent');
    const storedTitles = taskApi.tasks.map(task => task.title);
    expect(savedTitle).toBeOnTheScreen();
    expect(storedTitles).toEqual(['Pay rent']);
    expect(taskApi.createSignals).toContainEqual(expect.any(AbortSignal));
    expect(title).toHaveDisplayValue('');
    expect(taskApi.listSignals).toHaveLength(1);
  });

  it('lets the user edit immediately after a rejected save', async () => {
    const taskApi = new RefusingTaskSaveApiFake('invalidTitle');
    const clients = createAppClientsFake({ taskApi });
    const wrapper = createAppClientsWrapper(clients);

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
    expect(taskApi.listSignals).toHaveLength(1);
  });

  it('refreshes the list without losing an unconfirmed title', async () => {
    const taskApi = new UnconfirmedTaskSaveApiFake(new Error('Request failed'));
    const clients = createAppClientsFake({ taskApi });
    const wrapper = createAppClientsWrapper(clients);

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

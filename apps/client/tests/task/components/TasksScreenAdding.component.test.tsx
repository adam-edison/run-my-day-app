import { act, fireEvent, screen, userEvent } from '@testing-library/react-native';

import { RefusingTaskSaveApiFake } from '../../_fakes/task/refusing-task-save-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { UnconfirmedTaskSaveApiFake } from '../../_fakes/task/unconfirmed-task-save-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';
import { withWebDocument } from '../../_fixtures/web-platform';
import { openAddWindow } from '../../_fixtures/task/add-window';

describe('adding a task on the task screen', () => {
  it('shows a message next to the title when it contains only spaces', async () => {
    const taskApi = new TaskApiFake();
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);
    const user = userEvent.setup();
    await screen.findByText('No tasks yet.');

    const title = await openAddWindow(user);
    await user.type(title, '   ', { submitEditing: true });

    expect(await screen.findByText('Enter a title.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Task title')).toHaveProp('accessibilityHint', 'Enter a title.');
    expect(taskApi.createSignals).toEqual([]);
  });

  it('associates the validation message with the title on web', async () => {
    await withWebDocument(async () => {
      const clients = createAppClientsFake();

      await openTasks(clients);
      await screen.findByText('No tasks yet.');

      const user = userEvent.setup();
      await user.type(await openAddWindow(user), ' ');
      await act(() =>
        fireEvent(screen.getByLabelText('Task title'), 'keyPress', {
          nativeEvent: { key: 'Enter' },
          preventDefault: () => undefined,
        })
      );

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent('Enter a title.');
      expect(alert).toHaveProp('nativeID', expect.any(String));

      const title = screen.getByLabelText('Task title');
      expect(title).toHaveProp('aria-invalid', true);
      expect(title).toHaveProp('aria-describedby', alert.props.nativeID);
    });
  });

  it('shows the saved task after adding it, and starts the next one with no title', async () => {
    const taskApi = new TaskApiFake();
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);
    await screen.findByText('No tasks yet.');

    const user = userEvent.setup();
    const title = await openAddWindow(user);
    const listReadsBefore = taskApi.listSignals.length;
    await user.type(title, '  Pay rent  ', { submitEditing: true });

    const savedTitle = await screen.findByText('Pay rent');
    const storedTitles = taskApi.tasks.map(task => task.title);
    expect(savedTitle).toBeOnTheScreen();
    expect(storedTitles).toEqual(['Pay rent']);
    expect(taskApi.createSignals).toContainEqual(expect.any(AbortSignal));
    expect(taskApi.listSignals).toHaveLength(listReadsBefore + 1);
    expect(await openAddWindow(user)).toHaveDisplayValue('');
  });

  it('lets the user edit immediately after a rejected save', async () => {
    const taskApi = new RefusingTaskSaveApiFake('invalidTitle');
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);
    await screen.findByText('No tasks yet.');

    const user = userEvent.setup();
    const title = await openAddWindow(user);
    const listReadsBefore = taskApi.listSignals.length;
    await user.type(title, 'Pay rent', { submitEditing: true });

    expect(
      await screen.findByText('The server rejected this title. Edit it and try again.')
    ).toBeOnTheScreen();
    expect(title).toBeEnabled();

    await user.type(title, ' on Friday');

    expect(title).toHaveDisplayValue('Pay rent on Friday');
    expect(taskApi.listSignals).toHaveLength(listReadsBefore);
  });

  it('refreshes the list and keeps the title when the server does not confirm the task', async () => {
    const taskApi = new UnconfirmedTaskSaveApiFake(new Error('Request failed'));
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);
    await screen.findByText('No tasks yet.');

    const user = userEvent.setup();
    const title = await openAddWindow(user);
    await user.type(title, 'Pay rent', { submitEditing: true });

    const message = 'The task was not added. Try again.';
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('Pay rent');
    expect(title).toBeEnabled();
    expect(await screen.findByText('Pay rent')).toBeOnTheScreen();
  });

  it('keeps one task when the same title is added again after an unconfirmed add', async () => {
    const taskApi = new UnconfirmedTaskSaveApiFake(new Error('Request failed'));
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    const title = await openAddWindow(user);

    await user.type(title, 'Pay rent', { submitEditing: true });
    await screen.findByText('The task was not added. Try again.');
    await screen.findByRole('link', { name: 'Pay rent' });
    await user.type(title, '', { submitEditing: true });
    await screen.findByText('The task was not added. Try again.');

    expect(await screen.findAllByRole('link', { name: 'Pay rent' })).toHaveLength(1);
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Pay rent']);
  });

  it('adds a second task when the title changes after an unconfirmed add', async () => {
    const taskApi = new UnconfirmedTaskSaveApiFake(new Error('Request failed'));
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    const title = await openAddWindow(user);

    await user.type(title, 'Call the bank', { submitEditing: true });
    await screen.findByText('The task was not added. Try again.');
    await screen.findByRole('link', { name: 'Call the bank' });
    await user.type(title, ' today', { submitEditing: true });
    await screen.findByText('The task was not added. Try again.');

    expect(await screen.findByRole('link', { name: 'Call the bank today' })).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Call the bank', 'Call the bank today']);
  });

  it('adds a second task with the same title after the first add was confirmed', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    const title = await openAddWindow(user);

    await user.type(title, 'Drink water', { submitEditing: true });
    await screen.findByRole('link', { name: 'Drink water' });
    await user.type(await openAddWindow(user), 'Drink water', { submitEditing: true });

    expect(await screen.findAllByRole('link', { name: 'Drink water' })).toHaveLength(2);
  });
});

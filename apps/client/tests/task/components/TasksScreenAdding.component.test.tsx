import { act, fireEvent, screen, userEvent } from '@testing-library/react-native';

import { PendingTaskSaveApiFake } from '../../_fakes/task/pending-task-save-api.fake';
import { RefusingTaskSaveApiFake } from '../../_fakes/task/refusing-task-save-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { UnconfirmedTaskSaveApiFake } from '../../_fakes/task/unconfirmed-task-save-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';
import { withWebPlatform } from '../../_fixtures/web-platform';
describe('adding a task on the task screen', () => {
  it('shows a message next to the title when it contains only spaces', async () => {
    const taskApi = new TaskApiFake();
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);
    const user = userEvent.setup();
    await screen.findByText('No tasks yet.');

    const title = screen.getByLabelText('Task title');
    await user.type(title, '   ', { submitEditing: true });

    expect(await screen.findByText('Enter a title.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Task title')).toHaveProp('accessibilityHint', 'Enter a title.');
    expect(taskApi.createSignals).toEqual([]);
  });

  it('associates the validation message with the title on web', async () => {
    await withWebPlatform(async () => {
      const clients = createAppClientsFake();

      await openTasks(clients);
      await screen.findByText('No tasks yet.');

      const user = userEvent.setup();
      await user.type(screen.getByLabelText('Task title'), ' ');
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

  it('clears the title and shows the saved task after adding it', async () => {
    const taskApi = new TaskApiFake();
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);
    await screen.findByText('No tasks yet.');

    const title = screen.getByLabelText('Task title');
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Inbox' }));
    await user.type(title, '  Pay rent  ', { submitEditing: true });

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

    await openTasks(clients);
    await screen.findByText('No tasks yet.');

    const user = userEvent.setup();
    const title = screen.getByLabelText('Task title');
    await user.type(title, 'Pay rent', { submitEditing: true });

    expect(
      await screen.findByText('The server rejected this title. Edit it and try again.')
    ).toBeOnTheScreen();
    expect(title).toBeEnabled();

    await user.type(title, ' on Friday');

    expect(title).toHaveDisplayValue('Pay rent on Friday');
    expect(taskApi.listSignals).toHaveLength(1);
  });

  it('refreshes the list without losing an unconfirmed title', async () => {
    const taskApi = new UnconfirmedTaskSaveApiFake(new Error('Request failed'));
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);
    await screen.findByText('No tasks yet.');

    const title = screen.getByLabelText('Task title');
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Inbox' }));
    await user.type(title, 'Pay rent', { submitEditing: true });

    const message = 'The server did not confirm the task. Refresh to check whether it was added.';
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(title).toBeDisabled();

    await user.press(screen.getByRole('button', { name: 'Refresh tasks' }));

    expect(await screen.findByText('Pay rent')).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('Pay rent');
  });

  it('keeps one task when the same title is added again after an unconfirmed add', async () => {
    const taskApi = new UnconfirmedTaskSaveApiFake(new Error('Request failed'));
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const title = screen.getByLabelText('Task title');
    const user = userEvent.setup();

    await user.press(screen.getByRole('button', { name: 'Inbox' }));
    await user.type(title, 'Pay rent', { submitEditing: true });
    await user.press(await screen.findByRole('button', { name: 'Refresh tasks' }));
    await screen.findByRole('link', { name: 'Pay rent' });
    await user.type(title, '', { submitEditing: true });
    await user.press(await screen.findByRole('button', { name: 'Refresh tasks' }));

    expect(await screen.findAllByRole('link', { name: 'Pay rent' })).toHaveLength(1);
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Pay rent']);
  });

  it('adds a second task when the title changes after an unconfirmed add', async () => {
    const taskApi = new UnconfirmedTaskSaveApiFake(new Error('Request failed'));
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const title = screen.getByLabelText('Task title');
    const user = userEvent.setup();

    await user.press(screen.getByRole('button', { name: 'Inbox' }));
    await user.type(title, 'Call the bank', { submitEditing: true });
    await user.press(await screen.findByRole('button', { name: 'Refresh tasks' }));
    await screen.findByRole('link', { name: 'Call the bank' });
    await user.type(title, ' today', { submitEditing: true });
    await user.press(await screen.findByRole('button', { name: 'Refresh tasks' }));

    expect(await screen.findByRole('link', { name: 'Call the bank today' })).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Call the bank', 'Call the bank today']);
  });

  it('adds a second task with the same title after the first add was confirmed', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const title = screen.getByLabelText('Task title');
    const user = userEvent.setup();

    await user.press(screen.getByRole('button', { name: 'Inbox' }));
    await user.type(title, 'Drink water', { submitEditing: true });
    await screen.findByRole('link', { name: 'Drink water' });
    await user.type(title, 'Drink water', { submitEditing: true });

    expect(await screen.findAllByRole('link', { name: 'Drink water' })).toHaveLength(2);
  });

  it('reloads the list after an add finishes when the user came back during the add', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      lastCompletedAt: null,
      status: 'ready' as const,
      priority: 'none' as const,
      notes: '',
      due: null,
      repeat: null,
      title: 'Pay rent',
      steps: [
        {
          id: 's1',
          title: 'Pay rent',
          estimateSeconds: 300,
          loopCount: 1,
          status: 'ready' as const,
          timeSpentSeconds: null,
        },
      ],
    };
    const taskApi = new PendingTaskSaveApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Task title'), 'Water plants', {
      submitEditing: true,
    });
    await user.press(screen.getByRole('link', { name: 'Pay rent' }));
    await user.press(await screen.findByRole('button', { name: 'Back' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(taskApi.listSignals).toHaveLength(1);

    taskApi.finishSave();
    await user.press(await screen.findByRole('button', { name: 'Inbox' }));

    expect(await screen.findByRole('link', { name: 'Water plants' })).toBeOnTheScreen();
    expect(taskApi.listSignals).toHaveLength(2);
  });

  it('keeps the field open during a save, and keeps the title typed during it', async () => {
    const taskApi = new PendingTaskSaveApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    const title = screen.getByLabelText('Task title');

    await user.press(screen.getByRole('button', { name: 'Inbox' }));
    await user.type(title, 'Pay rent', { submitEditing: true, skipBlur: true });

    expect(await screen.findByText('Adding task…')).toBeOnTheScreen();
    expect(title).toBeEnabled();

    await user.type(title, 'Water', { skipBlur: true });
    await act(() => taskApi.finishSave());

    expect(await screen.findByText('Pay rent')).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('Water');
  });
});

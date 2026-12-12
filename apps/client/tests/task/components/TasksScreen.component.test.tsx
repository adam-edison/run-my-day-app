import { screen, userEvent, within } from '@testing-library/react-native';

import { FailingTaskListApiFake } from '../../_fakes/task/failing-task-list-api.fake';
import { PendingTaskSaveApiFake } from '../../_fakes/task/pending-task-save-api.fake';
import { RefusingTaskSaveApiFake } from '../../_fakes/task/refusing-task-save-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { UnconfirmedTaskSaveApiFake } from '../../_fakes/task/unconfirmed-task-save-api.fake';
import { UnendingTaskListApiFake } from '../../_fakes/task/unending-task-list-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';
import { withWebPlatform } from '../../_fixtures/web-platform';

describe('task screen', () => {
  it('shows that tasks are loading while waiting for the list', async () => {
    const taskApi = new UnendingTaskListApiFake();
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);

    expect(screen.getByText('Loading your tasks…')).toBeOnTheScreen();
  });

  it('shows an empty list when the user has no tasks', async () => {
    const clients = createAppClientsFake();

    await openTasks(clients);

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
  });

  it('shows task links in the order the server returns them', async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        due: null,
        title: 'Pay rent',
        steps: [{ id: 's1', title: 'Pay rent', estimateSeconds: 300 }],
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        due: null,
        title: 'Call the dentist',
        steps: [{ id: 's2', title: 'Call the dentist', estimateSeconds: 300 }],
      },
    ]);
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);

    const list = await screen.findByLabelText('Tasks');
    const items = within(list).getAllByRole('link');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveAccessibleName('Pay rent');
    expect(items[1]).toHaveAccessibleName('Call the dentist');
  });

  it("opens the task editor when the user presses the task's estimate", async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        due: null,
        title: 'Pay rent',
        steps: [{ id: 's1', title: 'Pay rent', estimateSeconds: 300 }],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi }));

    await userEvent.setup().press(await screen.findByText('5 min'));

    expect(await screen.findByRole('button', { name: 'Back to tasks' })).toBeOnTheScreen();
  });

  it("shows each task's estimate as the sum of its steps' estimates", async () => {
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        due: null,
        title: 'Clean kitchen',
        steps: [
          { id: 's1', title: 'Dishes', estimateSeconds: 600 },
          { id: 's2', title: 'Counters', estimateSeconds: 300 },
          { id: 's3', title: 'Floor', estimateSeconds: 600 },
        ],
      },
    ]);
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);

    expect(await screen.findByText('25 min')).toBeOnTheScreen();
  });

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
      await user.type(screen.getByLabelText('Task title'), ' ', { submitEditing: true });

      const alert = await screen.findByRole('alert');
      expect(alert).toHaveTextContent('Enter a title.');
      expect(alert).toHaveProp('nativeID', expect.any(String));

      const title = screen.getByLabelText('Task title');
      expect(title).toHaveProp('aria-invalid', true);
      expect(title).toHaveProp('aria-describedby', alert.props.nativeID);
    });
  });

  it('reloads the task list when the user retries after a loading error', async () => {
    const taskApi = new FailingTaskListApiFake(new Error('Request failed'));
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);

    expect(await screen.findByText('Your tasks could not be loaded.')).toBeOnTheScreen();

    await userEvent.setup().press(await screen.findByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
  });

  it('clears the title and shows the saved task after adding it', async () => {
    const taskApi = new TaskApiFake();
    const clients = createAppClientsFake({ taskApi });

    await openTasks(clients);
    await screen.findByText('No tasks yet.');

    const title = screen.getByLabelText('Task title');
    const user = userEvent.setup();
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
    await user.type(title, 'Pay rent', { submitEditing: true });

    const message = 'The server did not confirm the task. Refresh to check whether it was added.';
    expect(await screen.findByText(message)).toBeOnTheScreen();
    expect(title).toBeDisabled();

    await user.press(screen.getByRole('button', { name: 'Refresh tasks' }));

    expect(await screen.findByText('Pay rent')).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('Pay rent');
  });

  it('reloads the list after an add finishes when the user came back during the add', async () => {
    const task = {
      id: 'a',
      createdAt: '2026-12-10T10:00:00.000Z',
      due: null,
      title: 'Pay rent',
      steps: [{ id: 's1', title: 'Pay rent', estimateSeconds: 300 }],
    };
    const taskApi = new PendingTaskSaveApiFake([task]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Task title'), 'Water plants', {
      submitEditing: true,
    });
    await user.press(screen.getByRole('link', { name: 'Pay rent' }));
    await user.press(await screen.findByRole('button', { name: 'Back to tasks' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(taskApi.listSignals).toHaveLength(1);

    taskApi.finishSave();

    expect(await screen.findByRole('link', { name: 'Water plants' })).toBeOnTheScreen();
    expect(taskApi.listSignals).toHaveLength(2);
  });

  it('cancels loading the list when the user leaves the screen', async () => {
    const taskApi = new UnendingTaskListApiFake();
    await openTasks(createAppClientsFake({ taskApi }));

    expect(screen.getByText('Loading your tasks…')).toBeOnTheScreen();
    expect(taskApi.listSignals.map(signal => signal.aborted)).toEqual([false]);

    await screen.unmount();

    expect(taskApi.listSignals.map(signal => signal.aborted)).toEqual([true]);
  });
});

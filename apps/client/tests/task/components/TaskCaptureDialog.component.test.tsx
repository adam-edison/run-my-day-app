import {
  screen,
  userEvent,
  waitFor,
  waitForElementToBeRemoved,
  within,
} from '@testing-library/react-native';

import { PendingTaskSaveApiFake } from '../../_fakes/task/pending-task-save-api.fake';
import { RefusingTaskSaveApiFake } from '../../_fakes/task/refusing-task-save-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { UnconfirmedTaskSaveApiFake } from '../../_fakes/task/unconfirmed-task-save-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task capture dialog', () => {
  it('adds a task from History with the Capture button and closes the dialog', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Quick capture a task' }));
    await user.type(screen.getByLabelText('Task title'), '  Call the dentist  ', {
      submitEditing: true,
    });

    expect(await screen.findByRole('tab', { name: 'History' })).toBeSelected();
    await waitFor(() => expect(screen.queryByLabelText('Capture a task')).toBeNull());
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Call the dentist']);
  });

  it('adds a task from History with the + button on a phone', async () => {
    await withPhoneScreen(async () => {
      const taskApi = new TaskApiFake();
      await openTasks(createAppClientsFake({ taskApi }), '/history');
      const user = userEvent.setup();

      await user.press(await screen.findByRole('button', { name: 'Quick capture a task' }));
      await user.type(screen.getByLabelText('Task title'), 'Water plants', {
        submitEditing: true,
      });

      expect(await screen.findByRole('tab', { name: 'Progress' })).toBeSelected();
      await waitFor(() => expect(screen.queryByLabelText('Capture a task')).toBeNull());
      expect(taskApi.tasks.map(task => task.title)).toEqual(['Water plants']);
    });
  });

  it('shows the captured task in the Inbox after the user opens Tasks', async () => {
    await openTasks(createAppClientsFake(), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Quick capture a task' }));
    await user.type(screen.getByLabelText('Task title'), 'Pay rent', { submitEditing: true });
    await user.press(screen.getByRole('tab', { name: 'Plan' }));
    await user.press(await screen.findByRole('button', { name: 'Inbox' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
  });

  it('shows a task captured on the Tasks page in the open Inbox at once', async () => {
    await openTasks(createAppClientsFake());
    const user = userEvent.setup();
    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Inbox' }));

    await user.press(screen.getByRole('button', { name: 'Quick capture a task' }));
    const dialog = await screen.findByLabelText('Capture a task');
    await user.type(within(dialog).getByLabelText('Task title'), 'Book car service', {
      submitEditing: true,
    });

    expect(await screen.findByRole('link', { name: 'Book car service' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Capture a task')).toBeNull();
  });

  it('keeps the dialog open with a message when the title contains only spaces', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Quick capture a task' }));
    await user.type(screen.getByLabelText('Task title'), '   ', { submitEditing: true });

    expect(await screen.findByText('Enter a title.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Capture a task')).toBeOnTheScreen();
    expect(taskApi.createSignals).toEqual([]);
  });

  it('keeps the typed title and shows the reason when the server refuses the task', async () => {
    const taskApi = new RefusingTaskSaveApiFake('unauthorized');
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Quick capture a task' }));
    await user.type(screen.getByLabelText('Task title'), 'Pay rent', { submitEditing: true });

    expect(
      await screen.findByText('Your session expired, so this task was not added. Add it again.')
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('Pay rent');
    expect(screen.getByLabelText('Task title')).toBeEnabled();
  });

  it('offers to open Tasks, keeping the title, when the server does not confirm the task', async () => {
    const taskApi = new UnconfirmedTaskSaveApiFake(new Error('Request failed'));
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Quick capture a task' }));
    await user.type(screen.getByLabelText('Task title'), 'Pay rent', { submitEditing: true });

    expect(
      await screen.findByText(
        'The server did not confirm the task. Open Tasks to check whether it was added.'
      )
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('Pay rent');

    await user.press(screen.getByRole('button', { name: 'Open Tasks' }));
    await user.press(await screen.findByRole('button', { name: 'Inbox' }));

    expect(await screen.findByRole('tab', { name: 'Tasks 1' })).toBeSelected();
    await waitFor(() => expect(screen.queryByLabelText('Capture a task')).toBeNull());
  });

  it('shows an unconfirmed task in the Inbox when the user opens Tasks from the Tasks page', async () => {
    const taskApi = new UnconfirmedTaskSaveApiFake(new Error('Request failed'));
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();
    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Quick capture a task' }));
    const dialog = await screen.findByLabelText('Capture a task');
    await user.type(within(dialog).getByLabelText('Task title'), 'Pay rent', {
      submitEditing: true,
    });
    await user.press(await screen.findByRole('button', { name: 'Open Tasks' }));
    await user.press(await screen.findByRole('button', { name: 'Inbox' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Capture a task')).toBeNull();
  });

  it('hides the Close button while the task is being added', async () => {
    const taskApi = new PendingTaskSaveApiFake();
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Quick capture a task' }));
    expect(screen.getByRole('button', { name: 'Close' })).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Task title'), 'Pay rent', { submitEditing: true });

    expect(await screen.findByText('Adding task…')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();

    taskApi.finishSave();

    await waitForElementToBeRemoved(() => screen.queryByLabelText('Capture a task'));
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Pay rent']);
  });

  it('closes without adding a task when the user presses Close', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Quick capture a task' }));
    await user.type(screen.getByLabelText('Task title'), 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Close' }));

    await waitFor(() => expect(screen.queryByLabelText('Capture a task')).toBeNull());
    expect(taskApi.createSignals).toEqual([]);
  });
});

import { act, screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { PendingTaskSaveApiFake } from '../../_fakes/task/pending-task-save-api.fake';
import { RefusingTaskSaveApiFake } from '../../_fakes/task/refusing-task-save-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { UnconfirmedTaskSaveApiFake } from '../../_fakes/task/unconfirmed-task-save-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { openTasks } from '../../_fixtures/task/task-routes';
import { goBackFromAddWindow, openAddWindow } from '../../_fixtures/task/add-window';

describe('task capture dialog', () => {
  it('adds a task from History with the Add button, and keeps the window open for the next task until you close it', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Task title'), '  Call the dentist  ');
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByText('Added "Call the dentist".')).toBeOnTheScreen();
    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('');
    await user.type(screen.getByLabelText('Task title'), 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Add task' }));
    expect(await screen.findByText('Added "Pay rent".')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByLabelText('Add a task')).toBeNull();
    expect(await screen.findByRole('tab', { name: 'Tasks' })).toBeSelected();
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Call the dentist', 'Pay rent']);
  });

  it('adds a task from History with the + button on a phone', async () => {
    await withPhoneScreen(async () => {
      const taskApi = new TaskApiFake();
      await openTasks(createAppClientsFake({ taskApi }), '/history');
      const user = userEvent.setup();

      await user.press(await screen.findByRole('button', { name: 'Add' }));
      await user.type(screen.getByLabelText('Task title'), 'Water plants');
      await user.press(screen.getByRole('button', { name: 'Add task' }));

      expect(await screen.findByText('Added "Water plants".')).toBeOnTheScreen();
      expect(screen.getByRole('tab', { name: 'Progress' })).toBeSelected();
      expect(taskApi.tasks.map(task => task.title)).toEqual(['Water plants']);
    });
  });

  it('shows the captured task in the Tasks list after the user opens Tasks', async () => {
    await openTasks(createAppClientsFake(), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Task title'), 'Pay rent', { submitEditing: true });
    await user.press(screen.getByRole('tab', { name: 'Plan' }));

    expect(await screen.findByRole('link', { name: 'Pay rent' })).toBeOnTheScreen();
  });

  it('shows a task captured on the Tasks page in the list at once', async () => {
    await openTasks(createAppClientsFake());
    const user = userEvent.setup();
    expect(await screen.findByText('No tasks yet.')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Add' }));
    const dialog = await screen.findByLabelText('Add a task');
    await user.type(within(dialog).getByLabelText('Task title'), 'Book car service');
    await user.press(within(dialog).getByRole('button', { name: 'Add task' }));

    expect(await screen.findByRole('link', { name: 'Book car service' })).toBeOnTheScreen();
    expect(screen.getByLabelText('Add a task')).toBeOnTheScreen();
  });

  it('keeps the dialog open with a message when the title contains only spaces', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Task title'), '   ', { submitEditing: true });

    expect(await screen.findByText('Enter a title.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Add a task')).toBeOnTheScreen();
    expect(taskApi.createSignals).toEqual([]);
  });

  it('keeps the typed title and shows the reason when the server refuses the task', async () => {
    const taskApi = new RefusingTaskSaveApiFake('unauthorized');
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    await user.type(screen.getByLabelText('Task title'), 'Pay rent', { submitEditing: true });

    expect(
      await screen.findByText('Your session expired, so this task was not added. Add it again.')
    ).toBeOnTheScreen();
    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('Pay rent');
    expect(screen.queryByText(/^Added /)).toBeNull();
  });

  it('keeps the title and adds one task when the user adds it again after an unconfirmed add', async () => {
    const taskApi = new UnconfirmedTaskSaveApiFake(new Error('Request failed'));
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    const title = await openAddWindow(user);
    await user.type(title, 'Pay rent', { submitEditing: true });

    expect(await screen.findByText('The task was not added. Try again.')).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('Pay rent');

    await user.press(screen.getByRole('button', { name: 'Add task' }));

    await screen.findByText('The task was not added. Try again.');
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Pay rent']);
  });

  it('cannot close while the task is being added, and stays open after that', async () => {
    const taskApi = new PendingTaskSaveApiFake();
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    await user.type(await openAddWindow(user), 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Add task' }));
    expect(await screen.findByText('Adding task…')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
    await goBackFromAddWindow();

    expect(screen.getByLabelText('Add a task')).toBeOnTheScreen();

    await act(() => taskApi.finishSave());

    expect(await screen.findByText('Added "Pay rent".')).toBeOnTheScreen();
    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('');
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Pay rent']);
  });

  it('keeps the typed title when the user goes back without adding the task', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    await user.type(await openAddWindow(user), 'Pay rent');
    await goBackFromAddWindow();

    await waitFor(() => expect(screen.queryByLabelText('Add a task')).toBeNull());
    expect(taskApi.createSignals).toEqual([]);
    expect(await openAddWindow(user)).toHaveDisplayValue('Pay rent');
  });
});

import { screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('quick add', () => {
  it('keeps Add task disabled until the title has text', async () => {
    await openTasks(createAppClientsFake());
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();

    expect(screen.getByPlaceholderText('Type here to create a task')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add task' })).toBeDisabled();

    await user.type(screen.getByLabelText('Task title'), 'Pay rent');

    expect(screen.getByRole('button', { name: 'Add task' })).toBeEnabled();
  });

  it('adds a task from the Tasks screen with the Inbox status and no priority, and lists it only in the Inbox', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Task title'), 'Pay rent', { submitEditing: true });
    expect(await screen.findByText('Every task is in the Inbox.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Inbox' }));

    expect(await screen.findByText('Pay rent')).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => [task.title, task.status, task.priority])).toEqual([
      ['Pay rent', 'inbox', 'none'],
    ]);
  });

  it('adds a task with the status chosen on the Status chip', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Task title'), 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Status, Inbox' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Backlog' }));
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByText('Pay rent')).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => [task.title, task.status])).toEqual([['Pay rent', 'backlog']]);
    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('');
    expect(screen.getByRole('button', { name: 'Status, Inbox' })).toBeOnTheScreen();
  });

  it('shows the Priority chip after More properties, keeps it while a priority is chosen, saves that priority, then hides it', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Inbox' }));

    expect(screen.queryByRole('button', { name: 'Priority' })).toBeNull();
    await user.press(screen.getByRole('button', { name: 'More properties' }));
    expect(
      screen.getByRole('button', { name: 'More properties', expanded: true })
    ).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Task title'), 'Renew passport');
    await user.press(screen.getByRole('button', { name: 'Priority' }));
    await user.press(await screen.findByRole('menuitem', { name: 'P2 - High' }));
    expect(screen.getByRole('button', { name: 'Priority, P2 - High' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'More properties' }));
    expect(screen.getByRole('button', { name: 'Priority, P2 - High' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByText('Renew passport')).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => [task.title, task.priority])).toEqual([
      ['Renew passport', 'high'],
    ]);
    expect(screen.queryByRole('button', { name: 'Priority' })).toBeNull();
  });

  it('adds a task with the repeat chosen from the Repeat chip', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await user.press(screen.getByRole('button', { name: 'Inbox' }));

    await user.type(screen.getByLabelText('Task title'), 'Water the plants');
    await user.press(screen.getByRole('button', { name: 'Date' }));
    await user.press(
      within(screen.getByLabelText('Choose the due date')).getByRole('button', { name: 'Today' })
    );
    await user.press(
      within(screen.getByLabelText('Choose the due date')).getByRole('button', { name: 'Set date' })
    );
    await user.press(await screen.findByRole('button', { name: 'Repeat' }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.press(within(dialog).getByRole('button', { name: /^Repeat, / }));
    await user.press(screen.getByRole('radio', { name: 'Daily' }));
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    expect(await screen.findByRole('button', { name: 'Repeat, Daily' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByText('Water the plants')).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => task.repeat)).toEqual([
      {
        type: 'dueDates',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    ]);
  });

  it('clears the title and the chosen status when the user presses Clear', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();

    await user.type(screen.getByLabelText('Task title'), 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Status, Inbox' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Started' }));
    await user.press(screen.getByRole('button', { name: 'Clear' }));

    expect(screen.getByLabelText('Task title')).toHaveDisplayValue('');
    expect(screen.getByRole('button', { name: 'Status, Inbox' })).toBeOnTheScreen();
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

  it('keeps the Repeat chip disabled until a date is chosen, and removes the repeat and disables it again when the date is removed', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();

    expect(screen.getByRole('button', { name: 'Repeat, choose a date first' })).toBeDisabled();

    await user.press(screen.getByRole('button', { name: 'Date' }));
    const chooseDate = within(screen.getByLabelText('Choose the due date'));
    await user.press(chooseDate.getByRole('button', { name: 'Today' }));
    await user.press(chooseDate.getByRole('button', { name: /^Repeat, / }));
    await user.press(screen.getByRole('radio', { name: 'Daily' }));
    await user.press(chooseDate.getByRole('button', { name: 'Set date' }));
    expect(await screen.findByRole('button', { name: 'Repeat, Daily' })).toBeEnabled();

    await user.press(screen.getByRole('button', { name: /^Date, / }));
    const clearDate = within(screen.getByLabelText('Choose the due date'));
    await user.clear(clearDate.getByLabelText('Date'));
    await user.press(clearDate.getByRole('button', { name: 'Set date' }));

    expect(
      await screen.findByRole('button', { name: 'Repeat, choose a date first' })
    ).toBeDisabled();
    await user.press(screen.getByRole('button', { name: 'Date' }));
    const chooseAgain = within(screen.getByLabelText('Choose the due date'));
    await user.press(chooseAgain.getByRole('button', { name: 'Today' }));
    await user.press(chooseAgain.getByRole('button', { name: 'Set date' }));
    expect(await screen.findByRole('button', { name: 'Repeat' })).toBeEnabled();
    expect(taskApi.createSignals).toEqual([]);
  });
});

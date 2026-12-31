import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';
import { openAddWindow } from '../../_fixtures/task/add-window';

describe('quick add', () => {
  it('keeps Add task disabled until the title has text', async () => {
    await openTasks(createAppClientsFake());
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await openAddWindow(user);

    expect(screen.getByPlaceholderText('Name a task')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Add task' })).toBeDisabled();

    await user.type(screen.getByLabelText('Task title'), 'Pay rent');

    expect(screen.getByRole('button', { name: 'Add task' })).toBeEnabled();
  });

  it('adds a task from the Tasks screen with the Ready status and no priority', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await openAddWindow(user);

    await user.type(screen.getByLabelText('Task title'), 'Pay rent', { submitEditing: true });

    expect(await screen.findByText('Pay rent')).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => [task.title, task.status, task.priority])).toEqual([
      ['Pay rent', 'ready', 'none'],
    ]);
  });

  it('offers only Ready and Started on the Status chip', async () => {
    await openTasks(createAppClientsFake());
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await openAddWindow(user);

    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));

    const items = await screen.findAllByRole('menuitem');
    expect(items.map(item => item.props.accessibilityLabel)).toEqual(['Ready', 'Started']);
  });

  it('adds a task with the status chosen on the Status chip', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await openAddWindow(user);

    await user.type(screen.getByLabelText('Task title'), 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Started' }));
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByText('Pay rent')).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => [task.title, task.status])).toEqual([['Pay rent', 'started']]);
    expect(await openAddWindow(user)).toHaveDisplayValue('');
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
  });

  it('adds a task with the priority chosen on the Priority chip, then starts the next task with no priority', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await openAddWindow(user);

    await user.type(screen.getByLabelText('Task title'), 'Renew passport');
    await user.press(screen.getByRole('button', { name: 'Priority' }));
    await user.press(await screen.findByRole('menuitem', { name: 'P2 - High' }));
    expect(screen.getByRole('button', { name: 'Priority, P2 - High' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByText('Renew passport')).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => [task.title, task.priority])).toEqual([
      ['Renew passport', 'high'],
    ]);
    await openAddWindow(user);
    expect(screen.getByRole('button', { name: 'Priority' })).toBeOnTheScreen();
  });

  it('opens the editor of the new task when the user presses Add and open', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await openAddWindow(user);

    await user.type(screen.getByLabelText('Task title'), 'Plan the trip');
    await user.press(screen.getByRole('button', { name: 'Add and open' }));

    expect(await screen.findByRole('button', { name: 'Back to tasks' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Add a task')).toBeNull();
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Plan the trip']);
  });

  it('adds a task with the repeat chosen from the Repeat chip', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await openAddWindow(user);

    await user.type(screen.getByLabelText('Task title'), 'Water the plants');
    await user.press(screen.getByRole('button', { name: 'Date' }));
    await user.press(
      within(screen.getByLabelText('Choose the due date')).getByRole('button', {
        name: 'Today (Thu 17th)',
      })
    );
    await user.press(
      within(screen.getByLabelText('Choose the due date')).getByRole('button', { name: 'Set date' })
    );
    await user.press(await screen.findByRole('button', { name: 'Repeat' }));
    const dialog = screen.getByLabelText('Choose the due date');
    await user.press(within(dialog).getByRole('button', { name: /^Repeat, / }));
    await user.press(screen.getByRole('menuitem', { name: 'Daily' }));
    await user.press(within(dialog).getByRole('button', { name: 'Set date' }));
    expect(await screen.findByRole('button', { name: 'Repeat, Daily' })).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByText('Water the plants')).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => task.repeat)).toEqual([
      {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    ]);
  });

  it('closes the window with the X, and drops the title and the chosen status', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await openAddWindow(user);

    await user.type(screen.getByLabelText('Task title'), 'Pay rent');
    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Started' }));
    await user.press(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByLabelText('Task title')).toBeNull();
    expect(await openAddWindow(user)).toHaveDisplayValue('');
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    expect(taskApi.createSignals).toEqual([]);
  });

  it('removes the title message when the user closes the window with the X', async () => {
    await openTasks(createAppClientsFake());
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await openAddWindow(user);

    await user.type(screen.getByLabelText('Task title'), ' ', { submitEditing: true });
    expect(await screen.findByText('Enter a title.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Close' }));
    await openAddWindow(user);

    expect(screen.queryByText('Enter a title.')).toBeNull();
  });

  it('adds a task from Capture with the Ready status', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }), '/history');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Add' }));
    expect(screen.getByRole('button', { name: 'Status, Ready' })).toBeOnTheScreen();
    await user.type(screen.getByLabelText('Task title'), 'Call the dentist');
    await user.press(screen.getByRole('button', { name: 'Add task' }));

    expect(await screen.findByText('Added "Call the dentist".')).toBeOnTheScreen();
    expect(taskApi.tasks.map(task => [task.title, task.status])).toEqual([
      ['Call the dentist', 'ready'],
    ]);
  });

  it('makes the new task due today when a repeat is chosen from the Repeat chip with no date', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await openAddWindow(user);

    await user.press(screen.getByRole('button', { name: 'Repeat' }));
    const chooseDate = within(screen.getByLabelText('Choose the due date'));
    await user.press(chooseDate.getByRole('button', { name: /^Repeat, / }));
    await user.press(screen.getByRole('menuitem', { name: 'Daily' }));
    await user.press(chooseDate.getByRole('button', { name: 'Set date' }));

    expect(await screen.findByRole('button', { name: 'Date, Today (Thu 17th)' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Repeat, Daily' })).toBeEnabled();
    expect(taskApi.createSignals).toEqual([]);
  });

  it('removes the repeat and keeps the Repeat chip enabled when the date is cleared', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByText('No tasks yet.');
    const user = userEvent.setup();
    await openAddWindow(user);

    await user.press(screen.getByRole('button', { name: 'Repeat' }));
    const chooseRepeat = within(screen.getByLabelText('Choose the due date'));
    await user.press(chooseRepeat.getByRole('button', { name: /^Repeat, / }));
    await user.press(screen.getByRole('menuitem', { name: 'Daily' }));
    await user.press(chooseRepeat.getByRole('button', { name: 'Set date' }));
    await user.press(await screen.findByRole('button', { name: 'Date, Today (Thu 17th)' }));
    const clearDate = within(screen.getByLabelText('Choose the due date'));
    await user.press(clearDate.getByRole('button', { name: 'Clear the date' }));
    await user.press(clearDate.getByRole('button', { name: 'Set date' }));

    expect(await screen.findByRole('button', { name: 'Date' })).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Repeat' })).toBeEnabled();
  });
});

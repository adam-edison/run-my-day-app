import { act, screen, userEvent } from '@testing-library/react-native';

import { PendingTaskSaveApiFake } from '../../_fakes/task/pending-task-save-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { goBackFromAddWindow, openAddWindow } from '../../_fixtures/task/add-window';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('adding several tasks in a row with Enter', () => {
  it('adds three tasks, empties the field after each one, and says which one was added last', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();
    const title = await openAddWindow(user);

    await user.type(title, 'Shower', { submitEditing: true });
    expect(await screen.findByText('Added "Shower".')).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('');
    await user.type(title, 'Pack gym bag', { submitEditing: true });
    expect(await screen.findByText('Added "Pack gym bag".')).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('');
    await user.type(title, 'Vitamins', { submitEditing: true });

    expect(await screen.findByText('Added "Vitamins".')).toBeOnTheScreen();
    expect(screen.queryByText('Added "Pack gym bag".')).toBeNull();
    expect(title).toHaveDisplayValue('');
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Shower', 'Pack gym bag', 'Vitamins']);
    expect(await screen.findByRole('link', { name: 'Vitamins' })).toBeOnTheScreen();
  });

  it('starts the next task without the values of the one before', async () => {
    const taskApi = new TaskApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();
    const title = await openAddWindow(user);
    await user.press(screen.getByRole('button', { name: 'Status, Ready' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Started' }));

    await user.type(title, 'Shower', { submitEditing: true });
    await screen.findByText('Added "Shower".');
    await user.type(title, 'Vitamins', { submitEditing: true });
    await screen.findByText('Added "Vitamins".');

    expect(taskApi.tasks.map(task => [task.title, task.status])).toEqual([
      ['Shower', 'started'],
      ['Vitamins', 'ready'],
    ]);
  });

  it('keeps the title typed during a save for the next task, and adds nothing for an Enter in that time', async () => {
    const taskApi = new PendingTaskSaveApiFake();
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();
    const title = await openAddWindow(user);

    await user.type(title, 'Shower', { submitEditing: true });
    expect(await screen.findByText('Adding task…')).toBeOnTheScreen();
    await user.type(title, 'Vita', { submitEditing: true });
    await act(() => taskApi.finishSave());

    expect(await screen.findByText('Added "Shower".')).toBeOnTheScreen();
    expect(title).toHaveDisplayValue('Vita');
    expect(taskApi.tasks.map(task => task.title)).toEqual(['Shower']);
  });

  it('no longer says what was added after the window closes and opens again', async () => {
    await openTasks(createAppClientsFake());
    const user = userEvent.setup();
    await user.type(await openAddWindow(user), 'Shower', { submitEditing: true });
    await screen.findByText('Added "Shower".');

    await goBackFromAddWindow();
    await openAddWindow(user);

    expect(screen.queryByText('Added "Shower".')).toBeNull();
  });
});

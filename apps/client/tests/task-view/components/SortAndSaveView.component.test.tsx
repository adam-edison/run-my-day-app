import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { closeSheet, openFilters, openSorts } from '../../_fixtures/task-view/view-tools';

describe('sorting and saving a task view', () => {
  it('sorts by Title, turns it Descending, then by Priority instead', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready',
        priority: 'low',
        notes: '',
        due: null,
        repeat: null,
        title: 'Pay rent',
        groups: [],
        steps: [],
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready',
        priority: 'urgent',
        notes: '',
        due: null,
        repeat: null,
        title: 'Book flight',
        groups: [],
        steps: [],
      },
      {
        id: 'c',
        createdAt: '2026-12-10T12:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready',
        priority: 'none',
        notes: '',
        due: null,
        repeat: null,
        title: 'Water plants',
        groups: [],
        steps: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi: new TaskViewApiFake([]) }));
    await screen.findByRole('link', { name: /^Pay rent/ });
    const sorts = await openSorts(user);
    await user.press(within(sorts).getByRole('button', { name: 'Add sort' }));

    expect(readTaskTitles()).toEqual(['Book flight', 'Pay rent', 'Water plants']);

    await user.press(within(sorts).getByRole('button', { name: 'Direction, Ascending' }));
    await user.press(screen.getByRole('menuitem', { name: 'Descending' }));

    expect(readTaskTitles()).toEqual(['Water plants', 'Pay rent', 'Book flight']);

    await user.press(within(sorts).getByRole('button', { name: 'Sort field, Title' }));
    await user.press(screen.getByRole('menuitem', { name: 'Priority' }));

    expect(readTaskTitles()).toEqual(['Book flight', 'Pay rent', 'Water plants']);
    await closeSheet(user);
    expect(screen.getByRole('button', { name: '1 sort' })).toBeOnTheScreen();
  });

  it('asks for a finished filter, keeps the typed name, asks for a name, then saves "Replies"', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready',
        priority: 'none',
        notes: '',
        due: null,
        repeat: null,
        title: 'Reply to boss',
        groups: [],
        steps: [],
      },
      {
        id: 'c',
        createdAt: '2026-12-10T12:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready',
        priority: 'none',
        notes: '',
        due: null,
        repeat: null,
        title: 'Pay rent',
        groups: [],
        steps: [],
      },
    ]);
    const taskViewApi = new TaskViewApiFake([]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await screen.findByRole('link', { name: 'Pay rent' });
    const filters = await openFilters(user);
    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));
    await closeSheet(user);
    await user.press(screen.getByRole('button', { name: 'Save view' }));
    const dialog = await screen.findByLabelText('Save view');
    await user.type(within(dialog).getByLabelText('Name'), 'Replies');
    await user.press(within(dialog).getByRole('button', { name: 'Save' }));

    expect(within(dialog).getByText('Choose a value for each filter.')).toBeOnTheScreen();

    await user.press(within(dialog).getByRole('button', { name: 'Close' }));
    await user.press(screen.getByRole('button', { name: '1 filter' }));
    await user.type(screen.getByLabelText('Value'), 'reply');
    await closeSheet(user);
    await user.press(screen.getByRole('button', { name: 'Save view' }));
    const secondDialog = await screen.findByLabelText('Save view');

    expect(within(secondDialog).getByLabelText('Name')).toHaveDisplayValue('Replies');

    await user.clear(within(secondDialog).getByLabelText('Name'));
    await user.press(within(secondDialog).getByRole('button', { name: 'Save' }));

    expect(within(secondDialog).getByText('Enter a name.')).toBeOnTheScreen();

    await user.type(within(secondDialog).getByLabelText('Name'), 'Replies');
    await user.press(within(secondDialog).getByRole('button', { name: 'Save' }));

    expect(await screen.findByRole('button', { name: 'View, Replies, 1 task' })).toBeOnTheScreen();
    expect(screen.queryByLabelText('Save view')).toBeNull();
    expect(await taskViewApi.listTaskViews()).toMatchObject([{ name: 'Replies' }]);
    expect(readTaskTitles()).toEqual(['Reply to boss']);
  });
});

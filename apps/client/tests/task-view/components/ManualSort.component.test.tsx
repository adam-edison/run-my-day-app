import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { readTaskTitles } from '../../_fixtures/task-view/task-titles';
import { toTaskView } from '../../_fixtures/task-view/task-view';
import { chooseView, closeSheet, openSorts, openViews } from '../../_fixtures/task-view/view-tools';

describe('sorting a task view by Manual', () => {
  it('offers Manual first in a view the user made, and then shows handles, no direction, and no Add sort', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      toOneStepTask('a', 'Pay rent', 'ready'),
      toOneStepTask('b', 'Buy milk', 'ready'),
    ]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '00000000-0000-4000-8000-000000000001',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'My order',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'title', direction: 'ascending' }],
        manualOrder: [],
        limit: null,
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const views = await openViews(user);
    await user.press(within(views).getByRole('button', { name: 'My order' }));

    expect(screen.queryAllByLabelText(/^Move /)).toHaveLength(0);

    const sorts = await openSorts(user);
    await user.press(within(sorts).getByRole('button', { name: 'Sort field, Title' }));

    expect(screen.getAllByRole('menuitem')[0]).toHaveAccessibleName('Manual');

    await user.press(screen.getByRole('menuitem', { name: 'Manual' }));

    expect(within(sorts).getByRole('button', { name: 'Sort field, Manual' })).toBeOnTheScreen();
    expect(within(sorts).queryByRole('button', { name: /^Direction/ })).toBeNull();
    expect(within(sorts).queryByRole('button', { name: 'Add sort' })).toBeNull();

    await closeSheet(user);

    expect(readTaskTitles()).toEqual(['Buy milk', 'Pay rent']);
    expect(screen.getByLabelText('Move Buy milk')).toBeOnTheScreen();
    expect(screen.getByLabelText('Move Pay rent')).toBeOnTheScreen();
    expect(screen.getByRole('button', { name: 'Manual' })).toBeOnTheScreen();
  });

  it('does not offer Manual in All tasks', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Pay rent', 'ready')]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi: new TaskViewApiFake([]) }));
    await screen.findByRole('link', { name: 'Pay rent' });

    const sorts = await openSorts(user);
    await user.press(within(sorts).getByRole('button', { name: 'Add sort' }));
    await user.press(within(sorts).getByRole('button', { name: 'Sort field, Title' }));

    expect(screen.getByRole('menuitem', { name: 'Status' })).toBeOnTheScreen();
    expect(screen.queryByRole('menuitem', { name: 'Manual' })).toBeNull();
  });

  it('asks which order to use when the last manual order differs, keeps the sort on Cancel, and uses the last order when chosen', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      toOneStepTask('a', 'Pay rent', 'ready'),
      toOneStepTask('b', 'Buy milk', 'ready'),
    ]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '00000000-0000-4000-8000-000000000001',
        createdAt: '2026-12-10T10:00:00.000Z',
        name: 'My order',
        filter: { type: 'group', match: 'all', conditions: [] },
        sorts: [{ property: 'title', direction: 'ascending' }],
        manualOrder: ['a', 'b'],
        limit: null,
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const views = await openViews(user);
    await user.press(within(views).getByRole('button', { name: 'My order' }));
    const sorts = await openSorts(user);
    await user.press(within(sorts).getByRole('button', { name: 'Sort field, Title' }));
    await user.press(screen.getByRole('menuitem', { name: 'Manual' }));
    const question = await screen.findByLabelText('Use your last manual order?');
    await user.press(within(question).getByRole('button', { name: 'Cancel' }));

    expect(within(sorts).getByRole('button', { name: 'Sort field, Title' })).toBeOnTheScreen();
    expect(readTaskTitles()).toEqual(['Buy milk', 'Pay rent']);

    await user.press(within(sorts).getByRole('button', { name: 'Sort field, Title' }));
    await user.press(screen.getByRole('menuitem', { name: 'Manual' }));
    const secondQuestion = await screen.findByLabelText('Use your last manual order?');
    await user.press(within(secondQuestion).getByRole('button', { name: 'Use last order' }));

    expect(within(sorts).getByRole('button', { name: 'Sort field, Manual' })).toBeOnTheScreen();
    expect(readTaskTitles()).toEqual(['Pay rent', 'Buy milk']);
  });

  it('starts from the order on the screen when "Use this order" is chosen', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      toOneStepTask('a', 'Pay rent', 'ready'),
      toOneStepTask('b', 'Buy milk', 'ready'),
    ]);
    const taskViewApi = new TaskViewApiFake([
      {
        ...toTaskView('00000000-0000-4000-8000-000000000001', 'My order'),
        sorts: [{ property: 'title', direction: 'ascending' }],
        manualOrder: ['a', 'b'],
      },
    ]);
    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    await chooseView(user, 'My order');
    const sorts = await openSorts(user);
    await user.press(within(sorts).getByRole('button', { name: 'Sort field, Title' }));
    await user.press(screen.getByRole('menuitem', { name: 'Manual' }));
    const question = await screen.findByLabelText('Use your last manual order?');

    await user.press(within(question).getByRole('button', { name: 'Use this order' }));
    await closeSheet(user);

    expect(readTaskTitles()).toEqual(['Buy milk', 'Pay rent']);
    expect(screen.getAllByLabelText(/^Move /)).toHaveLength(2);
  });
});

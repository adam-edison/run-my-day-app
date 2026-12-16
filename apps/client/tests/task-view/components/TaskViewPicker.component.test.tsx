import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { FailingOnceTaskViewApiFake } from '../../_fakes/task-view/failing-once-task-view-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('task view picker', () => {
  it('shows only the tasks of the chosen view, names the view, hides the Done and Canceled switch while a view is chosen, and goes back to All tasks', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        status: 'started',
        priority: 'none',
        due: null,
        repeat: null,
        title: 'Reply to boss',
        steps: [
          {
            id: 's1',
            title: 'Reply',
            estimateSeconds: 300,
            loopCount: 1,
            status: 'ready',
            timeSpentSeconds: null,
          },
        ],
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        lastCompletedAt: null,
        status: 'ready',
        priority: 'none',
        due: null,
        repeat: null,
        title: 'Pay rent',
        steps: [
          {
            id: 's2',
            title: 'Pay',
            estimateSeconds: 300,
            loopCount: 1,
            status: 'ready',
            timeSpentSeconds: null,
          },
        ],
      },
    ]);
    const taskViewApi = new TaskViewApiFake([
      {
        id: '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e5f',
        createdAt: '2026-12-01T15:00:00.000Z',
        name: 'Started',
        filter: {
          type: 'group',
          match: 'all',
          conditions: [{ type: 'condition', property: 'status', operator: 'is', value: 'started' }],
        },
        sorts: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi }));
    const views = await screen.findByLabelText('Views');
    await user.press(await within(views).findByRole('button', { name: 'Started' }));

    const list = screen.getByLabelText('Tasks');
    expect(within(list).getAllByRole('link')).toHaveLength(1);
    expect(within(list).getByRole('link', { name: 'Reply to boss' })).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'Started' })).toBeOnTheScreen();
    expect(screen.queryByRole('switch', { name: 'Show Done and Canceled tasks' })).toBeNull();

    await user.press(within(views).getByRole('button', { name: 'All tasks' }));

    expect(within(screen.getByLabelText('Tasks')).getAllByRole('link')).toHaveLength(2);
    expect(screen.getByRole('switch', { name: 'Show Done and Canceled tasks' })).toBeOnTheScreen();
    expect(screen.getByRole('heading', { name: 'All tasks' })).toBeOnTheScreen();
  });

  it('finds a task by the title of one of its steps, and says when nothing matches', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        status: 'ready',
        priority: 'none',
        due: null,
        repeat: null,
        title: 'Clean kitchen',
        steps: [
          {
            id: 's1',
            title: 'Dishes',
            estimateSeconds: 300,
            loopCount: 1,
            status: 'ready',
            timeSpentSeconds: null,
          },
        ],
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        lastCompletedAt: null,
        status: 'ready',
        priority: 'none',
        due: null,
        repeat: null,
        title: 'Pay rent',
        steps: [
          {
            id: 's2',
            title: 'Pay',
            estimateSeconds: 300,
            loopCount: 1,
            status: 'ready',
            timeSpentSeconds: null,
          },
        ],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi }));
    await screen.findByLabelText('Tasks');
    await user.type(screen.getByLabelText('Search tasks'), 'dish');

    const list = screen.getByLabelText('Tasks');
    expect(within(list).getAllByRole('link')).toHaveLength(1);
    expect(within(list).getByRole('link', { name: 'Clean kitchen' })).toBeOnTheScreen();

    await user.type(screen.getByLabelText('Search tasks'), 'washer');

    expect(screen.getByText('No tasks match.')).toBeOnTheScreen();
  });

  it('finds views by name in the "Find a view" box', async () => {
    const user = userEvent.setup();
    const emptyFilter = { type: 'group' as const, match: 'all' as const, conditions: [] };
    const taskViewApi = new TaskViewApiFake([
      {
        id: 'v1',
        createdAt: '2026-12-01T15:00:00.000Z',
        name: 'Email',
        filter: emptyFilter,
        sorts: [],
      },
      {
        id: 'v2',
        createdAt: '2026-12-02T15:00:00.000Z',
        name: 'Errands',
        filter: emptyFilter,
        sorts: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskViewApi }));
    const views = await screen.findByLabelText('Views');
    await within(views).findByRole('button', { name: 'Email' });
    await user.type(screen.getByLabelText('Find a view'), 'err');

    expect(within(views).queryByRole('button', { name: 'Email' })).toBeNull();
    expect(within(views).getByRole('button', { name: 'Errands' })).toBeOnTheScreen();
  });

  it('opens the views from the title on a phone and closes them after a choice', async () => {
    await withPhoneScreen(async () => {
      const user = userEvent.setup();
      const emptyFilter = { type: 'group' as const, match: 'all' as const, conditions: [] };
      const taskViewApi = new TaskViewApiFake([
        {
          id: 'v1',
          createdAt: '2026-12-01T15:00:00.000Z',
          name: 'Email',
          filter: emptyFilter,
          sorts: [],
        },
      ]);

      await openTasks(createAppClientsFake({ taskViewApi }));
      expect(screen.queryByLabelText('Views')).toBeNull();
      await user.press(await screen.findByRole('button', { name: 'View, All tasks' }));
      const dialog = screen.getByLabelText('Choose a view');
      await user.press(await within(dialog).findByRole('button', { name: 'Email' }));

      expect(screen.queryByLabelText('Choose a view')).toBeNull();
      expect(screen.getByRole('button', { name: 'View, Email' })).toBeOnTheScreen();
    });
  });

  it('says the views could not load, and shows them after Try again', async () => {
    const user = userEvent.setup();
    const emptyFilter = { type: 'group' as const, match: 'all' as const, conditions: [] };
    const taskViewApi = new FailingOnceTaskViewApiFake([
      {
        id: 'v1',
        createdAt: '2026-12-01T15:00:00.000Z',
        name: 'Email',
        filter: emptyFilter,
        sorts: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskViewApi }));
    const views = await screen.findByLabelText('Views');
    expect(await within(views).findByText('Could not load your views.')).toBeOnTheScreen();
    await user.press(within(views).getByRole('button', { name: 'Try again' }));

    expect(await within(views).findByRole('button', { name: 'Email' })).toBeOnTheScreen();
  });
});

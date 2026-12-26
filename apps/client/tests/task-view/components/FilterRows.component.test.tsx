import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toOneStepTask } from '../../_fixtures/task/one-step-task';
import { openTasks } from '../../_fixtures/task/task-routes';
import { openFilters } from '../../_fixtures/task-view/view-tools';

describe('filter rows and groups', () => {
  it('skips Steps until a number is typed, and keeps the second row at 1 after the first row is removed', async () => {
    const user = userEvent.setup();
    const step = {
      estimateSeconds: 300,
      loopCount: 1,
      waitForDone: false,
      groupId: null,
      status: 'ready' as const,
      timeSpentSeconds: null,
      finishedRounds: 0,
      finishedLoops: 0,
    };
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
        title: 'Pay rent',
        groups: [],
        steps: [{ ...step, id: 's1', title: 'Pay' }],
      },
      {
        id: 'b',
        createdAt: '2026-12-10T11:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready',
        priority: 'none',
        notes: '',
        due: null,
        repeat: null,
        title: 'Clean kitchen',
        groups: [],
        steps: [
          { ...step, id: 's2', title: 'Dishes' },
          { ...step, id: 's3', title: 'Counters' },
          { ...step, id: 's4', title: 'Floor' },
        ],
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
        steps: [
          { ...step, id: 's5', title: 'Fill can' },
          { ...step, id: 's6', title: 'Water' },
        ],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi: new TaskViewApiFake([]) }));
    await screen.findByRole('link', { name: 'Pay rent' });
    const filters = await openFilters(user);
    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));
    await user.press(within(filters).getByRole('button', { name: 'Field, Title' }));
    await user.press(screen.getByRole('menuitem', { name: 'Steps' }));

    expect(within(filters).getByText('3 of 3 tasks match')).toBeOnTheScreen();

    await user.type(within(filters).getByLabelText('Value'), '3');
    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));
    await user.press(within(filters).getByRole('button', { name: 'Field, Title' }));
    await user.press(screen.getByRole('menuitem', { name: 'Steps' }));
    const [, secondValue] = within(filters).getAllByLabelText('Value');
    await user.type(secondValue!, '1');

    expect(within(filters).getByText('0 of 3 tasks match')).toBeOnTheScreen();

    await user.press(within(filters).getByRole('button', { name: 'Remove filter Steps is 3' }));

    expect(within(filters).getByLabelText('Value')).toHaveDisplayValue('1');
    expect(within(filters).getByText('1 of 3 tasks match')).toBeOnTheScreen();
    expect(
      within(screen.getByLabelText('Tasks')).getByRole('link', { name: 'Pay rent' })
    ).toBeOnTheScreen();
  });

  it('adds a group inside a group, and offers no Add group at the third level', async () => {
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
        title: 'Pay rent',
        groups: [],
        steps: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi: new TaskViewApiFake([]) }));
    await screen.findByRole('link', { name: 'Pay rent' });
    const filters = await openFilters(user);
    await user.press(within(filters).getByRole('button', { name: 'Add group' }));
    const [outerGroup] = within(filters).getAllByLabelText('Filter group');
    await user.press(within(outerGroup!).getByRole('button', { name: 'Add group' }));

    const groups = within(filters).getAllByLabelText('Filter group');
    expect(groups).toHaveLength(2);
    expect(within(groups[1]!).queryByRole('button', { name: 'Add group' })).toBeNull();
    expect(within(groups[1]!).getByRole('button', { name: 'Add filter' })).toBeOnTheScreen();
  });

  it('removes the inner group with its filter, and keeps the outer group', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([toOneStepTask('a', 'Pay rent', 'ready')]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi: new TaskViewApiFake([]) }));
    await screen.findByRole('link', { name: 'Pay rent' });
    const filters = await openFilters(user);
    await user.press(within(filters).getByRole('button', { name: 'Add group' }));
    const [outerGroup] = within(filters).getAllByLabelText('Filter group');
    await user.press(within(outerGroup!).getByRole('button', { name: 'Add group' }));
    const [, innerGroup] = within(filters).getAllByLabelText('Filter group');
    await user.press(within(innerGroup!).getByRole('button', { name: 'Remove group' }));

    expect(within(filters).getAllByLabelText('Filter group')).toHaveLength(1);
    expect(within(filters).getAllByLabelText('Value')).toHaveLength(1);
  });

  it('shows "by" and "In 1 week" for a Created date row and reads them out as "is on or before" and "One week from today"', async () => {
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
        title: 'Pay rent',
        groups: [],
        steps: [],
      },
    ]);

    await openTasks(createAppClientsFake({ taskApi, taskViewApi: new TaskViewApiFake([]) }));
    await screen.findByRole('link', { name: 'Pay rent' });
    const filters = await openFilters(user);
    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));
    await user.press(within(filters).getByRole('button', { name: 'Field, Title' }));
    await user.press(screen.getByRole('menuitem', { name: 'Created' }));
    await user.press(within(filters).getByRole('button', { name: 'Condition, is on' }));
    await user.press(screen.getByRole('menuitem', { name: 'is on or before' }));
    await user.press(within(filters).getByRole('button', { name: 'Date, Today' }));
    await user.press(screen.getByRole('menuitem', { name: 'One week from today' }));

    const condition = within(filters).getByRole('button', { name: 'Condition, is on or before' });
    const date = within(filters).getByRole('button', { name: 'Date, One week from today' });
    expect(within(condition).getByText('by')).toBeOnTheScreen();
    expect(within(date).getByText('In 1 week')).toBeOnTheScreen();
  });
});

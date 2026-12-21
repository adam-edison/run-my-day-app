import { screen, userEvent, within } from '@testing-library/react-native';

import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { TaskViewApiFake } from '../../_fakes/task-view/task-view-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('filter builder', () => {
  it('narrows the list live by a title filter, skips a priority filter until a priority is chosen, then Clear shows every task', async () => {
    const user = userEvent.setup();
    const taskApi = new TaskApiFake([
      {
        id: 'a',
        createdAt: '2026-12-10T10:00:00.000Z',
        lastCompletedAt: null,
        completionCount: 0,
        status: 'ready',
        priority: 'urgent',
        notes: '',
        due: null,
        repeat: null,
        title: 'Reply to boss',
        groups: [],
        steps: [],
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
        title: 'Reply to Sam',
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

    await openTasks(createAppClientsFake({ taskApi, taskViewApi: new TaskViewApiFake([]) }));
    await screen.findByRole('link', { name: 'Pay rent' });
    await user.press(screen.getByRole('button', { name: 'Filter' }));
    const filters = screen.getByLabelText('Filters');
    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));

    expect(within(filters).getByText('3 of 3 tasks match')).toBeOnTheScreen();

    await user.type(within(filters).getByLabelText('Value'), 'reply');

    expect(within(filters).getByText('2 of 3 tasks match')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Pay rent' })).toBeNull();

    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));
    const [, secondField] = within(filters).getAllByRole('button', { name: 'Field, Title' });
    await user.press(secondField!);
    await user.press(screen.getByRole('menuitem', { name: 'Priority' }));
    expect(within(filters).getByText('2 of 3 tasks match')).toBeOnTheScreen();

    await user.press(within(filters).getByRole('button', { name: 'Value, Choose' }));
    await user.press(screen.getByRole('menuitem', { name: 'P1 - Urgent' }));

    expect(within(filters).getByText('1 of 3 tasks match')).toBeOnTheScreen();
    expect(within(screen.getByLabelText('Tasks')).getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Filter, 2 filters' })).toBeOnTheScreen();

    await user.press(within(filters).getByRole('button', { name: 'Clear' }));

    expect(within(screen.getByLabelText('Tasks')).getAllByRole('link')).toHaveLength(3);
    expect(screen.getByRole('button', { name: 'Filter' })).toBeOnTheScreen();
  });

  it('matches either condition after And changes to Or', async () => {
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
      {
        id: 'd',
        createdAt: '2026-12-10T13:00:00.000Z',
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
    await screen.findByRole('link', { name: 'Pay rent' });
    await user.press(screen.getByRole('button', { name: 'Filter' }));
    const filters = screen.getByLabelText('Filters');
    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));
    await user.press(within(filters).getByRole('button', { name: 'Add filter' }));
    const [firstValue, secondValue] = within(filters).getAllByLabelText('Value');
    await user.type(firstValue!, 'reply');
    await user.type(secondValue!, 'rent');

    expect(within(filters).getByText('0 of 3 tasks match')).toBeOnTheScreen();

    await user.press(within(filters).getByRole('button', { name: 'And or Or, And' }));
    await user.press(screen.getByRole('menuitem', { name: 'Or' }));

    expect(within(filters).getByText('2 of 3 tasks match')).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Water plants' })).toBeNull();
  });
});

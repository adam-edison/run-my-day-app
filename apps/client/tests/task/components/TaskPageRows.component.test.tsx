import { screen, userEvent, within } from '@testing-library/react-native';

import { openEditorMenu } from '../../_fixtures/form/editor-menu';
import { createRoutineClients, toTask } from '../../_fixtures/routine/routine-editor';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('the rows of the task page', () => {
  it('shows the status, priority, due date, repeat, category, tags, and notes in this order, and no control for a missing feature', async () => {
    const { clients } = createRoutineClients([], [toTask('kitchen', 'Clean the kitchen', [5])]);

    await openTasks(clients, '/tasks/kitchen');

    await screen.findByDisplayValue('Clean the kitchen');
    const rows = screen.getAllByRole('button', {
      name: /^(Status|Priority|Due|Repeat|If missed|Ends|Last done|Category|Tags|Notes), /,
    });
    expect(rows.map(row => row.props.accessibilityLabel)).toEqual([
      'Status, Ready',
      'Priority, No priority',
      'Due, No due date',
      "Repeat, Doesn't repeat",
      'Category, None',
      'Tags, None',
      'Notes, None, 0 comments',
    ]);
    expect(
      screen.queryByRole('button', {
        name: /^(Metric|Task settings|Text styles|Duplicate|Save)$/,
      })
    ).toBeNull();
    expect(screen.queryByRole('toolbar')).toBeNull();
  });

  it('shows what happens to a missed due date between the repeat and its end, also with the usual choice', async () => {
    const task = {
      ...toTask('kitchen', 'Clean the kitchen', [5]),
      due: { date: '2026-12-18', time: null, isOptional: false },
      repeat: {
        type: 'dueDates' as const,
        rule: { frequency: 'daily' as const, interval: 1, skipWeekends: false },
        ifMissed: 'oweAll' as const,
        ends: { type: 'onDate' as const, date: '2026-12-31' },
      },
    };
    const { clients } = createRoutineClients([], [task]);

    await openTasks(clients, '/tasks/kitchen');

    await screen.findByDisplayValue('Clean the kitchen');
    const rows = screen.getAllByRole('button', { name: /^(Repeat|If missed|Ends|Category), / });
    expect(rows.map(row => row.props.accessibilityLabel)).toEqual([
      'Repeat, Daily',
      'If missed, Keep them all',
      expect.stringMatching(/^Ends, /),
      'Category, None',
    ]);
  });

  it('lists every status in order in the Status menu', async () => {
    const { clients } = createRoutineClients([], [toTask('kitchen', 'Clean the kitchen', [5])]);
    await openTasks(clients, '/tasks/kitchen');
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Status, Ready' }));

    const items = screen.getAllByRole('menuitem').map(item => item.props.accessibilityLabel);
    expect(items).toEqual(['Ready', 'Started', 'Done', 'Canceled', 'Archived']);
  });

  it('shows an overdue date in red in the Due row', async () => {
    const task = {
      ...toTask('kitchen', 'Clean the kitchen', [5]),
      due: { date: '2026-12-15', time: null, isOptional: false },
    };
    const { clients } = createRoutineClients([], [task]);

    await openTasks(clients, '/tasks/kitchen');

    const due = await screen.findByRole('button', { name: /^Due, Tue.*, overdue$/ });
    expect(within(due).getByText(/^Tue/)).toHaveStyle({ color: '#A8321F' });
  });

  it.each([
    { status: 'canceled' as const, items: ['Outline', 'Archive task', 'Task settings'] },
    { status: 'archived' as const, items: ['Outline', 'Task settings'] },
  ])('offers only $items in the menu of a task that is $status', async ({ status, items }) => {
    const task = { ...toTask('kitchen', 'Clean the kitchen', [5]), status };
    const { clients } = createRoutineClients([], [task]);
    await openTasks(clients, '/tasks/kitchen');
    const user = userEvent.setup();

    await openEditorMenu(user);

    const names = screen.getAllByRole('menuitem').map(item => item.props.accessibilityLabel);
    expect(names).toEqual(items);
  });
});

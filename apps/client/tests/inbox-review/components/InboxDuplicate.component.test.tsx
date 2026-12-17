import { screen, userEvent, within } from '@testing-library/react-native';

import { InboxReviewApiFake } from '../../_fakes/task/inbox-review-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toListedTask } from '../../_fixtures/inbox-review/inbox-tasks';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('marking an Inbox task as a duplicate', () => {
  it('marks a task as a duplicate of an open task found by its title', async () => {
    const taskApi = new TaskApiFake([
      toListedTask('a', 'Call the dentist', { status: 'ready' }),
      toListedTask('b', 'Phone the dentist'),
      toListedTask('c', 'Dentist bill', { status: 'done' }),
    ]);
    const inboxReviewApi = new InboxReviewApiFake(taskApi);
    await openTasks(createAppClientsFake({ taskApi, inboxReviewApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Inbox' }));
    await user.press(
      await screen.findByRole('button', { name: 'More actions for Phone the dentist' })
    );
    await user.press(await screen.findByRole('menuitem', { name: 'Mark as duplicate' }));
    const dialog = await screen.findByLabelText('Mark as duplicate');
    await user.type(within(dialog).getByLabelText('Find a task'), 'dentist');

    expect(within(dialog).queryByRole('button', { name: 'Dentist bill' })).toBeNull();
    expect(within(dialog).queryByRole('button', { name: 'Phone the dentist' })).toBeNull();
    await user.press(within(dialog).getByRole('button', { name: 'Call the dentist' }));

    expect(await screen.findByText('Your inbox is empty.')).toBeOnTheScreen();
    expect(inboxReviewApi.requests).toEqual([
      { id: 'b', review: { action: 'markDuplicate', duplicateOfTaskId: 'a' } },
    ]);
  });

  it('says when the chosen existing task was deleted on another device, and leaves it out of the next search', async () => {
    const taskApi = new TaskApiFake([
      toListedTask('a', 'Call the dentist', { status: 'ready' }),
      toListedTask('b', 'Phone the dentist'),
    ]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Inbox' }));
    await user.press(
      await screen.findByRole('button', { name: 'More actions for Phone the dentist' })
    );
    await user.press(await screen.findByRole('menuitem', { name: 'Mark as duplicate' }));
    await taskApi.deleteTask({ id: 'a' });
    const dialog = await screen.findByLabelText('Mark as duplicate');
    await user.press(within(dialog).getByRole('button', { name: 'Call the dentist' }));

    expect(
      await screen.findByText(
        'The task you chose was deleted. Mark this task as a duplicate of another task.'
      )
    ).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'More actions for Phone the dentist' }));
    await user.press(await screen.findByRole('menuitem', { name: 'Mark as duplicate' }));
    expect(await screen.findByText('There is no other open task.')).toBeOnTheScreen();
  });

  it('refuses an existing task that another device moved to Done, and leaves it out of the next search', async () => {
    const taskApi = new TaskApiFake([
      toListedTask('a', 'Call the dentist', { status: 'ready' }),
      toListedTask('b', 'Phone the dentist'),
    ]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Inbox' }));
    await user.press(
      await screen.findByRole('button', { name: 'More actions for Phone the dentist' })
    );
    await user.press(await screen.findByRole('menuitem', { name: 'Mark as duplicate' }));
    await taskApi.completeTask({ id: 'a' });
    const dialog = await screen.findByLabelText('Mark as duplicate');
    await user.press(within(dialog).getByRole('button', { name: 'Call the dentist' }));

    expect(
      await screen.findByText(
        'The task you chose is Done or Canceled. Mark this task as a duplicate of an open task.'
      )
    ).toBeOnTheScreen();
    await user.press(
      await screen.findByRole('button', { name: 'More actions for Phone the dentist' })
    );
    await user.press(await screen.findByRole('menuitem', { name: 'Mark as duplicate' }));
    expect(await screen.findByText('There is no other open task.')).toBeOnTheScreen();
  });

  it('shows the existing task of a duplicate in the task editor, and opens it', async () => {
    const taskApi = new TaskApiFake([
      toListedTask('a', 'Call the dentist', { status: 'ready' }),
      toListedTask('b', 'Phone the dentist', {
        status: 'canceled',
        duplicateOf: { id: 'a', title: 'Call the dentist' },
      }),
    ]);
    await openTasks(createAppClientsFake({ taskApi }), '/tasks/b');
    const user = userEvent.setup();

    expect(await screen.findByText(/Duplicate of/)).toHaveTextContent(
      'Duplicate of Call the dentist'
    );
    await user.press(screen.getByText('Call the dentist'));

    expect(await screen.findByLabelText('Title')).toHaveDisplayValue('Call the dentist');
  });
});

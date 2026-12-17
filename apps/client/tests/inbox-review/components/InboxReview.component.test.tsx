import { screen, userEvent, within } from '@testing-library/react-native';

import { InboxReviewApiFake } from '../../_fakes/task/inbox-review-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { createAppClientsFake } from '../../_fixtures/app-clients.fake';
import { toListedTask } from '../../_fixtures/inbox-review/inbox-tasks';
import { withPhoneScreen } from '../../_fixtures/phone-screen';
import { openTasks } from '../../_fixtures/task/task-routes';

describe('inbox review', () => {
  it('counts Inbox tasks on the Inbox row, leaves out a snoozed task, and hides them from All tasks', async () => {
    const taskApi = new TaskApiFake([
      toListedTask('a', 'Call the dentist'),
      toListedTask('b', 'Renew passport', { snoozedUntil: '2026-12-19T14:00:00.000Z' }),
      toListedTask('c', 'Prep slides', { status: 'ready' }),
    ]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    expect(await screen.findByRole('link', { name: 'Prep slides' })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Call the dentist' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Inbox' })).toHaveTextContent('Inbox1');

    await user.press(screen.getByRole('button', { name: 'Inbox' }));

    expect(await screen.findByRole('link', { name: 'Call the dentist' })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Renew passport' })).toBeNull();
    expect(screen.queryByRole('link', { name: 'Prep slides' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'Inbox' })).toBeOnTheScreen();
  });

  it('accepts "Call the dentist", which leaves the Inbox and shows as Ready in All tasks', async () => {
    const taskApi = new TaskApiFake([toListedTask('a', 'Call the dentist')]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Inbox' }));
    await user.press(await screen.findByRole('button', { name: 'Accept Call the dentist' }));

    expect(await screen.findByText('Your inbox is empty.')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'All tasks' }));
    const row = await screen.findByRole('link', { name: 'Call the dentist' });
    expect(within(row).getByLabelText('Ready')).toBeOnTheScreen();
  });

  it('declines a task from the More menu', async () => {
    const taskApi = new TaskApiFake([toListedTask('a', 'Buy a new kettle')]);
    const inboxReviewApi = new InboxReviewApiFake(taskApi);
    await openTasks(createAppClientsFake({ taskApi, inboxReviewApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Inbox' }));
    await user.press(
      await screen.findByRole('button', { name: 'More actions for Buy a new kettle' })
    );
    await user.press(await screen.findByRole('menuitem', { name: 'Decline' }));

    expect(await screen.findByText('Your inbox is empty.')).toBeOnTheScreen();
    expect(inboxReviewApi.requests).toEqual([{ id: 'a', review: { action: 'decline' } }]);
  });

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

  it('snoozes a task until 09:00 tomorrow', async () => {
    const taskApi = new TaskApiFake([toListedTask('a', 'Renew passport')]);
    const inboxReviewApi = new InboxReviewApiFake(taskApi);
    await openTasks(createAppClientsFake({ taskApi, inboxReviewApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Inbox' }));
    await user.press(
      await screen.findByRole('button', { name: 'More actions for Renew passport' })
    );
    await user.press(await screen.findByRole('menuitem', { name: 'Snooze' }));
    const dialog = await screen.findByLabelText('Snooze until');

    expect(within(dialog).getByRole('button', { name: 'Later today · 04:00' })).toBeOnTheScreen();
    await user.press(within(dialog).getByRole('button', { name: 'Tomorrow · 09:00' }));

    expect(await screen.findByText('Your inbox is empty.')).toBeOnTheScreen();
    expect(inboxReviewApi.requests).toEqual([
      { id: 'a', review: { action: 'snooze', snoozedUntil: '2026-12-19T14:00:00Z' } },
    ]);
  });

  it('refuses a snooze date and time that has passed', async () => {
    const taskApi = new TaskApiFake([toListedTask('a', 'Renew passport')]);
    const inboxReviewApi = new InboxReviewApiFake(taskApi);
    await openTasks(createAppClientsFake({ taskApi, inboxReviewApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Inbox' }));
    await user.press(
      await screen.findByRole('button', { name: 'More actions for Renew passport' })
    );
    await user.press(await screen.findByRole('menuitem', { name: 'Snooze' }));
    await user.press(await screen.findByRole('button', { name: 'Pick a date and time' }));
    const dialog = await screen.findByLabelText('Snooze until');
    await user.type(within(dialog).getByLabelText('Date'), '2026-12-17');
    await user.press(within(dialog).getByRole('button', { name: 'Snooze' }));

    expect(await screen.findByText('Choose a snooze time after now.')).toBeOnTheScreen();
    expect(screen.getByRole('link', { name: 'Renew passport' })).toBeOnTheScreen();
    expect(inboxReviewApi.requests).toEqual([]);
  });

  it('removes a task deleted on another device and says so', async () => {
    const taskApi = new TaskApiFake([toListedTask('a', 'Call the dentist')]);
    await openTasks(createAppClientsFake({ taskApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Inbox' }));
    await taskApi.deleteTask({ id: 'a' });
    await user.press(await screen.findByRole('button', { name: 'Accept Call the dentist' }));

    expect(await screen.findByText('This task was deleted on another device.')).toBeOnTheScreen();
    expect(screen.getByText('Your inbox is empty.')).toBeOnTheScreen();
  });

  it('chooses the Inbox from the view list on a phone', async () => {
    await withPhoneScreen(async () => {
      const taskApi = new TaskApiFake([toListedTask('a', 'Call the dentist')]);
      await openTasks(createAppClientsFake({ taskApi }));
      const user = userEvent.setup();

      await user.press(await screen.findByRole('button', { name: 'View, All tasks' }));
      await user.press(await screen.findByRole('button', { name: 'Inbox' }));

      expect(await screen.findByRole('button', { name: 'View, Inbox' })).toBeOnTheScreen();
      expect(screen.getByRole('link', { name: 'Call the dentist' })).toBeOnTheScreen();
    });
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

import { screen, userEvent, waitFor, within } from '@testing-library/react-native';

import { HeldInboxReviewApiFake } from '../../_fakes/task/held-inbox-review-api.fake';
import { HeldTaskListApiFake } from '../../_fakes/task/held-task-list-api.fake';
import { InboxReviewApiFake } from '../../_fakes/task/inbox-review-api.fake';
import { TaskApiFake } from '../../_fakes/task/task-api.fake';
import { UnconfirmedInboxReviewApiFake } from '../../_fakes/task/unconfirmed-inbox-review-api.fake';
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

  it('keeps an accepted task out of the Inbox when a refresh that started earlier finishes later', async () => {
    const taskApi = new HeldTaskListApiFake([toListedTask('a', 'Call the dentist')]);
    const inboxReviewApi = new HeldInboxReviewApiFake(taskApi);
    await openTasks(createAppClientsFake({ taskApi, inboxReviewApi }));
    const user = userEvent.setup();

    await user.press(await screen.findByRole('button', { name: 'Inbox' }));
    await user.press(await screen.findByRole('button', { name: 'Accept Call the dentist' }));
    taskApi.holdNextList();
    await user.press(screen.getByRole('button', { name: 'Quick capture a task' }));
    const capture = await screen.findByLabelText('Capture a task');
    await user.type(within(capture).getByLabelText('Task title'), 'Buy stamps', {
      submitEditing: true,
    });
    await waitFor(() => expect(screen.queryByLabelText('Capture a task')).toBeNull());
    inboxReviewApi.releaseReview();
    await waitFor(() => expect(inboxReviewApi.requests).toHaveLength(1));
    taskApi.releaseList();

    expect(await screen.findByRole('link', { name: 'Buy stamps' })).toBeOnTheScreen();
    expect(screen.queryByRole('link', { name: 'Call the dentist' })).toBeNull();
  });

  it('asks for a refresh when the server does not confirm a review, and clears the message after it', async () => {
    const taskApi = new TaskApiFake([toListedTask('a', 'Call the dentist')]);
    const inboxReviewApi = new UnconfirmedInboxReviewApiFake(taskApi);
    await openTasks(createAppClientsFake({ taskApi, inboxReviewApi }));
    const user = userEvent.setup();
    const message = 'The server did not confirm the review. Refresh to check whether it was saved.';

    await user.press(await screen.findByRole('button', { name: 'Inbox' }));
    await user.press(await screen.findByRole('button', { name: 'Accept Call the dentist' }));
    expect(await screen.findByText(message)).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Refresh tasks' }));

    expect(await screen.findByRole('link', { name: 'Call the dentist' })).toBeOnTheScreen();
    expect(screen.queryByText(message)).toBeNull();
    expect(taskApi.listSignals).toHaveLength(2);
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
});

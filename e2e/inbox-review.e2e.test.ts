import { createAccount } from './_fixtures/account';
import { readDialogFit, readInboxRowLayout } from './_fixtures/inbox-layout';
import {
  acceptThroughApi,
  createTaskThroughApi,
  deleteTaskThroughApi,
  listTasksThroughApi,
  openAllTasks,
  openInbox,
  toInboxRowParts,
} from './_fixtures/inbox-tasks';
import { createTaskView } from './_fixtures/task-views';
import { expect, test } from './_fixtures/test-with-server';

const laidOut = {
  isRowOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsInsideRow: true,
  arePartsApart: true,
};

const sizes = [
  { width: 393, height: 659 },
  { width: 1280, height: 800 },
];

test.use({ viewport: { width: 393, height: 659 }, timezoneId: 'America/New_York' });

test.describe('inbox review', () => {
  test('captures a task, finds it in the inbox, accepts it, and finds it on the Tasks page', async ({
    page,
  }) => {
    const viewDialog = page.getByRole('dialog', { name: 'Choose a view' });
    const dentist = page.getByRole('listitem').filter({ hasText: 'Call the dentist' });
    await createAccount(page, 'inbox-accept@example.com');

    await page.getByRole('button', { name: 'Quick capture a task' }).click();
    const capture = page.getByRole('dialog', { name: 'Capture a task' });
    await capture.getByLabel('Task title').fill('Call the dentist');
    await capture.getByLabel('Task title').press('Enter');
    await expect(capture).toHaveCount(0);
    await expect(page.getByText('Every task is in the Inbox.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Call the dentist', exact: true })).toHaveCount(0);

    await page.getByRole('button', { name: 'View, All tasks' }).click();
    await expect(viewDialog.getByRole('button', { name: 'Inbox' })).toHaveText('Inbox1');
    await viewDialog.getByRole('button', { name: 'Inbox' }).click();
    await expect(page.getByRole('button', { name: 'View, Inbox' })).toBeVisible();
    await expect(dentist.getByRole('img', { name: 'Inbox' })).toBeVisible();

    await page.getByRole('button', { name: 'Accept Call the dentist' }).click();
    await expect(page.getByText('Your inbox is empty.')).toBeVisible();

    await openAllTasks(page);
    await expect(dentist.getByRole('img', { name: 'Ready' })).toBeVisible();
  });

  test('puts a quick-added task in the Inbox, declines it, and keeps a task another device accepted', async ({
    page,
  }) => {
    await createAccount(page, 'inbox-decline@example.com');
    const sortMail = await createTaskThroughApi(page, 'Sort the mail');

    await page.getByLabel('Task title').fill('Buy a new kettle');
    await page.getByLabel('Task title').press('Enter');
    await expect(page.getByText('Every task is in the Inbox.')).toBeVisible();
    await openInbox(page);
    await page.getByRole('button', { name: 'More actions for Buy a new kettle' }).click();
    await page.getByRole('menuitem', { name: 'Decline' }).click();
    await expect(page.getByRole('link', { name: 'Buy a new kettle', exact: true })).toHaveCount(0);

    await acceptThroughApi(page, sortMail);
    await page.getByRole('button', { name: 'More actions for Sort the mail' }).click();
    await page.getByRole('menuitem', { name: 'Decline' }).click();
    await expect(page.getByText('Your inbox is empty.')).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);

    const tasks = await listTasksThroughApi(page);
    expect(tasks.map(task => [task.title, task.status])).toEqual([
      ['Sort the mail', 'ready'],
      ['Buy a new kettle', 'canceled'],
    ]);
  });

  test('marks a task as a duplicate and opens the existing task from its editor', async ({
    page,
  }) => {
    const duplicateDialog = page.getByRole('dialog', { name: 'Mark as duplicate' });
    await createAccount(page, 'inbox-duplicate@example.com');
    const dentist = await createTaskThroughApi(page, 'Call the dentist', { status: 'ready' });
    await createTaskThroughApi(page, 'Phone the dentist');
    await page.reload();

    await openInbox(page);
    await page.getByRole('button', { name: 'More actions for Phone the dentist' }).click();
    await page.getByRole('menuitem', { name: 'Mark as duplicate' }).click();
    await duplicateDialog.getByLabel('Find a task').fill('dentist');
    await expect(duplicateDialog.getByRole('button', { name: 'Phone the dentist' })).toHaveCount(0);
    await expect.poll(() => readDialogFit(page, duplicateDialog)).toBe(true);
    await duplicateDialog.getByRole('button', { name: 'Call the dentist' }).click();
    await expect(page.getByText('Your inbox is empty.')).toBeVisible();

    await openAllTasks(page);
    await page.getByRole('switch', { name: 'Show Done and Canceled tasks' }).click();
    await page.getByRole('link', { name: 'Phone the dentist', exact: true }).click();
    await expect(page.getByText('Duplicate of Call the dentist')).toBeVisible();
    await page.getByRole('link', { name: 'Call the dentist' }).click();
    await expect(page).toHaveURL(`/tasks/${dentist}`);
  });

  test('snoozes a task until tomorrow, keeps it in a view that asks for Inbox, and brings it back at 09:00', async ({
    page,
  }) => {
    const snoozeDialog = page.getByRole('dialog', { name: 'Snooze until' });
    const passport = page.getByRole('link', { name: 'Renew passport', exact: true });
    await page.clock.install({ time: new Date('2026-12-16T19:30:00.000Z') });
    await createAccount(page, 'inbox-snooze@example.com');
    await createTaskThroughApi(page, 'Renew passport');
    await createTaskView(page, 'Waiting in the inbox', {
      type: 'group',
      match: 'all',
      conditions: [{ type: 'condition', property: 'status', operator: 'is', value: 'inbox' }],
    });
    await page.reload();

    await openInbox(page);
    await page.getByRole('button', { name: 'More actions for Renew passport' }).click();
    await page.getByRole('menuitem', { name: 'Snooze' }).click();
    await expect(snoozeDialog.getByRole('button')).toHaveText([
      '',
      'Later today · 18:00',
      'Tomorrow · 09:00',
      'Next week · December 23, 2026, 09:00',
      'Pick a date and time',
    ]);
    await expect.poll(() => readDialogFit(page, snoozeDialog)).toBe(true);
    await snoozeDialog.getByRole('button', { name: 'Tomorrow · 09:00' }).click();
    await expect(page.getByText('Your inbox is empty.')).toBeVisible();

    await page.getByRole('button', { name: 'View, Inbox' }).click();
    await page.getByRole('button', { name: 'Waiting in the inbox' }).click();
    await expect(passport).toBeVisible();

    await page.clock.setSystemTime(new Date('2026-12-17T14:01:00.000Z'));
    await page.clock.runFor(60_000);
    await openInbox(page);
    await expect(passport).toBeVisible();
  });

  test('fits a short Inbox row, and a long one under an error message, on a phone and a desktop', async ({
    page,
  }) => {
    const title = `Renew the passport before the trip ${'and bring the photos '.repeat(8)}`.trim();
    const short = page.getByRole('listitem').filter({ hasText: 'Call the dentist' });
    const long = page.getByRole('listitem').filter({ hasText: title });
    await createAccount(page, 'inbox-layout@example.com');
    await createTaskThroughApi(page, 'Call the dentist');

    for (const size of sizes) {
      await page.setViewportSize(size);
      await page.reload();
      await openInbox(page);
      await expect
        .poll(() => readInboxRowLayout(page, toInboxRowParts(short, 'Call the dentist')))
        .toEqual(laidOut);
    }

    await createTaskThroughApi(page, title, { due: { date: '2026-12-20', time: '09:30' } });

    for (const size of sizes) {
      const sortMail = await createTaskThroughApi(page, 'Sort the mail');
      await page.setViewportSize(size);
      await page.reload();
      await openInbox(page);
      await deleteTaskThroughApi(page, sortMail);
      await page.getByRole('button', { name: 'Accept Sort the mail' }).click();
      await expect(page.getByText('This task was deleted on another device.')).toBeVisible();
      await expect
        .poll(() => readInboxRowLayout(page, toInboxRowParts(long, title)))
        .toEqual(laidOut);
    }
  });
});

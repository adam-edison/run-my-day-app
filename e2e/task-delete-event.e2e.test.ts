import { fillNewAccount } from './_fixtures/account';
import type { SavedTask } from './_fixtures/saved-task.domain';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('task delete event', () => {
  test('deletes a task with a status, priority, due date, and repeat, and finds each old value in its delete event', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-delete-event@example.com',
      password: 'a-long-test-password',
    };
    const csrf = { 'X-CSRF-Token': 'orpc' };
    const passport = page.getByRole('link', { name: /^Renew passport/ });
    const repeat = {
      type: 'dueDates',
      rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
      ends: { type: 'never' },
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Renew passport');
    await page.getByLabel('Task title').press('Enter');

    await expect(passport).toBeVisible();

    const tasks = await page.request.get('/api/tasks', { headers: csrf });
    const task: SavedTask = (await tasks.json())[0];
    const steps = task.steps.map(({ id, title, estimateSeconds, loopCount, waitForDone }) => ({
      id,
      title,
      estimateSeconds,
      loopCount,
      waitForDone,
    }));
    const update = await page.request.patch('/api/tasks/' + task.id, {
      headers: csrf,
      data: {
        title: 'Renew passport',
        status: 'backlog',
        priority: 'high',
        steps,
        due: { date: '2026-12-18', time: '17:00' },
        repeat,
        editEventId: null,
      },
    });

    expect(update.status()).toBe(200);

    await page.reload();
    await passport.click();
    await page.getByRole('button', { name: 'Delete task' }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();

    await expect(page.getByText('No tasks yet.')).toBeVisible();

    const log = await page.request.get('/api/activity-log', { headers: csrf });
    const events = await log.json();

    expect(events.at(-1)).toEqual({
      id: expect.any(String),
      occurredAt: expect.any(String),
      itemType: 'task',
      itemId: task.id,
      eventType: 'deleted',
      changes: {
        title: { old: 'Renew passport', new: null },
        steps: { old: steps, new: null },
        status: { old: 'backlog', new: null },
        priority: { old: 'high', new: null },
        notes: { old: '', new: null },
        due: { old: { date: '2026-12-18', time: '17:00' }, new: null },
        repeat: { old: repeat, new: null },
      },
    });

    await page
      .getByRole('tablist', { name: 'Areas' })
      .getByRole('tab', { name: 'Progress' })
      .click();

    const deleted = page.getByRole('listitem').filter({ hasText: 'Deleted' });

    await expect(deleted).toContainText('Renew passport');
  });
});

import { fillNewAccount } from './_fixtures/account';
import { historyField, historyRow, openHistoryEntry } from './_fixtures/history';
import type { SavedTask } from './_fixtures/saved-task.domain';
import { expect, test } from './_fixtures/test-with-server';
import { addTask, openPlan, readTaskTitlesThroughApi } from './_fixtures/tasks';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('task archive event', () => {
  test('archives a task with a status, priority, due date, and repeat, keeps each value, and records the archive as a status change', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-archive-event@example.com',
      password: 'a-long-test-password',
    };
    const csrf = { 'X-CSRF-Token': 'orpc' };
    const passport = page.getByRole('link', { name: /^Renew passport/ });
    const repeat = {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'weekly', interval: 1, days: ['friday'] },
      ends: { type: 'never' },
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addTask(page, 'Renew passport');

    await expect(passport).toBeVisible();
    await expect.poll(() => readTaskTitlesThroughApi(page)).toEqual(['Renew passport']);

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
        status: 'inbox',
        priority: 'high',
        steps,
        due: { date: '2026-12-18', time: '17:00', isOptional: false },
        repeat,
        editEventId: null,
      },
    });

    expect(update.status()).toBe(200);

    await page.reload();
    await passport.click();
    await chooseInEditorMenu(page, 'Archive task');
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Status, Archived' })).toBeVisible();
    await expect(page.getByText('Archived, read-only')).toBeVisible();
    await page.getByRole('button', { name: 'Back to tasks', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'All tasks' })).toBeVisible();
    await expect(passport).toHaveCount(0);

    const log = await page.request.get('/api/activity-log', { headers: csrf });
    const events = await log.json();

    expect(events.at(-1)).toEqual({
      id: expect.any(String),
      occurredAt: expect.any(String),
      itemType: 'task',
      itemId: task.id,
      eventType: 'statusChanged',
      changes: { status: { old: 'inbox', new: 'archived' } },
    });

    const saved = await page.request.get('/api/tasks/' + task.id, { headers: csrf });
    expect(await saved.json()).toMatchObject({
      title: 'Renew passport',
      status: 'archived',
      priority: 'high',
      due: { date: '2026-12-18', time: '17:00', isOptional: false },
      repeat,
    });

    await page
      .getByRole('tablist', { name: 'Areas' })
      .getByRole('tab', { name: 'Progress' })
      .click();

    const archived = await openHistoryEntry(page, {
      title: 'Renew passport',
      change: 'Archived',
    });

    await expect(historyField(archived, 'Status')).toContainText('AfterArchived');
    await page.keyboard.press('Escape');
    await expect(historyRow(page, { title: 'Renew passport', change: 'Added' })).toBeVisible();
  });
});

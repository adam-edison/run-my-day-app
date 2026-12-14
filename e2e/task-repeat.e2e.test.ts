import { fillNewAccount } from './_fixtures/account';
import { typeDueDate } from './_fixtures/due';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 1280, height: 600 } });

test.describe('repeating tasks', () => {
  test('completes a weekly task, finds its next due date with its step back at Ready, and undoes the move', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'repeat@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Take out recycling');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Take out recycling', exact: true }).click();
    await typeDueDate(page, '2026-12-14');
    await expect(page.getByText('All changes saved')).toBeVisible();

    const status = await page.evaluate(async () => {
      const id = location.pathname.split('/').pop() ?? '';
      const headers = { 'Content-Type': 'application/json', 'x-csrf-token': 'orpc' };
      const task = await (await fetch(`/api/tasks/${id}`, { headers })).json();
      const repeat = {
        type: 'dueDates',
        rule: { frequency: 'weekly', interval: 1, days: ['monday'] },
        ends: { type: 'never' },
      };
      const steps = task.steps.map(
        (step: { id: string; title: string; estimateSeconds: number }) => ({
          id: step.id,
          title: step.title,
          estimateSeconds: step.estimateSeconds,
        })
      );
      const body = JSON.stringify({ title: task.title, steps, due: task.due, repeat });
      const response = await fetch(`/api/tasks/${id}`, { method: 'PATCH', headers, body });
      return response.status;
    });
    expect(status).toBe(200);
    await page.reload();

    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await page.getByRole('menuitem', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Complete all steps' }).click();

    const dueDate = page.getByLabel('Due date', { exact: true });
    await expect(dueDate).toHaveValue('2026-12-21');
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(
      page.getByRole('checkbox', { name: 'Mark Take out recycling done' })
    ).not.toBeChecked();

    await page.getByRole('button', { name: 'Undo' }).click();

    await expect(dueDate).toHaveValue('2026-12-14');

    await page.reload();

    await expect(dueDate).toHaveValue('2026-12-14');
  });
});

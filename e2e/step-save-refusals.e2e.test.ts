import { createAccount } from './_fixtures/account';
import { changeNextRequest } from './_fixtures/changed-request';
import { rightEdge } from './_fixtures/layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('step save refusals', () => {
  test('keeps the message of a refused step save inside the screen', async ({ page }) => {
    const alert = page.getByRole('alert');
    await createAccount(page, 'step-refusals@example.com');
    await addAndOpenTask(page, 'Clean kitchen');
    await changeNextRequest(page, '**/rpc/tasks/update', body => ({
      ...body,
      json: { ...body.json, steps: [...body.json.steps, ...body.json.steps] },
    }));

    await page.getByLabel('Title', { exact: true }).fill('Clean kitchen now');

    await expect(alert).toBeVisible();
    await expect.poll(() => rightEdge(alert)).toBeLessThanOrEqual(393);
  });
});

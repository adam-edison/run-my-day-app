import { createAccount } from './_fixtures/account';
import { readServerTasks } from './_fixtures/offline';
import { openSignedInAppWithServiceWorker } from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const csrf = { 'X-CSRF-Token': 'orpc' };

test.describe('offline edit of a task archived on another device', () => {
  test('keeps the edit on the device and shows the server refusal on the task once back online', async ({
    page,
    context,
    openOtherDevice,
  }) => {
    const field = page.getByLabel('Task title');
    const editorTitle = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');
    await createAccount(page, 'offline-archived-refusal@example.com');
    await field.fill('Call the bank');
    await field.press('Enter');
    await expect.poll(async () => (await readServerTasks(page)).length).toBe(1);
    await openSignedInAppWithServiceWorker(page);
    await page.reload();
    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toBeVisible();
    await context.setOffline(true);
    await page.getByRole('link', { name: 'Call the bank', exact: true }).click();
    await editorTitle.fill('Call the bank today');
    await page.getByRole('button', { name: 'Back' }).click();
    const [serverTask] = await readServerTasks(page);
    const otherDevice = await openOtherDevice();
    await otherDevice.goto('/tasks');
    const archived = await otherDevice.request.patch('/api/tasks/' + serverTask?.id, {
      headers: csrf,
      data: {
        title: 'Call the bank',
        status: 'archived',
        steps: serverTask?.steps.map(step => ({
          id: step.id,
          title: step.title,
          estimateSeconds: 300,
        })),
        due: null,
        repeat: null,
      },
    });
    expect(archived.status()).toBe(200);

    await context.setOffline(false);

    await expect(
      page.getByRole('link', { name: 'Call the bank today', exact: true })
    ).toBeVisible();
    await page.getByRole('link', { name: 'Call the bank today', exact: true }).click();
    await expect(page.getByRole('alert')).toHaveText(
      'This task was made Done, Canceled, or Archived elsewhere, so it cannot be edited. ' +
        'Your changes are not saved.'
    );
    await expect(editorTitle).toHaveValue('Call the bank today');
    await expect
      .poll(async () =>
        (await readServerTasks(page)).map(({ title, status }) => ({ title, status }))
      )
      .toEqual([{ title: 'Call the bank', status: 'archived' }]);
  });
});

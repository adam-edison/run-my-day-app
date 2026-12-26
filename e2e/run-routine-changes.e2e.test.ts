import { addRoutine, addTask, archiveTask, readTask, startRoutine } from './_fixtures/routine-run';
import { createAccount } from './_fixtures/account';
import { failNextRequest } from './_fixtures/failed-request';
import { expect, test } from './_fixtures/test-with-server';

test.describe('changes during a run', () => {
  test('keeps running when a task is archived elsewhere or a save cannot reach the server, says which step was not saved, and sends the other step later', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await createAccount(page, 'run-routine-changes@example.com');
    const makeBed = await addTask(page, { title: 'Make bed' });
    const shower = await addTask(page, { title: 'Shower' });
    const stretch = await addTask(page, { title: 'Stretch' });
    await addRoutine(page, 'Morning routine', [makeBed, shower, stretch]);

    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();
    await archiveTask(page, makeBed);
    await done.click();

    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await expect(
      page.getByText('“Make bed” was not saved, because its task is Done, Canceled, or Archived.')
    ).toBeVisible();

    await failNextRequest(page, '**/rpc/tasks/markStepDone');
    await done.click();

    await expect(current.getByRole('heading', { name: 'Stretch' })).toBeVisible();
    await expect(page.getByText('“Shower”', { exact: false })).toBeHidden();
    await expect.poll(async () => (await readTask(page, shower)).status).toBe('done');

    await done.click();

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect.poll(async () => (await readTask(page, stretch)).status).toBe('done');
  });
});

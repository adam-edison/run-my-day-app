import { createAccount } from './_fixtures/account';
import { addTabata, openTask, readOutline } from './_fixtures/step-groups';
import { openStep } from './_fixtures/step-list';
import { archiveTask, markFirstStepDone } from './_fixtures/routine-run';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the page of a step', () => {
  test('keeps the page of a step and its new name after a reload, and shows the task after Back in the browser', async ({
    page,
  }) => {
    await createAccount(page, 'step-page-reload@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);

    await openStep(page, 'Set break');
    await page.getByRole('textbox', { name: 'Step name' }).fill('Water break');
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Round x 8: Work, Rest', 'Water break']);
    await page.reload();

    await expect(page.getByRole('textbox', { name: 'Step name' })).toHaveValue('Water break');
    await page.goBack();
    await expect(page.getByRole('form', { name: 'Edit task' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Settings of Water break' })).toBeVisible();
  });

  test('shows a step without fields to edit when it is done, and when its task is archived', async ({
    page,
  }) => {
    const name = page.getByRole('textbox', { name: 'Step name' });
    const waitForDone = page.getByRole('switch', { name: 'Wait for done' });
    await createAccount(page, 'step-page-done@example.com');
    const task = await addTabata(page, 1);
    const [work, rest] = task.steps;
    await page.goto(`/tasks/${task.id}/steps/${work?.id ?? ''}`);
    await expect(name).toHaveValue('Work');

    await markFirstStepDone(page, task);
    await page.reload();
    await expect(page.getByText('Work', { exact: true })).toBeVisible();
    await expect(name).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^(Length|Loops), / })).toHaveCount(0);
    await expect(waitForDone).toBeDisabled();

    await page.goto(`/tasks/${task.id}/steps/${rest?.id ?? ''}`);
    await expect(name).toHaveValue('Rest');
    await archiveTask(page, task);
    await page.reload();
    await expect(page.getByText('Rest', { exact: true })).toBeVisible();
    await expect(name).toHaveCount(0);
    await expect(waitForDone).toBeDisabled();
  });

  test('says that a step is no longer in the task, and goes back to the task', async ({ page }) => {
    await createAccount(page, 'step-page-gone@example.com');
    const task = await addTabata(page, 8);
    await page.goto(`/tasks/${task.id}/steps/5f0c1b8e-3a5d-4f43-9a52-1f5b6a0d7c11`);

    await expect(page.getByText('This step is no longer in the task.')).toBeVisible();
    await page.getByRole('button', { name: 'Back to the task' }).click();
    await expect(page.getByRole('button', { name: 'Settings of Set break' })).toBeVisible();
  });
});

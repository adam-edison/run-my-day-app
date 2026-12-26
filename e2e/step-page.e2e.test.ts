import { createAccount } from './_fixtures/account';
import { addTabata, openTask, readOutline } from './_fixtures/step-groups';
import { openStep } from './_fixtures/step-list';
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
});

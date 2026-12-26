import { createAccount } from './_fixtures/account';
import { bottomEdge } from './_fixtures/layout';
import { expect, test } from './_fixtures/test-with-server';
import { addTask } from './_fixtures/tasks';
import { addToSteps } from './_fixtures/step-list';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('app bar at the bottom of the task editor of the screen', () => {
  test('keeps the bar of the app at the bottom of a phone screen after Undo removes a step and after Done closes the selection bar', async ({
    page,
  }) => {
    const appBar = page.getByRole('tablist', { name: 'Areas' });
    await createAccount(page, 'editor-bar-phone@example.com');
    await addTask(page, 'Clean kitchen');
    await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();
    await addToSteps(page, 'Step');
    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Undo', exact: true }).click();

    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toHaveCount(0);
    await expect.poll(() => bottomEdge(appBar)).toBe(659);

    await chooseInEditorMenu(page, 'Select steps');
    await page
      .getByRole('toolbar', { name: 'Selected steps' })
      .getByRole('button', { name: 'Done', exact: true })
      .click();

    await expect(appBar).toBeVisible();
    await expect.poll(() => bottomEdge(appBar)).toBe(659);
  });
});

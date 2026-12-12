import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task editor bars', () => {
  test('respond to a press at the edge of a button, away from its icon and label', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'edge@example.com', password: 'a-long-test-password' };

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Clean kitchen');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();

    const editorBar = page.getByRole('toolbar', { name: 'Task actions' });
    const editorBox = (await editorBar.boundingBox()) ?? { width: 0, height: 0 };
    await editorBar.click({ position: { x: 30, y: editorBox.height - 3 } });

    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Select steps' }).click();
    const selectionBar = page.getByRole('toolbar', { name: 'Selected steps' });
    const selectionBox = (await selectionBar.boundingBox()) ?? { width: 0, height: 0 };
    await selectionBar.click({
      position: { x: selectionBox.width - 3, y: selectionBox.height - 30 },
    });

    await expect(editorBar).toBeVisible();
  });
});

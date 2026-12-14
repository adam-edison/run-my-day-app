import { fillNewAccount } from './_fixtures/account';
import { bottomEdge, scrollToEndAndMeasureGap } from './_fixtures/layout';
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

  test('sit flush with the bottom of a phone window, below the last step', async ({ page }) => {
    const account = { name: 'Ada', email: 'flush@example.com', password: 'a-long-test-password' };

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByLabel('Task title').fill('Clean kitchen');
    await page.getByLabel('Task title').press('Enter');
    await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();

    const editorBar = page.getByRole('toolbar', { name: 'Task actions' });
    for (let count = 0; count < 8; count += 1) {
      await page.getByRole('button', { name: 'Add step' }).click();
    }
    const lastStep = page
      .getByRole('listitem')
      .filter({ has: page.getByRole('textbox', { name: 'Step 9', exact: true }) });
    await expect(lastStep).toBeVisible();
    await page.mouse.move(195, 300);

    await expect.poll(() => bottomEdge(lastStep)).toBeGreaterThan(844);
    await expect.poll(() => bottomEdge(editorBar)).toBe(844);
    await expect.poll(() => scrollToEndAndMeasureGap(page, lastStep, editorBar)).toBeGreaterThan(0);

    await page.getByRole('button', { name: 'Select steps' }).click();
    const selectionBar = page.getByRole('toolbar', { name: 'Selected steps' });

    await expect.poll(() => bottomEdge(selectionBar)).toBe(844);
  });

  test('clip the app frame, so a phone browser keeps its address bar still while steps scroll', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/sign-in');
    const appFrame = page.locator('#root');

    await expect(appFrame).toHaveCSS('overflow', 'hidden');
  });
});

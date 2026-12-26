import { fillNewAccount } from './_fixtures/account';
import { bottomEdge, scrollToEndAndMeasureGap } from './_fixtures/layout';
import { expect, test } from './_fixtures/test-with-server';
import { addTask, openPlan } from './_fixtures/tasks';
import { addToSteps } from './_fixtures/step-list';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('task editor bars', () => {
  test('respond to a press at the edge of a button, away from its icon and label', async ({
    page,
  }) => {
    const account = { name: 'Ada', email: 'edge@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addTask(page, 'Clean kitchen');
    await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();

    await expect(page.getByRole('navigation', { name: 'Breadcrumbs' })).toBeVisible();
    const more = page.getByRole('button', { name: 'More', exact: true });
    const moreBox = (await more.boundingBox()) ?? { width: 0, height: 0 };
    await more.click({ position: { x: 3, y: moreBox.height - 3 } });
    await page.getByRole('menuitem', { name: 'Select steps' }).click();
    const selectionBar = page.getByRole('toolbar', { name: 'Selected steps' });
    const selectionBox = (await selectionBar.boundingBox()) ?? { width: 0, height: 0 };
    await selectionBar.click({
      position: { x: selectionBox.width - 3, y: selectionBox.height - 30 },
    });

    await expect(selectionBar).toHaveCount(0);
    await expect(page.getByRole('tablist', { name: 'Areas' })).toBeVisible();
  });

  test('sit flush with the bottom of a phone window, below the last step', async ({ page }) => {
    const account = { name: 'Ada', email: 'flush@example.com', password: 'a-long-test-password' };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await openPlan(page);
    await addTask(page, 'Clean kitchen');
    await page.getByRole('link', { name: 'Clean kitchen', exact: true }).click();

    const appBar = page.getByRole('tablist', { name: 'Areas' });
    for (let count = 0; count < 8; count += 1) {
      await addToSteps(page, 'Step', `Shelf ${count + 1}`);
    }
    const lastStep = page
      .getByRole('listitem')
      .filter({ has: page.getByLabel('Step 9', { exact: true }) });
    await expect(lastStep).toBeVisible();
    await page.mouse.move(195, 300);
    await page.mouse.wheel(0, -10000);

    await expect.poll(() => bottomEdge(lastStep)).toBeGreaterThan(659);
    await expect.poll(() => bottomEdge(appBar)).toBe(659);
    await expect.poll(() => scrollToEndAndMeasureGap(page, lastStep, appBar)).toBeGreaterThan(0);

    await chooseInEditorMenu(page, 'Select steps');
    const selectionBar = page.getByRole('toolbar', { name: 'Selected steps' });

    await expect.poll(() => bottomEdge(selectionBar)).toBe(659);
  });

  test('sit in an app frame that clips its overflow', async ({ page }) => {
    await page.goto('/sign-in');
    const appFrame = page.locator('#root');

    await expect(appFrame).toHaveCSS('overflow', 'hidden');
  });
});

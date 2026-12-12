import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task editor bottom bars', () => {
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

    const belowAddStep = await page.getByRole('toolbar', { name: 'Task actions' }).evaluate(bar => {
      const barBox = bar.getBoundingClientRect();
      const button = bar.querySelector('[aria-label="Add step"]');
      const buttonBox = button?.getBoundingClientRect();
      return { x: (buttonBox?.x ?? 0) + (buttonBox?.width ?? 0) / 2, y: barBox.bottom - 3 };
    });
    await page.mouse.click(belowAddStep.x, belowAddStep.y);

    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Select steps' }).click();
    const rightOfDone = await page
      .getByRole('toolbar', { name: 'Selected steps' })
      .evaluate(bar => {
        const barBox = bar.getBoundingClientRect();
        const button = bar.querySelector('[aria-label="Done"]');
        const buttonBox = button?.getBoundingClientRect();
        return { x: barBox.right - 3, y: (buttonBox?.y ?? 0) + (buttonBox?.height ?? 0) / 2 };
      });
    await page.mouse.click(rightOfDone.x, rightOfDone.y);

    await expect(page.getByRole('toolbar', { name: 'Task actions' })).toBeVisible();
  });
});

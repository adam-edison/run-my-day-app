import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('Capture dialog', () => {
  test('shows Capture and the C hint on the header button, refuses a title of spaces, and closes with Escape without adding a task', async ({
    page,
  }) => {
    const capture = page.getByRole('button', { name: 'Quick capture a task' });
    const dialog = page.getByRole('dialog', { name: 'Capture a task' });
    const titleField = dialog.getByLabel('Task title');

    await page.setViewportSize({ width: 1280, height: 800 });
    await createAccount(page, 'capture-dialog@example.com');
    await expect(page.getByText('No tasks yet.')).toBeVisible();

    await expect(capture.getByText('Capture', { exact: true })).toBeVisible();
    await expect(capture.getByText('C', { exact: true })).toBeVisible();

    await capture.click();
    await titleField.fill('   ');
    await titleField.press('Enter');

    await expect(dialog.getByText('Enter a title.')).toBeVisible();
    await expect(dialog).toBeVisible();

    await titleField.fill('Call the dentist');
    await page.keyboard.press('Escape');

    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('No tasks yet.')).toBeVisible();
    await page.reload();
    await expect(page.getByText('No tasks yet.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Call the dentist', exact: true })).toHaveCount(0);
  });
});

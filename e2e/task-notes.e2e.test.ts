import { fillNewAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.describe('task notes', () => {
  test('writes notes with a link and a collapsible section, reloads, finds them formatted, and opens the link in a new tab with Enter', async ({
    page,
    context,
  }) => {
    const account = { name: 'Ada', email: 'notes@example.com', password: 'a-long-test-password' };

    await context.route('https://example.com/**', route => route.fulfill({ body: 'Faucet video' }));
    await page.goto('/create-account');
    await fillNewAccount(page, account);

    await page.getByRole('button', { name: 'Create account' }).click();

    await page.getByLabel('Task title').fill('Fix sink');

    await page.getByLabel('Task title').press('Enter');

    await page.getByRole('link', { name: 'Fix sink', exact: true }).click();

    const notes = page.getByRole('textbox', { name: 'Notes', exact: true });
    await notes.pressSequentially('## Parts');
    await notes.press('Enter');
    await notes.pressSequentially(
      '- [Install video](https://example.com/faucet)\n\n<details>\n' +
        '<summary>Did not work last time</summary>\n\nTape around the pipe\n</details>'
    );

    await expect(page.getByText('Unsaved changes')).toBeVisible();

    await notes.press('ControlOrMeta+Enter');

    const task = page.getByRole('link', { name: 'Fix sink', exact: true });

    await expect(task).toBeVisible();

    await page.reload();
    await task.click();

    const formatted = page.getByLabel('Formatted notes', { exact: true });

    await expect(formatted.getByRole('heading', { name: 'Parts' })).toBeVisible();
    await expect(formatted.getByText('Tape around the pipe')).toHaveCount(0);

    await formatted.getByRole('button', { name: 'Did not work last time' }).click();

    await expect(formatted.getByText('Tape around the pipe')).toBeVisible();

    const popupOpened = page.waitForEvent('popup');
    await formatted.getByRole('link', { name: 'Install video' }).press('Enter');
    const popup = await popupOpened;

    await expect(popup).toHaveURL('https://example.com/faucet');
  });
});

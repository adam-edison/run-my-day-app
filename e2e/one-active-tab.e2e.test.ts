import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('one active tab', () => {
  test('shows only the open in another tab message and Use here in a second tab', async ({
    page,
    context,
  }) => {
    await createAccount(page, 'second-tab@example.com');
    await page.getByLabel('Task title').fill('Call the bank');
    await page.getByLabel('Task title').press('Enter');
    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toBeVisible();

    const secondTab = await context.newPage();
    await secondTab.goto('/tasks');

    await expect(secondTab.getByText('Run My Day is open in another tab.')).toBeVisible();
    await expect(secondTab.getByRole('button', { name: 'Use here' })).toBeVisible();
    await expect(secondTab.getByRole('link', { name: 'Call the bank', exact: true })).toBeHidden();
    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toBeVisible();
  });

  test('moves the app to the second tab with Use here, and the first tab shows the message', async ({
    page,
    context,
  }) => {
    await createAccount(page, 'use-here@example.com');
    await page.getByLabel('Task title').fill('Call the bank');
    await page.getByLabel('Task title').press('Enter');
    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toBeVisible();
    const secondTab = await context.newPage();
    await secondTab.goto('/tasks');

    await secondTab.getByRole('button', { name: 'Use here' }).click();

    await expect(secondTab.getByRole('link', { name: 'Call the bank', exact: true })).toBeVisible();
    await expect(page.getByText('Run My Day is open in another tab.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Call the bank', exact: true })).toBeHidden();

    await secondTab.getByLabel('Task title').fill('Pay rent');
    await secondTab.getByLabel('Task title').press('Enter');
    await expect(secondTab.getByRole('link', { name: 'Pay rent', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Use here' }).click();

    await expect(page.getByRole('link', { name: 'Pay rent', exact: true })).toBeVisible();
    await expect(secondTab.getByText('Run My Day is open in another tab.')).toBeVisible();
  });
});

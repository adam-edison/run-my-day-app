import { chooseFromAccountMenu, createAccount } from './_fixtures/account';
import { isLevelLeftOf } from './_fixtures/app-areas';
import { laidOut, readPartsLayout } from './_fixtures/parts-layout';
import { expect, test } from './_fixtures/test-with-server';
import { addTask } from './_fixtures/tasks';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('app areas', () => {
  test('shows the Areas bar on a phone, hides it in the task editor, brings it back with Back, keeps it in Settings, and removes it after Sign out', async ({
    page,
  }) => {
    const areas = page.getByRole('tablist', { name: 'Areas' });
    const planPages = page.getByRole('tablist', { name: 'Plan pages' });
    const back = page.getByRole('button', { name: 'Back' });
    await createAccount(page, 'app-areas-phone@example.com');
    await addTask(page, 'Water plants');

    await expect(areas.getByRole('tab', { name: 'Plan' })).toBeVisible();
    await expect(planPages).toBeVisible();

    await page.getByRole('link', { name: 'Water plants', exact: true }).click();

    await expect(page.getByRole('toolbar', { name: 'Task actions' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Archive task' })).toBeVisible();
    await expect(areas).toHaveCount(0);
    await expect(planPages).toHaveCount(0);

    await back.click();

    await expect(page).toHaveURL('/tasks');
    await expect(areas).toBeVisible();

    await chooseFromAccountMenu(page, 'Settings');

    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(areas).toBeVisible();

    await back.click();

    await expect(areas).toBeVisible();

    await chooseFromAccountMenu(page, 'Sign out');

    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await expect(areas).toHaveCount(0);
  });

  test('puts the names of the Plan pages and the Account button on one row at phone width', async ({
    page,
  }) => {
    const account = page.getByRole('button', { name: 'Account', exact: true });
    const planPages = page.getByRole('tablist', { name: 'Plan pages' });
    const areas = page.getByRole('tablist', { name: 'Areas' });
    const tabLabels = [
      planPages.getByText('Routines', { exact: true }),
      planPages.getByText('Tasks', { exact: true }),
    ];
    await page.setViewportSize({ width: 393, height: 659 });
    await createAccount(page, 'app-areas-header@example.com');

    await expect(planPages.getByRole('tab')).toHaveText(['Routines', 'Tasks']);
    await expect.poll(() => isLevelLeftOf(planPages, account)).toBe(true);
    await expect.poll(() => readPartsLayout(page, [...tabLabels, account, areas])).toEqual(laidOut);
  });
});

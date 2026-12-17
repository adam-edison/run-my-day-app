import { chooseFromAccountMenu, createAccount } from './_fixtures/account';
import { readPhoneHeaderPlacement } from './_fixtures/app-areas';
import { laidOut, readPartsLayout } from './_fixtures/parts-layout';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

test.describe('app areas', () => {
  test('shows the Areas bar on a phone, hides it in the task editor and Settings, brings it back with Back, and removes it after Sign out', async ({
    page,
  }) => {
    const areas = page.getByRole('tablist', { name: 'Areas' });
    const planPages = page.getByRole('tablist', { name: 'Plan pages' });
    const back = page.getByRole('button', { name: 'Back' });
    await createAccount(page, 'app-areas-phone@example.com');
    await page.getByLabel('Task title').fill('Water plants');
    await page.getByLabel('Task title').press('Enter');

    await expect(areas.getByRole('tab', { name: 'Plan' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Plan', exact: true })).toBeVisible();
    await expect(planPages).toBeVisible();

    await page.getByRole('link', { name: 'Water plants', exact: true }).click();

    await expect(page.getByRole('toolbar', { name: 'Task actions' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Delete task' })).toBeVisible();
    await expect(areas).toHaveCount(0);
    await expect(planPages).toHaveCount(0);

    await back.click();

    await expect(page).toHaveURL('/tasks');
    await expect(areas).toBeVisible();

    await chooseFromAccountMenu(page, 'Settings');

    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(areas).toHaveCount(0);

    await back.click();

    await expect(areas).toBeVisible();

    await chooseFromAccountMenu(page, 'Sign out');

    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await expect(areas).toHaveCount(0);
  });

  test('puts the Plan heading and the Account button on one row above stretched Plan pages tabs on a phone, and fits the header at phone and desktop width', async ({
    page,
  }) => {
    const heading = page.getByRole('heading', { name: 'Plan', exact: true });
    const account = page.getByRole('button', { name: 'Account', exact: true });
    const planPages = page.getByRole('tablist', { name: 'Plan pages' });
    const areas = page.getByRole('tablist', { name: 'Areas' });
    const tabLabels = [
      planPages.getByText('Routines', { exact: true }),
      planPages.getByText('Tasks', { exact: true }),
    ];
    await page.setViewportSize({ width: 393, height: 659 });
    await createAccount(page, 'app-areas-header@example.com');

    await expect(heading).toBeVisible();
    await expect
      .poll(() => readPhoneHeaderPlacement(heading, account, planPages))
      .toEqual({
        isHeadingLeftOfAccountOnOneRow: true,
        areTabsBelowHeaderRow: true,
        areTabsAsWideAsHeaderRow: true,
      });
    await expect
      .poll(() => readPartsLayout(page, [heading, account, ...tabLabels, areas]))
      .toEqual(laidOut);

    await page.setViewportSize({ width: 1280, height: 800 });

    await expect(page.getByText('Run My Day', { exact: true })).toBeVisible();
    await expect(areas.getByRole('tab', { name: 'Plan' })).toHaveAttribute('aria-selected', 'true');
    await expect
      .poll(() =>
        readPartsLayout(page, [
          ...tabLabels,
          page.getByRole('button', { name: 'Quick capture a task' }).getByText('Capture'),
          account,
          areas.getByRole('tab', { name: 'Plan' }),
        ])
      )
      .toEqual(laidOut);
  });

  test('keeps the sidebar on desktop in Settings and the task editor, with Back in both and Delete task in the editor', async ({
    page,
  }) => {
    const areas = page.getByRole('tablist', { name: 'Areas' });
    const back = page.getByRole('button', { name: 'Back' });
    await page.setViewportSize({ width: 1280, height: 800 });
    await createAccount(page, 'app-areas-desktop@example.com');
    await page.getByLabel('Task title').fill('Water plants');
    await page.getByLabel('Task title').press('Enter');

    await chooseFromAccountMenu(page, 'Settings');

    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
    await expect(back).toBeVisible();
    await expect(areas).toBeVisible();

    await back.click();
    await page.getByRole('link', { name: 'Water plants', exact: true }).click();

    await expect(back).toBeVisible();
    await expect(page.getByRole('button', { name: 'Delete task' })).toBeVisible();
    await expect(page.getByRole('tablist', { name: 'Plan pages' })).toHaveCount(0);
    await expect(areas).toBeVisible();
  });
});

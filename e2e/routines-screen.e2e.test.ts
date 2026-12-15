import { fillNewAccount } from './_fixtures/account';
import { readRoutineListLayout } from './_fixtures/layout';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('routines screen', () => {
  test('adds routines from the Plan tab, keeps them after a reload, and fits at desktop and phone sizes with a long name and a name error', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'routines-screen@example.com',
      password: 'a-long-test-password',
    };
    const longPart = 'before the early train on the days with a gym class and a long meeting';
    const longName = `Morning routine ${longPart}`;
    const field = page.getByLabel('Routine name');
    const tabs = page.getByRole('tablist', { name: 'Plan pages' });
    const list = page.getByRole('list', { name: 'Routines' });
    const parts = {
      form: page.getByRole('form', { name: 'Add a routine' }),
      rows: list.getByRole('listitem'),
    };
    const laidOut = {
      isPageInsideScreenWidth: true,
      areRowsInsideScreenWidth: true,
      areTextsInsideRows: true,
      arePartsApart: true,
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();

    await expect(tabs.getByRole('tab').first()).toHaveText('Routines');
    await expect(tabs.getByRole('tab')).toHaveCount(2);
    await tabs.getByRole('tab', { name: 'Routines' }).click();

    await expect(page).toHaveURL('/routines');
    await expect(page.getByText('No routines yet.')).toBeVisible();
    await expect(tabs.getByRole('tab', { name: 'Routines 0' })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    await field.fill('   ');
    await field.press('Enter');

    await expect(page.getByText('Enter a name.')).toBeVisible();
    await expect(page.getByText('No routines yet.')).toBeVisible();

    await field.fill('Morning routine');
    await field.press('Enter');

    await expect(list.getByText('Morning routine', { exact: true })).toBeVisible();
    await expect(list.getByText('0 tasks · 0 steps · 0 min')).toBeVisible();
    await expect(field).toHaveValue('');
    await expect(tabs.getByRole('tab', { name: 'Routines 1' })).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);
    await page.setViewportSize({ width: 393, height: 659 });
    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);

    await field.fill(longName);
    await field.press('Enter');
    await expect(list.getByText(longName, { exact: true })).toBeVisible();

    await page.reload();

    await expect(list.getByRole('listitem')).toHaveCount(2);
    await expect(list.getByText('Morning routine', { exact: true })).toBeVisible();
    await expect(list.getByText(longName, { exact: true })).toBeVisible();

    await field.fill(' ');
    await field.press('Enter');
    await expect(page.getByText('Enter a name.')).toBeVisible();

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);
    await page.setViewportSize({ width: 393, height: 659 });
    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);
  });
});

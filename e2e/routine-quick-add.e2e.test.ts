import { fillNewAccount, fillSignIn } from './_fixtures/account';
import { readRoutineListLayout } from './_fixtures/layout';
import { readQuickAddBoxLayout } from './_fixtures/quick-add';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const csrf = { 'X-CSRF-Token': 'orpc' };

const boxLaidOut = {
  isFormOnScreen: true,
  arePartsInsideForm: true,
  arePartsApart: true,
  isCloseInTitleRow: true,
  isSendAtEnd: true,
  isTitleAboveChips: true,
  isPageInsideScreenWidth: true,
};

const listLaidOut = {
  isPageInsideScreenWidth: true,
  areRowsInsideScreenWidth: true,
  areTextsInsideRows: true,
  arePartsApart: true,
};

const sizes = [
  { width: 1280, height: 800 },
  { width: 393, height: 659 },
];

test.describe('Routine quick add', () => {
  test('adds routines with Add routine and Enter, keeps the name field focused, clears it with Clear, and fits desktop and phone screens', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'routine-quick-add@example.com',
      password: 'a-long-test-password',
    };
    const longPart = 'before the early train on the days with a gym class and a meeting';
    const longName = `Morning routine ${longPart}`;
    const form = page.getByRole('form', { name: 'Add a routine' });
    const field = form.getByLabel('Routine name');
    const add = form.getByRole('button', { name: 'Add routine' });
    const list = page.getByRole('list', { name: 'Routines' });
    const names = { field: 'Routine name', add: 'Add routine' };
    const listParts = { form, rows: list.getByRole('listitem') };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByRole('tablist', { name: 'Plan pages' }).getByRole('tab').first().click();

    await expect(page.getByText('No routines yet.')).toBeVisible();
    await expect(field).toHaveAttribute('placeholder', 'Type here to create a routine');
    await expect(add).toBeDisabled();
    await expect(form.getByRole('button', { name: 'Clear' })).toBeVisible();
    await expect(
      form.getByRole('button', { name: /^(Status|Date|Repeat|More properties)/ })
    ).toHaveCount(0);

    for (const size of sizes) {
      await page.setViewportSize(size);
      await expect.poll(() => readQuickAddBoxLayout(page, form, names)).toEqual(boxLaidOut);
    }

    await field.fill('Morning routine');
    await expect(add).toBeEnabled();
    await add.click();

    await expect(list.getByText('Morning routine', { exact: true })).toBeVisible();
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();
    await expect(add).toBeDisabled();
    await expect(page.getByRole('tab', { name: 'Routines 1' })).toHaveAttribute(
      'aria-selected',
      'true'
    );

    await page.keyboard.type('Evening wind-down');
    await page.keyboard.press('Enter');

    await expect(list.getByText('Evening wind-down', { exact: true })).toBeVisible();
    await expect(field).toHaveValue('');
    await expect(field).toBeFocused();

    await field.fill('Weekly review');
    await form.getByRole('button', { name: 'Clear' }).click();

    await expect(field).toHaveValue('');
    await expect(list.getByRole('listitem')).toHaveCount(2);
    await expect(list.getByText('Weekly review', { exact: true })).toHaveCount(0);

    await field.fill(' ');
    await field.press('Enter');
    await expect(form.getByText('Enter a name.')).toBeVisible();
    await form.getByRole('button', { name: 'Clear' }).click();
    await expect(form.getByText('Enter a name.')).toHaveCount(0);

    await field.fill(longName);
    await field.press('Enter');
    await expect(list.getByText(longName, { exact: true })).toBeVisible();

    await field.fill(' ');
    await field.press('Enter');
    await expect(form.getByText('Enter a name.')).toBeVisible();

    for (const size of sizes) {
      await page.setViewportSize(size);
      await expect.poll(() => readQuickAddBoxLayout(page, form, names)).toEqual(boxLaidOut);
      await expect.poll(() => readRoutineListLayout(page, listParts)).toEqual(listLaidOut);
    }

    await page.reload();

    await expect(list.getByRole('listitem')).toHaveCount(3);
    await expect(list.getByText(longName, { exact: true })).toBeVisible();
  });

  test('saves the routine on the device through an expired session, and sends it once after signing in', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Ada',
      email: 'routine-quick-add-expiry@example.com',
      password: 'a-long-test-password',
    };
    const form = page.getByRole('form', { name: 'Add a routine' });
    const field = form.getByLabel('Routine name');
    const list = page.getByRole('list', { name: 'Routines' });

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await page.getByRole('tablist', { name: 'Plan pages' }).getByRole('tab').first().click();
    await expect(page.getByText('No routines yet.')).toBeVisible();

    await field.fill('Weekly review');
    await context.clearCookies();
    await field.press('Enter');
    await expect(page).toHaveURL('/sign-in');
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page).toHaveURL('/routines');
    await expect(list.getByText('Weekly review', { exact: true })).toHaveCount(1);
    await expect(field).toHaveValue('');
    await expect
      .poll(async () => {
        const response = await page.request.get('/api/routines', { headers: csrf });
        const routines: { name: string }[] = await response.json();
        return routines.map(routine => routine.name);
      })
      .toEqual(['Weekly review']);
  });
});

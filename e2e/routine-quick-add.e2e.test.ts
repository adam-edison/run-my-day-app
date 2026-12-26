import { createAccount, fillSignIn } from './_fixtures/account';
import { readQuickAddBoxLayout } from './_fixtures/quick-add';
import { openRoutineAddWindow } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

const csrf = { 'X-CSRF-Token': 'orpc' };

const windowLaidOut = {
  isFormOnScreen: true,
  arePartsInsideForm: true,
  arePartsApart: true,
  isCloseInTitleRow: true,
  isSendAtEnd: true,
  isTitleAboveChips: true,
  isPageInsideScreenWidth: true,
};

test.describe('adding a routine from the add window', () => {
  test('offers Task and Routine on every page, and shows no task choices for a routine', async ({
    page,
  }) => {
    await createAccount(page, 'routine-add-window-pages@example.com');
    await expect(page.getByText('No tasks yet.')).toBeVisible();

    for (const path of ['/tasks', '/routines', '/history', '/library']) {
      await page.goto(path);
      await page.getByRole('button', { name: 'Add', exact: true }).click();
      const kinds = page.getByRole('tablist', { name: 'What to add' }).getByRole('tab');
      await expect(kinds).toHaveText(['Task', 'Routine']);
      await expect(kinds.first()).toHaveAttribute('aria-selected', 'true');
      await page.keyboard.press('Escape');
    }

    const dialog = await openRoutineAddWindow(page);
    await expect(
      dialog.getByRole('button', { name: /^(Status|Date|Repeat|Priority|More)/ })
    ).toHaveCount(0);
  });

  test('keeps the name after a press outside, fits with its longest message, and opens the editor with the pencil', async ({
    page,
  }) => {
    const names = { field: 'Routine name', add: 'Add routine' };
    await createAccount(page, 'routine-add-window@example.com');
    await page.goto('/routines');
    await page.getByRole('button', { name: 'Add a routine' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add a routine' });
    await expect(dialog.getByLabel('Routine name')).toBeFocused();
    await expect(dialog.getByRole('button', { name: 'Add routine' })).toBeDisabled();
    await expect.poll(() => readQuickAddBoxLayout(page, dialog, names)).toEqual(windowLaidOut);

    await page.keyboard.type(' ');
    await page.keyboard.press('Enter');
    await expect(dialog.getByText('Enter a name.')).toBeVisible();
    await expect.poll(() => readQuickAddBoxLayout(page, dialog, names)).toEqual(windowLaidOut);

    await dialog.getByLabel('Routine name').fill('Morning routine');
    await page.mouse.click(200, 600);
    await expect(dialog).toBeHidden();
    await openRoutineAddWindow(page);
    await expect(dialog.getByLabel('Routine name')).toHaveValue('Morning routine');

    await dialog.getByRole('button', { name: 'Add and open the editor' }).click();

    await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Morning routine');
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
    const list = page.getByRole('list', { name: 'Routines' });
    await createAccount(page, account.email);
    await page.goto('/routines');
    await expect(page.getByText('No routines yet.')).toBeVisible();

    const dialog = await openRoutineAddWindow(page);
    await dialog.getByLabel('Routine name').fill('Weekly review');
    await context.clearCookies();
    await dialog.getByLabel('Routine name').press('Enter');
    await expect(page).toHaveURL('/sign-in');
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(page).toHaveURL('/routines');
    await expect(list.getByRole('link')).toHaveText(['Weekly review']);
    await expect
      .poll(async () => {
        const response = await page.request.get('/api/routines', { headers: csrf });
        const routines: { name: string }[] = await response.json();
        return routines.map(routine => routine.name);
      })
      .toEqual(['Weekly review']);
  });
});

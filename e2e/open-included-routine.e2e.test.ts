import { addRoutineThroughApi, addTaskThroughApi, openAddPicker } from './_fixtures/routines';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('open an included routine', () => {
  test('opens the included routine by click and by keyboard, and Back returns to the outer routine with its change', async ({
    page,
  }) => {
    const name = page.getByLabel('Name', { exact: true }).filter({ visible: true });
    const field = page.getByRole('combobox', { name: 'Task or routine' }).filter({ visible: true });
    const row = page.getByRole('link', {
      name: 'Cleaning routine, Included routine · 2 steps · 10 min',
    });
    await createAccount(page, 'open-included-click@example.com');
    const wipe = await addTaskThroughApi(page, 'Wipe counter', 300);
    const cleaning = await addRoutineThroughApi(page, 'Cleaning routine', [{ taskId: wipe }]);
    await addRoutineThroughApi(page, 'Morning routine', [{ routineId: cleaning }]);
    await page.goto('/routines');
    await page.getByRole('link', { name: 'Morning routine' }).click();
    await expect(name).toHaveValue('Morning routine');

    await page
      .getByRole('link', { name: 'Cleaning routine, Included routine · 1 step · 5 min' })
      .click();

    await expect(page).toHaveURL(new RegExp(`/routines/${cleaning}\\?trail=\\w`));
    await expect(name).toHaveValue('Cleaning routine');
    await expect(page.getByText('Wipe counter', { exact: true })).toBeVisible();
    await openAddPicker(page);
    await field.fill('Sweep floor');
    await field.press('Enter');
    await expect(field).toHaveValue('');
    await page.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByText('All changes saved').filter({ visible: true })).toBeVisible();

    await page.getByRole('button', { name: 'Back to routines' }).click();

    await expect(name).toHaveValue('Morning routine');
    await expect(row).toBeVisible();

    await row.focus();
    await page.keyboard.press('Enter');

    await expect(name).toHaveValue('Cleaning routine');

    await page.goBack();

    await expect(name).toHaveValue('Morning routine');
  });

  test('does not open the included routine while rows are being selected', async ({ page }) => {
    const name = page.getByLabel('Name', { exact: true }).filter({ visible: true });
    await createAccount(page, 'open-included-select@example.com');
    const cleaning = await addRoutineThroughApi(page, 'Cleaning routine', []);
    const morning = await addRoutineThroughApi(page, 'Morning routine', [{ routineId: cleaning }]);
    await page.goto(`/routines/${morning}`);
    await page.getByRole('button', { name: 'Select tasks and routines' }).click();

    await page.getByText('Cleaning routine', { exact: true }).click();

    await expect(page).toHaveURL(new RegExp(`/routines/${morning}$`));
    await expect(name).toHaveValue('Morning routine');
  });
});

test.describe('open an included routine by touch', () => {
  test.use({ hasTouch: true });

  test('opens the included routine with a tap, and Back returns to the outer routine', async ({
    page,
  }) => {
    const name = page.getByLabel('Name', { exact: true }).filter({ visible: true });
    await createAccount(page, 'open-included-touch@example.com');
    const cleaning = await addRoutineThroughApi(page, 'Cleaning routine', []);
    const morning = await addRoutineThroughApi(page, 'Morning routine', [{ routineId: cleaning }]);
    await page.goto(`/routines/${morning}`);

    await page
      .getByRole('link', { name: 'Cleaning routine, Included routine · 0 steps · 0 min' })
      .tap();

    await expect(page).toHaveURL(new RegExp(`/routines/${cleaning}\\?trail=\\w`));
    await expect(name).toHaveValue('Cleaning routine');

    await page.getByRole('button', { name: 'Back to routines' }).tap();

    await expect(name).toHaveValue('Morning routine');
  });
});

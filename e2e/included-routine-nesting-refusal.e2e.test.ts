import { hasNoOverlaps, isEachInside, isPageInsideScreenWidth } from './_fixtures/boxes';
import { readRoutineListLayout } from './_fixtures/layout';
import { addRoutineThroughApi, openAddPicker, removeEntry } from './_fixtures/routines';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const laidOut = {
  isPageInsideScreenWidth: true,
  areRowsInsideScreenWidth: true,
  areTextsInsideRows: true,
  arePartsApart: true,
};

test.describe('included routine nesting refusal', () => {
  test('refuses a routine inside an included routine, and an included routine that holds one, until each is removed', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const matches = page.getByRole('listbox', { name: 'Matching tasks and routines' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const refusal = page.getByText('An included routine cannot include another routine', {
      exact: true,
    });
    const parts = {
      form: page.getByRole('button', { name: 'Add a task or routine' }),
      rows: entries.getByRole('listitem'),
    };
    await createAccount(page, 'routine-inside-deep@example.com');
    await addRoutineThroughApi(page, 'Kitchen routine', []);
    const cleaning = await addRoutineThroughApi(page, 'Cleaning routine', []);
    await addRoutineThroughApi(page, 'Morning routine', [{ routineId: cleaning }]);
    const day = await addRoutineThroughApi(page, 'Day routine', []);
    await page.goto('/routines/' + cleaning);

    await openAddPicker(page);
    await field.fill('Kitchen');
    await page.getByRole('option', { name: 'Add Kitchen routine' }).click();

    await expect(refusal).toBeVisible();
    await expect(entries.getByRole('listitem')).toHaveText([/Kitchen routine/]);
    await expect(page.getByText('All changes saved')).toBeHidden();
    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);
    await expect
      .poll(async () => hasNoOverlaps([await matches.boundingBox(), await refusal.boundingBox()]))
      .toBe(true);
    await page.getByRole('button', { name: 'Close' }).click();

    await removeEntry(page, 'Kitchen routine');

    await expect(refusal).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.goto('/routines/' + day);
    await openAddPicker(page);
    await field.fill('Morning');
    await page.getByRole('option', { name: 'Add Morning routine' }).click();

    await expect(refusal).toBeVisible();
    await expect(entries.getByRole('listitem')).toHaveText([/Morning routine/]);
    await expect(page.getByText('All changes saved')).toBeHidden();
    await page.getByRole('button', { name: 'Close' }).click();

    await removeEntry(page, 'Morning routine');

    await expect(refusal).toBeHidden();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.reload();
    await expect(page.getByText('No tasks or routines yet.')).toBeVisible();
  });

  test('fits long routine names and the nesting refusal at phone size', async ({ page }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const matches = page.getByRole('listbox', { name: 'Matching tasks and routines' });
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const longPart = 'on gym days with a long meeting and the early train to the city';
    const refusal = page.getByText('An included routine cannot include another routine', {
      exact: true,
    });
    const parts = {
      form: page.getByRole('button', { name: 'Add a task or routine' }),
      rows: entries.getByRole('listitem'),
    };
    await createAccount(page, 'routine-inside-deep-fit@example.com');
    await addRoutineThroughApi(page, `Kitchen routine ${longPart}`, []);
    const cleaning = await addRoutineThroughApi(page, `Cleaning routine ${longPart}`, []);
    await addRoutineThroughApi(page, `Morning routine ${longPart}`, [{ routineId: cleaning }]);
    await page.goto('/routines/' + cleaning);

    await openAddPicker(page);
    await field.fill('Kitchen');
    await page.getByRole('option', { name: `Add Kitchen routine ${longPart}` }).click();

    await expect(refusal).toBeVisible();
    await expect.poll(() => readRoutineListLayout(page, parts)).toEqual(laidOut);
    await expect.poll(() => isPageInsideScreenWidth(page)).toBe(true);
    await expect.poll(() => isEachInside(matches.getByRole('option'), matches)).toBe(true);
    await expect
      .poll(async () => hasNoOverlaps([await matches.boundingBox(), await refusal.boundingBox()]))
      .toBe(true);
  });
});

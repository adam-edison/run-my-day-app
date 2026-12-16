import { isAbove, isInsideScreen } from './_fixtures/boxes';
import { addRoutineThroughApi } from './_fixtures/routines';
import { createAccount } from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 }, hasTouch: true });

test.describe('routine matches above the bar', () => {
  test('scrolls each highlighted match into view above the bar with the arrow keys, and adds the fifth with Enter', async ({
    page,
  }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const options = page
      .getByRole('listbox', { name: 'Matching tasks and routines' })
      .getByRole('option');
    const bar = page.getByRole('toolbar', { name: 'Routine actions' });
    await createAccount(page, 'routine-matches-keyboard@example.com');
    const open = await addRoutineThroughApi(page, 'Kitchen cleaning', []);
    for (const name of ['Extra 1', 'Extra 2', 'Extra 3', 'Extra 4', 'Extra 5']) {
      await addRoutineThroughApi(page, name, []);
    }
    await page.goto(`/routines/${open}`);
    await field.fill('Extra');
    await expect(options).toHaveCount(5);

    for (const index of [0, 1, 2, 3, 4]) {
      await field.press('ArrowDown');
      await expect(options.nth(index)).toHaveAttribute('aria-selected', 'true');
      await expect.poll(() => isAbove(options.nth(index), bar)).toBe(true);
      await expect.poll(() => isInsideScreen(page, options.nth(index))).toBe(true);
    }
    await field.press('Enter');

    await expect(
      page.getByRole('list', { name: 'Tasks and routines in this routine' }).getByText('Extra 5')
    ).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  test('scrolls the fifth match above the bar and adds it with a tap', async ({ page }) => {
    const field = page.getByRole('combobox', { name: 'Task or routine' });
    const options = page
      .getByRole('listbox', { name: 'Matching tasks and routines' })
      .getByRole('option');
    const bar = page.getByRole('toolbar', { name: 'Routine actions' });
    await createAccount(page, 'routine-matches-touch@example.com');
    const open = await addRoutineThroughApi(page, 'Kitchen cleaning', []);
    for (const name of ['Extra 1', 'Extra 2', 'Extra 3', 'Extra 4', 'Extra 5']) {
      await addRoutineThroughApi(page, name, []);
    }
    await page.goto(`/routines/${open}`);
    await field.fill('Extra');
    await expect(options).toHaveCount(5);
    await page.mouse.wheel(0, 5000);

    await expect.poll(() => isAbove(options.last(), bar)).toBe(true);
    await expect.poll(() => isInsideScreen(page, options.last())).toBe(true);

    await options.last().tap();

    await expect(
      page.getByRole('list', { name: 'Tasks and routines in this routine' }).getByText('Extra 5')
    ).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
  });
});

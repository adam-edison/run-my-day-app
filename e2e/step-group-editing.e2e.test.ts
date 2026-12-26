import { createAccount } from './_fixtures/account';
import { addTabata, dragRow, openTask, readOutline } from './_fixtures/step-groups';
import { readStepTitles } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { moveRow } from './_fixtures/step-list';

test.describe('dragging step groups and changing them with the keyboard', () => {
  test('drags a step into a group, drags it out again, and drags the whole group', async ({
    page,
  }) => {
    await createAccount(page, 'group-move@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);
    await page.getByRole('button', { name: 'Expand Round' }).click();

    await dragRow(page, { name: 'Set break', to: 'Rest', offset: 0 });
    await expect.poll(() => readOutline(page, task)).toEqual(['Round x 8: Work, Set break, Rest']);
    await expect(page.getByText('3 steps, 12 min', { exact: true })).toBeVisible();

    await dragRow(page, { name: 'Set break', to: 'Round', offset: -20 });
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Set break', 'Round x 8: Work, Rest']);

    await dragRow(page, { name: 'Round', to: 'Set break', offset: -50 });
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Round x 8: Work, Rest', 'Set break']);
  });

  test('moves, collapses, and opens a group with the keyboard alone', async ({ page }) => {
    await createAccount(page, 'group-keyboard@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);

    await page.getByRole('button', { name: 'Expand Round' }).focus();
    await page.keyboard.press('Enter');
    await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Work', 'Rest', 'Set break']);
    await page.keyboard.press('Enter');
    await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Set break']);

    await moveRow(page, 'Round', 'down');
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Set break', 'Round x 8: Work, Rest']);
  });
});

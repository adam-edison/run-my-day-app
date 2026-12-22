import { createAccount } from './_fixtures/account';
import { isBoxAbove } from './_fixtures/boxes';
import { addTask } from './_fixtures/routine-run';
import { dragRow, openTask } from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('the task title edited in place', () => {
  test('edits the title in place on one line with undo and redo, keeps the focus when Enter accepts a composed word, shows the error of an empty title under the save line, and shows the same step total in the row and the editor after a drag', async ({
    page,
  }) => {
    const title = page.getByLabel('Title', { exact: true });
    const saved = page.getByText('All changes saved');
    const row = page.getByRole('link', { name: 'Water the plants', exact: true });
    await createAccount(page, 'detail-rows-title@example.com');
    const task = await addTask(page, {
      title: 'Water plants',
      steps: [
        { title: 'Fill the can', estimateSeconds: 300 },
        { title: 'Water each pot', estimateSeconds: 600, loopCount: 3 },
      ],
    });
    await openTask(page, task);

    await title.fill('Water\nthe plants');
    await expect(title).toHaveValue('Water the plants');
    await title.focus();
    await title.dispatchEvent('keydown', { key: 'Enter', isComposing: true });
    await expect(title).toBeFocused();
    await title.press('Enter');
    await expect(title).not.toBeFocused();
    await expect(title).toHaveValue('Water the plants');
    await expect(saved).toBeVisible();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(title).toHaveValue('Water plants');
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect(title).toHaveValue('Water the plants');
    await expect(page.getByRole('heading', { name: 'Water the plants' })).toHaveCount(1);

    await title.fill('');
    const saveLine = page.getByText('Not saved. Fix the errors below to save.');
    const titleError = page.getByText('Enter a title.', { exact: true });
    await expect(titleError).toBeVisible();
    await expect(title).toHaveAccessibleDescription('Enter a title.');
    expect(isBoxAbove(await saveLine.boundingBox(), await titleError.boundingBox())).toBe(true);
    await title.fill('Water the plants');
    await expect(saved).toBeVisible();

    await dragRow(page, { name: 'Water each pot', to: 'Fill the can', offset: -20 });
    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue(
      'Water each pot'
    );
    await expect(page.getByText('2 steps · 35 min', { exact: true })).toBeVisible();
    await expect(saved).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();
    await expect(row.getByText('2 steps · 35 min', { exact: true })).toBeVisible();
  });
});

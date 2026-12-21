import { addAndOpenTask, readStepTitles } from './_fixtures/tasks';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('step groups', () => {
  test('groups two steps, loops the group, and finds it collapsed after a reload', async ({
    page,
  }) => {
    await createAccount(page, 'step-groups@example.com');
    await addAndOpenTask(page, 'Work');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Rest');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 3', exact: true }).fill('Set break');
    await expect(page.getByText('All changes saved')).toBeVisible();

    const bar = page.getByRole('toolbar', { name: 'Task actions' });
    await expect(bar.getByRole('button', { name: 'Add group' })).toBeVisible();
    const box = await bar.getByRole('button', { name: 'Select steps' }).boundingBox();
    expect((box?.x ?? 0) + (box?.width ?? 9999)).toBeLessThanOrEqual(393);

    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select Work' }).click();
    await page.getByRole('checkbox', { name: 'Select Rest' }).click();
    await page.getByRole('button', { name: 'Group selected steps' }).click();
    await expect(page.getByRole('textbox', { name: 'Group name' })).toHaveValue('Group 1');
    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await page.getByRole('textbox', { name: 'Group name' }).fill('Round');
    await page.getByRole('button', { name: 'Change the loop count of Round, 1 loop' }).click();
    await page.getByRole('button', { name: '8' }).click();
    await page.getByRole('button', { name: 'OK' }).click();
    await expect(page.getByText('× 8')).toBeVisible();
    await expect(page.getByText('3 steps · 1 h 25 min', { exact: true })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();
    await expect(page.getByRole('textbox', { name: 'Group name' })).toHaveValue('Round');
    await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Set break']);
    await page.getByRole('button', { name: 'Expand Round' }).click();
    await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Work', 'Rest', 'Set break']);
    await expect(page.getByText('3 steps · 1 h 25 min', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select group Round' }).click();
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await expect(page.getByText('Delete the group "Round" and its 2 steps?')).toBeVisible();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect.poll(() => readStepTitles(page)).toEqual(['Set break']);
  });
});

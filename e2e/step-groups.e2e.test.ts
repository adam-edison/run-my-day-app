import { addAndOpenTask, readStepTitles } from './_fixtures/tasks';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';
import { addToSteps, openStep } from './_fixtures/step-list';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('step groups', () => {
  test('groups two steps, loops the group, and finds it collapsed after a reload', async ({
    page,
  }) => {
    await createAccount(page, 'step-groups@example.com');
    await addAndOpenTask(page, 'Work');
    await addToSteps(page, 'Step');
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Rest');
    await addToSteps(page, 'Step');
    await page.getByRole('textbox', { name: 'Step 3', exact: true }).fill('Set break');
    await expect(page.getByText('All changes saved')).toBeVisible();

    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select Work' }).click();
    await page.getByRole('checkbox', { name: 'Select Rest' }).click();
    await page.getByRole('button', { name: 'Group selected steps' }).click();
    await expect(page.getByLabel('Group name', { exact: true })).toHaveText('Group 1');
    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await page.getByRole('textbox', { name: 'Group name' }).fill('Round');
    await openStep(page, 'Round');
    await page.getByRole('button', { name: 'Change the loop count of Round, 1 loop' }).click();
    await page.getByRole('button', { name: '8' }).click();
    await page.getByRole('button', { name: 'OK' }).click();
    await expect(page.getByRole('img', { name: 'Loops: 8' })).toBeVisible();
    await expect(page.getByText('3 steps, 1 h 25 min', { exact: true })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();
    await expect(page.getByRole('textbox', { name: 'Group name' })).toHaveValue('Round');
    await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Set break']);
    await page.getByRole('button', { name: 'Expand Round' }).click();
    await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Work', 'Rest', 'Set break']);
    await expect(page.getByText('3 steps, 1 h 25 min', { exact: true })).toBeVisible();

    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select group Round' }).click();
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await expect(page.getByText('Delete the group "Round" and its 2 steps?')).toBeVisible();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect.poll(() => readStepTitles(page)).toEqual(['Set break']);
  });
});

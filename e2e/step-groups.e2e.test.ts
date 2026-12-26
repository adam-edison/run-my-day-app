import { addAndOpenTask, readStepTitles } from './_fixtures/tasks';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';
import { addToSteps, renameItem, setLoops } from './_fixtures/step-list';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('step groups', () => {
  test('groups two steps, loops the group, and finds it collapsed after a reload', async ({
    page,
  }) => {
    await createAccount(page, 'step-groups@example.com');
    await addAndOpenTask(page, 'Work');
    await addToSteps(page, 'Step', 'Rest');
    await addToSteps(page, 'Step', 'Set break');
    await expect(page.getByText('All changes saved')).toBeVisible();

    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select Work' }).click();
    await page.getByRole('checkbox', { name: 'Select Rest' }).click();
    await page.getByRole('button', { name: 'Group selected steps' }).click();
    await expect(page.getByLabel('Group name', { exact: true })).toHaveText('Group 1');
    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await renameItem(page, 'Group 1', 'Round');
    await setLoops(page, { name: 'Round', to: 8 });
    await expect(page.getByRole('img', { name: 'Loops: 8' })).toBeVisible();
    await expect(page.getByText('3 steps, 1 h 25 min', { exact: true })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();

    await page.reload();
    await expect(page.getByLabel('Group name', { exact: true })).toHaveText('Round');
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

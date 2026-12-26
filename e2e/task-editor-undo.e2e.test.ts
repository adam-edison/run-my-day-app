import { createAccount } from './_fixtures/account';
import { addAndOpenTask, readStepTitles } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { focusAtEnd } from './_fixtures/caret';
import { addToSteps } from './_fixtures/step-list';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('undo and redo in the task editor', () => {
  test('undoes one burst of typing at once, undoes a burst after a pause on its own, clears Redo on a new change, and clears both after leaving', async ({
    page,
  }) => {
    const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');
    const undo = page.getByRole('button', { name: 'Undo', exact: true });
    const redo = page.getByRole('button', { name: 'Redo', exact: true });
    const saved = page.getByText('All changes saved');
    await createAccount(page, 'editor-undo-typing@example.com');
    await addAndOpenTask(page, 'Call');

    await expect(undo).toBeDisabled();
    await expect(redo).toBeDisabled();

    await focusAtEnd(title);
    await title.pressSequentially(' the');
    await expect(saved).toBeVisible();
    await title.pressSequentially(' bank');
    await expect(title).toHaveValue('Call the bank');

    await undo.click();
    await expect(title).toHaveValue('Call the');
    await undo.click();
    await expect(title).toHaveValue('Call');
    await expect(undo).toBeDisabled();
    await expect(saved).toBeVisible();

    await redo.click();
    await expect(title).toHaveValue('Call the');
    await expect(redo).toBeEnabled();

    await focusAtEnd(title);
    await title.pressSequentially(' office');
    await expect(title).toHaveValue('Call the office');
    await expect(redo).toBeDisabled();
    await expect(saved).toBeVisible();

    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('link', { name: 'Call the office', exact: true }).click();
    await expect(title).toHaveValue('Call the office');
    await expect(undo).toBeDisabled();
    await expect(redo).toBeDisabled();
  });

  test('undoes the deletion of a selected step in its place and redoes it', async ({ page }) => {
    await createAccount(page, 'editor-undo-delete@example.com');
    await addAndOpenTask(page, 'Clean kitchen');
    await page.getByRole('textbox', { name: 'Step 1', exact: true }).fill('Dishes');
    await addToSteps(page, 'Step');
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Counters');
    await addToSteps(page, 'Step');
    await page.getByRole('textbox', { name: 'Step 3', exact: true }).fill('Floor');
    await expect(page.getByText('All changes saved')).toBeVisible();

    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select Counters' }).click();
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await expect.poll(() => readStepTitles(page)).toEqual(['Dishes', 'Floor']);

    const bar = page.getByRole('toolbar', { name: 'Selected steps' });
    await bar.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect.poll(() => readStepTitles(page)).toEqual(['Dishes', 'Counters', 'Floor']);

    await bar.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect.poll(() => readStepTitles(page)).toEqual(['Dishes', 'Floor']);
  });
});

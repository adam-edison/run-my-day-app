import { createAccount } from './_fixtures/account';
import { isInsideScreen, isPageInsideScreenWidth } from './_fixtures/boxes';
import { dueRow } from './_fixtures/detail-rows';
import { dueDateDialog } from './_fixtures/due';
import { chooseInEditorMenu } from './_fixtures/editor-menu';
import { addFullTask, addPlainTask } from './_fixtures/full-task';
import { commentRows, openNotesPage } from './_fixtures/notes-page';
import { expectFit } from './_fixtures/parts-fit';
import { openTask } from './_fixtures/step-groups';
import { closeStep, openAdd } from './_fixtures/step-list';
import { expect, test } from './_fixtures/test-with-server';

const cases = [
  { size: 'one step and nothing else set', email: 'fit-plain', addTask: addPlainTask },
  { size: 'every field at its longest', email: 'fit-full', addTask: addFullTask },
];

test.describe('the task editor at phone size', () => {
  for (const { size, email, addTask } of cases) {
    test(`keeps the task page, the page of a step, the add window, the tools, and the dialogs whole and apart with ${size}`, async ({
      page,
    }) => {
      const whole = page.locator('body');
      const settings = page.getByRole('button', { name: /^Settings of / });
      await createAccount(page, `${email}@example.com`);
      await openTask(page, await addTask(page));
      await expectFit(page, whole);

      await settings.last().press('Enter');
      await expect(page.getByRole('form', { name: 'Edit step' })).toBeVisible();
      await expectFit(page, whole);
      await page.getByRole('button', { name: /^Loops, / }).click();
      const loops = page.getByRole('dialog', { name: 'Step loops' });
      await expect.poll(() => isInsideScreen(page, loops)).toBe(true);
      await expectFit(page, loops);
      await loops.getByRole('button', { name: 'Cancel' }).click();
      await expect(loops).toBeHidden();
      await closeStep(page);
      await settings.first().press('Enter');
      await expect(page.getByRole('form', { name: /^Edit step/ })).toBeVisible();
      await expectFit(page, whole);
      await closeStep(page);

      for (const kind of ['Step', 'Step group', 'Task'] as const) {
        await openAdd(page, kind);
        const add = page.getByRole('dialog', {
          name: /^(Add a step|Add a step group|Capture a task)$/,
        });
        await expect.poll(() => isInsideScreen(page, add)).toBe(true);
        await expectFit(page, add);
        await page.keyboard.press('Escape');
        await expect(add).toBeHidden();
      }

      await chooseInEditorMenu(page, 'Select steps');
      await expect(page.getByRole('toolbar', { name: 'Selected steps' })).toBeVisible();
      await expectFit(page, whole);
      await page.getByRole('button', { name: 'Done', exact: true }).click();
      await chooseInEditorMenu(page, 'Insert between steps');
      await expect(page.getByRole('toolbar', { name: 'Insert between steps' })).toBeVisible();
      expect(await isPageInsideScreenWidth(page)).toBe(true);
      await page.getByRole('button', { name: 'Cancel' }).click();

      await chooseInEditorMenu(page, 'Outline');
      const outline = page.getByRole('dialog', { name: 'Outline' });
      await expect.poll(() => isInsideScreen(page, outline)).toBe(true);
      await expectFit(page, outline);
    });

    test(`keeps the due page and the Notes page whole and apart with ${size}`, async ({ page }) => {
      await createAccount(page, `${email}-pages@example.com`);
      await openTask(page, await addTask(page));

      await dueRow(page).click();
      await expect(dueDateDialog(page)).toBeVisible();
      await expectFit(page, dueDateDialog(page));
      await page.keyboard.press('Escape');
      await expect(dueDateDialog(page)).toBeHidden();

      await openNotesPage(page);
      await expect(commentRows(page).first().or(page.getByText('No comments yet.'))).toBeVisible();
      await expectFit(page, page.locator('body'));
    });
  }

  test('keeps the page whole and apart with an error under an empty title', async ({ page }) => {
    await createAccount(page, 'fit-error@example.com');
    await openTask(page, await addFullTask(page));
    await page.getByRole('form', { name: 'Edit task' }).getByLabel('Title').fill('');
    const saveLine = page.getByText('Not saved. Fix the errors below.');
    await expect(saveLine).toBeVisible();
    await expect(page.getByText('Connecting…')).toHaveCount(0);
    expect(await saveLine.evaluate(line => line.scrollWidth - line.clientWidth)).toBe(0);
    await expect(page.getByRole('alert').first()).toBeVisible();
    await expectFit(page, page.locator('body'));
  });
});

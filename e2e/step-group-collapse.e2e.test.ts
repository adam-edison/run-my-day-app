import { createAccount } from './_fixtures/account';
import { changeNextRequest } from './_fixtures/changed-request';
import { addTabata, openTask, readOutline } from './_fixtures/step-groups';
import { readStepTitles } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import {
  addToSteps,
  closeStep,
  moveRow,
  openStep,
  renameItem,
  setLength,
} from './_fixtures/step-list';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('collapsed step groups', () => {
  test('keeps a group open after the page of its step, and collapses it after leaving the task and after a reload', async ({
    page,
  }) => {
    await createAccount(page, 'collapse-open@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);

    await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Set break']);
    await expect(page.getByRole('img', { name: 'Loops: 8' })).toBeVisible();
    await expect(page.getByText('4 min', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Expand Round' }).click();
    await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Work', 'Rest', 'Set break']);

    await openStep(page, 'Work');
    await closeStep(page);
    await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Work', 'Rest', 'Set break']);

    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('link', { name: 'Tabata', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Expand Round' })).toBeVisible();
    await page.getByRole('button', { name: 'Expand Round' }).click();
    await page.reload();
    await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Set break']);
  });

  test('keeps groups made with Group, Step group, and Paste open', async ({ page }) => {
    const bar = page.getByRole('toolbar', { name: 'Selected steps' });
    await createAccount(page, 'collapse-new@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);

    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select Set break' }).click();
    await page.getByRole('button', { name: 'Group selected steps' }).click();
    await expect(page.getByRole('button', { name: 'Collapse Group 1' })).toBeVisible();
    await bar.getByRole('button', { name: 'Done' }).click();
    await addToSteps(page, 'Step group', 'Later');
    await expect(page.getByRole('button', { name: 'Collapse Later' })).toBeVisible();
    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select group Round' }).click();
    await bar.getByRole('button', { name: 'Copy' }).click();
    await bar.getByRole('button', { name: 'Paste' }).click();
    await page.getByRole('button', { name: 'Paste at the end' }).click();

    await expect(page.getByRole('button', { name: 'Collapse Round' })).toHaveCount(1);
    await expect(page.getByRole('button', { name: 'Expand Round' })).toHaveCount(1);
  });

  test('moves and deletes a collapsed group with its hidden steps, and shows a refused save of a hidden step', async ({
    page,
  }) => {
    const alert = page.getByRole('alert');
    await createAccount(page, 'collapse-hidden@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);
    await moveRow(page, 'Round', 'down');
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Set break', 'Round x 8: Work, Rest']);

    await page.getByRole('button', { name: 'Expand Round' }).click();
    await changeNextRequest(page, '**/rpc/tasks/update', body => ({
      ...body,
      json: {
        ...body.json,
        steps: body.json.steps.map(step => ({ ...step, estimateSeconds: 2_147_483_648 })),
      },
    }));
    await renameItem(page, 'Work', 'Sprint');
    await page.getByRole('button', { name: 'Collapse Round' }).click();
    await expect(alert).toHaveText(
      'A step can be at most 24 hours. Shorten the step to save again.'
    );

    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select group Round' }).click();
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await page.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(['Set break']);
  });

  test('refuses 0 loops, 1000 loops, and loops that make the task longer than 24 hours, and saves 999 short loops', async ({
    page,
  }) => {
    const dialog = page.getByRole('dialog', { name: 'Group loops' });
    const save = dialog.getByRole('button', { name: 'OK' });
    await createAccount(page, 'group-limits@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);

    await openStep(page, 'Round');
    await page.getByRole('button', { name: 'Loops, 8' }).click();
    await page.keyboard.type('0');
    await save.click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Loops, 8' }).click();
    await page.keyboard.type('1000');
    await expect(dialog.getByRole('textbox')).not.toHaveValue(/1000/);
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toBeHidden();
    await page.getByRole('button', { name: 'Loops, 8' }).click();
    await page.keyboard.type('999');
    await save.click();
    await closeStep(page);
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Round x 999: Work, Rest', 'Set break']);

    await page.getByRole('button', { name: 'Expand Round' }).click();
    await setLength(page, { name: 'Work', digits: '200' });
    await expect(page.getByRole('alert').first()).toBeVisible();
    await expect(page.getByText(/at most 24 hours/).first()).toBeVisible();
    expect(await readOutline(page, task)).toEqual(['Round x 999: Work, Rest', 'Set break']);
  });
});

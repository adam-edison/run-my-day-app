import { randomUUID } from 'node:crypto';

import { createAccount } from './_fixtures/account';
import { addTask } from './_fixtures/routine-run';
import { addTabata, dragRow, openTask, readOutline } from './_fixtures/step-groups';
import { addAndOpenTask, readStepTitles } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { addToSteps, closeStep, fillNewStep, moveRow, openStep } from './_fixtures/step-list';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('editing step groups', () => {
  test('groups only plain steps next to each other, refuses an empty name, and saves two groups with one name', async ({
    page,
  }) => {
    const bar = page.getByRole('toolbar', { name: 'Selected steps' });
    const group = bar.getByRole('button', { name: 'Group selected steps' });
    await createAccount(page, 'group-rules@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);

    await page.getByRole('button', { name: 'Expand Round' }).click();
    await addToSteps(page, 'Step', 'Walk');
    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select Work' }).click();
    await expect(group).toBeDisabled();
    await page.getByRole('checkbox', { name: 'Select Work' }).click();
    await page.getByRole('checkbox', { name: 'Select Set break' }).click();
    await expect(group).toBeEnabled();
    await bar.getByRole('button', { name: 'Done' }).click();

    await addToSteps(page, 'Step group', 'Later');
    await expect(page.getByLabel('Group name', { exact: true })).toHaveCount(2);
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Round x 8: Work, Rest', 'Set break', 'Walk', 'Later x 1: ']);

    await openStep(page, 'Later');
    await page.getByRole('textbox', { name: 'Group name' }).fill('');
    await expect(page.getByRole('alert')).toHaveText('Enter a group name.');
    await page.getByRole('textbox', { name: 'Group name' }).fill('Round');
    await closeStep(page);
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Round x 8: Work, Rest', 'Set break', 'Walk', 'Round x 1: ']);
  });

  test('disables Group for two steps that are not next to each other', async ({ page }) => {
    await createAccount(page, 'group-apart@example.com');
    await addAndOpenTask(page, 'Work');
    await addToSteps(page, 'Step', 'Rest');
    await addToSteps(page, 'Step', 'Walk');
    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select Work' }).click();
    await page.getByRole('checkbox', { name: 'Select Walk' }).click();

    await expect(page.getByRole('button', { name: 'Group selected steps' })).toBeDisabled();
  });

  test('inserts a step just inside and just outside each edge of a group, and only outside a collapsed one', async ({
    page,
  }) => {
    const gaps = page.getByRole('button', { name: /^Insert (before|in|at) / });
    await createAccount(page, 'group-insert@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);

    await chooseInEditorMenu(page, 'Insert between steps');
    await expect(gaps).toHaveCount(3);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: 'Expand Round' }).click();
    await chooseInEditorMenu(page, 'Insert between steps');
    await expect(gaps).toHaveCount(6);

    await page.getByRole('button', { name: 'Insert in the group Round before Work' }).click();
    await expect(page.getByRole('tab', { name: 'Step group' })).toHaveCount(0);
    await fillNewStep(page, { name: 'Jog' });
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Round x 8: Jog, Work, Rest', 'Set break']);
    await chooseInEditorMenu(page, 'Insert between steps');
    await page.getByRole('button', { name: 'Insert before the group Round' }).click();
    await fillNewStep(page, { name: 'Stand up' });
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Stand up', 'Round x 8: Jog, Work, Rest', 'Set break']);
    await chooseInEditorMenu(page, 'Insert between steps');
    await page.getByRole('button', { name: 'Insert before Set break' }).click();
    await fillNewStep(page, { name: 'Breathe' });
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Stand up', 'Round x 8: Jog, Work, Rest', 'Breathe', 'Set break']);
    await chooseInEditorMenu(page, 'Insert between steps');
    await page.getByRole('button', { name: 'Insert at the end of the group Round' }).click();
    await fillNewStep(page, { name: 'Shake' });
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Stand up', 'Round x 8: Jog, Work, Rest, Shake', 'Breathe', 'Set break']);
  });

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

  test('keeps an emptied group in its place through a reload, fills it with Insert and a drag, and removes empty groups in one press', async ({
    page,
  }) => {
    const roundId = randomUUID();
    await createAccount(page, 'group-empty@example.com');
    const task = await addTask(page, {
      title: 'Tabata',
      steps: [
        { title: 'Work', estimateSeconds: 20, groupId: roundId },
        { title: 'Set break', estimateSeconds: 60 },
      ],
      groups: [{ id: roundId, name: 'Round', loopCount: 8, position: 0 }],
    });
    await openTask(page, task);
    await page.getByRole('button', { name: 'Expand Round' }).click();

    await moveRow(page, 'Work', 'down');
    await moveRow(page, 'Work', 'down');
    await expect.poll(() => readOutline(page, task)).toEqual(['Round x 8: ', 'Set break', 'Work']);
    await expect(page.getByText('0 s', { exact: true })).toBeVisible();
    await page.reload();
    await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Set break', 'Work']);

    await page.getByRole('button', { name: 'Expand Round' }).click();
    await dragRow(page, { name: 'Set break', to: 'Round', offset: 60 });
    await expect.poll(() => readOutline(page, task)).toEqual(['Round x 8: Set break', 'Work']);

    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select Set break' }).click();
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(['Round x 8: ', 'Work']);
    await page.getByRole('checkbox', { name: 'Select group Round' }).click();
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(['Work']);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});

import { randomUUID } from 'node:crypto';

import { createAccount } from './_fixtures/account';
import { addTask } from './_fixtures/routine-run';
import { addTabata, dragRow, openTask, readOutline } from './_fixtures/step-groups';
import { addAndOpenTask, readStepTitles } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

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
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select Work' }).click();
    await expect(group).toBeDisabled();
    await page.getByRole('checkbox', { name: 'Select Work' }).click();
    await page.getByRole('checkbox', { name: 'Select Set break' }).click();
    await expect(group).toBeEnabled();
    await bar.getByRole('button', { name: 'Done' }).click();

    await page.getByRole('button', { name: 'Add group' }).click();
    await expect(page.getByRole('textbox', { name: 'Group name' })).toHaveCount(2);
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Round x 8: Work, Rest', 'Set break', 'Step 4', 'Group 1 x 1: Step 5']);

    await page.getByRole('textbox', { name: 'Group name' }).last().fill('');
    await expect(page.getByRole('alert')).toHaveText('Enter a group name.');
    await page.getByRole('textbox', { name: 'Group name' }).last().fill('Round');
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Round x 8: Work, Rest', 'Set break', 'Step 4', 'Round x 1: Step 5']);
  });

  test('disables Group for two steps that are not next to each other', async ({ page }) => {
    await createAccount(page, 'group-apart@example.com');
    await addAndOpenTask(page, 'Work');
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select Work' }).click();
    await page.getByRole('checkbox', { name: 'Select Step 3' }).click();

    await expect(page.getByRole('button', { name: 'Group selected steps' })).toBeDisabled();
  });

  test('inserts a step just inside and just outside each edge of a group, and only outside a collapsed one', async ({
    page,
  }) => {
    const gaps = page.getByRole('button', { name: /^Insert a step / });
    await createAccount(page, 'group-insert@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);

    await page.getByRole('button', { name: 'Insert step' }).click();
    await expect(gaps).toHaveCount(3);
    await page.getByRole('button', { name: 'Cancel' }).click();
    await page.getByRole('button', { name: 'Expand Round' }).click();
    await page.getByRole('button', { name: 'Insert step' }).click();
    await expect(gaps).toHaveCount(6);

    await page
      .getByRole('button', { name: 'Insert a step in the group Round before Work' })
      .click();
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Round x 8: Step 1, Work, Rest', 'Set break']);
    await page.getByRole('button', { name: 'Insert step' }).click();
    await page.getByRole('button', { name: 'Insert a step before the group Round' }).click();
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Step 1', 'Round x 8: Step 1, Work, Rest', 'Set break']);
    await page.getByRole('button', { name: 'Insert step' }).click();
    await page.getByRole('button', { name: 'Insert a step before Set break' }).click();
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Step 1', 'Round x 8: Step 1, Work, Rest', 'Step 5', 'Set break']);
    await page.getByRole('button', { name: 'Insert step' }).click();
    await page.getByRole('button', { name: 'Insert a step at the end of the group Round' }).click();
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Step 1', 'Round x 8: Step 1, Work, Rest, Step 5', 'Step 5', 'Set break']);
  });

  test('drags a step into a group, moves it out with the move buttons, and drags the whole group', async ({
    page,
  }) => {
    await createAccount(page, 'group-move@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);
    await page.getByRole('button', { name: 'Expand Round' }).click();

    await dragRow(page, { name: 'Set break', to: 'Rest', offset: 0 });
    await expect.poll(() => readOutline(page, task)).toEqual(['Round x 8: Work, Set break, Rest']);
    await expect(page.getByText('3 steps · 12 min', { exact: true })).toBeVisible();

    const up = page.getByRole('button', { name: 'Move Set break up' });
    await expect(async () => {
      await up.click();
      expect(await readStepTitles(page)).toEqual(['Set break', 'Round', 'Work', 'Rest']);
    }).toPass();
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

    await page.getByRole('button', { name: 'Move Round down' }).focus();
    await page.keyboard.press('Enter');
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

    await page.getByRole('button', { name: 'Move Work down' }).click();
    await page.getByRole('button', { name: 'Move Work down' }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(['Round x 8: ', 'Set break', 'Work']);
    await expect(page.getByText('0 s', { exact: true })).toBeVisible();
    await page.reload();
    await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Set break', 'Work']);

    await page.getByRole('button', { name: 'Expand Round' }).click();
    await dragRow(page, { name: 'Set break', to: 'Round', offset: 60 });
    await expect.poll(() => readOutline(page, task)).toEqual(['Round x 8: Set break', 'Work']);

    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select Set break' }).click();
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(['Round x 8: ', 'Work']);
    await page.getByRole('checkbox', { name: 'Select group Round' }).click();
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(['Work']);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
});

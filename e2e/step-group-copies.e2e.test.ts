import { createAccount } from './_fixtures/account';
import { addTask, markFirstStepDone } from './_fixtures/routine-run';
import { addTabata, openTask, readGroupedTask, readOutline } from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';
import { moveRow, openStep } from './_fixtures/step-list';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('copying, deleting, and undoing step groups', () => {
  test('pastes a group in another task, one of its steps as a plain step, and a plain step inside a group', async ({
    page,
  }) => {
    const bar = page.getByRole('toolbar', { name: 'Selected steps' });
    const paste = page.getByRole('dialog', { name: 'Paste copied steps' });
    await createAccount(page, 'group-copy@example.com');
    const tabata = await addTabata(page, 8);
    const workout = await addTask(page, { title: 'Workout' });
    await openTask(page, tabata);

    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select group Round' }).click();
    await bar.getByRole('button', { name: 'Copy' }).click();
    await bar.getByRole('button', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Back' }).click();
    await page.getByRole('link', { name: 'Workout', exact: true }).click();
    await chooseInEditorMenu(page, 'Select steps');
    await bar.getByRole('button', { name: 'Paste' }).click();
    await paste.getByRole('button', { name: 'Paste at the end' }).click();
    await expect
      .poll(() => readOutline(page, workout))
      .toEqual(['Workout', 'Round x 8: Work, Rest']);
    const pasted = await readGroupedTask(page, workout);
    expect(pasted.steps).toMatchObject([{}, { estimateSeconds: 20 }, { estimateSeconds: 10 }]);

    await bar.getByRole('button', { name: 'Done' }).click();
    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select Rest' }).click();
    await bar.getByRole('button', { name: 'Paste' }).click();
    await expect(paste.getByRole('button', { name: 'Paste after Rest' })).toBeDisabled();
    await expect(paste.getByRole('button', { name: 'Paste at the end' })).toBeEnabled();
    await paste.getByRole('button', { name: 'Close' }).click();

    await bar.getByRole('button', { name: 'Copy' }).click();
    await bar.getByRole('button', { name: 'Paste' }).click();
    await paste.getByRole('button', { name: 'Paste at the end' }).click();
    await expect
      .poll(() => readOutline(page, workout))
      .toEqual(['Workout', 'Round x 8: Work, Rest', 'Rest']);

    await bar.getByRole('button', { name: 'Done' }).click();
    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select Workout' }).click();
    await bar.getByRole('button', { name: 'Copy' }).click();
    await page.getByRole('checkbox', { name: 'Select Workout' }).click();
    await page.getByRole('checkbox', { name: 'Select Work', exact: true }).click();
    await bar.getByRole('button', { name: 'Paste' }).click();
    await paste.getByRole('button', { name: 'Paste after Work' }).click();
    await expect
      .poll(() => readOutline(page, workout))
      .toEqual(['Workout', 'Round x 8: Work, Workout, Rest', 'Rest']);
  });

  test('undoes and redoes a rename, a loop change, a move, a paste, and an ungroup one at a time', async ({
    page,
  }) => {
    const bar = page.getByRole('toolbar', { name: 'Selected steps' });
    const paste = page.getByRole('dialog', { name: 'Paste copied steps' });
    const loops = page.getByRole('dialog', { name: 'Group loops' });
    const undo = bar.getByRole('button', { name: 'Undo' });
    const redo = bar.getByRole('button', { name: 'Redo' });
    await createAccount(page, 'group-undo@example.com');
    const task = await addTabata(page, 8);
    const start = ['Round x 8: Work, Rest', 'Set break'];
    const renamed = ['Set x 8: Work, Rest', 'Set break'];
    const looped = ['Set x 4: Work, Rest', 'Set break'];
    const moved = ['Set break', 'Set x 4: Work, Rest'];
    const pasted = [...moved, 'Set x 4: Work, Rest'];
    const ungrouped = ['Set break', 'Work', 'Rest', 'Set x 4: Work, Rest'];
    await openTask(page, task);

    await page.getByRole('textbox', { name: 'Group name' }).fill('Set');
    await expect.poll(() => readOutline(page, task)).toEqual(renamed);
    await openStep(page, 'Set');
    await page.getByRole('button', { name: 'Change the loop count of Set, 8 loops' }).click();
    await loops.getByRole('button', { name: '4', exact: true }).click();
    await loops.getByRole('button', { name: 'OK' }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(looped);
    await moveRow(page, 'Set', 'down');
    await expect.poll(() => readOutline(page, task)).toEqual(moved);
    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select group Set' }).click();
    await bar.getByRole('button', { name: 'Copy' }).click();
    await bar.getByRole('button', { name: 'Paste' }).click();
    await paste.getByRole('button', { name: 'Paste at the end' }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(pasted);
    await bar.getByRole('button', { name: 'Done' }).click();
    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select group Set' }).first().click();
    await bar.getByRole('button', { name: 'Ungroup' }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(ungrouped);

    for (const outline of [pasted, moved, looped, renamed, start]) {
      await undo.click();
      await expect.poll(() => readOutline(page, task)).toEqual(outline);
    }
    for (const outline of [renamed, looped, moved, pasted, ungrouped]) {
      await redo.click();
      await expect.poll(() => readOutline(page, task)).toEqual(outline);
    }
  });

  test('loops, renames, and deletes a group with a done step, brings the step back as Done with Undo, and keeps the last step', async ({
    page,
  }) => {
    const dialog = page.getByRole('dialog');
    await createAccount(page, 'group-done@example.com');
    const task = await addTabata(page, 1);
    await markFirstStepDone(page, task);
    await openTask(page, task);

    await page.getByRole('textbox', { name: 'Group name' }).fill('Set');
    await openStep(page, 'Set');
    await page.getByRole('button', { name: 'Change the loop count of Set, 1 loop' }).click();
    await dialog.getByRole('button', { name: '4', exact: true }).click();
    await dialog.getByRole('button', { name: 'OK' }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(['Set x 4: Work, Rest', 'Set break']);
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps[0])
      .toMatchObject({ status: 'done', timeSpentSeconds: 60 });

    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select group Set' }).click();
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await expect(page.getByText('Delete the group "Set" and its 2 steps?')).toBeVisible();
    await dialog.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(['Set break']);
    await page.getByRole('checkbox', { name: 'Select Set break' }).click();
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await expect(page.getByText('A task needs at least one step.')).toBeVisible();

    await page
      .getByRole('toolbar', { name: 'Selected steps' })
      .getByRole('button', { name: 'Undo' })
      .click();
    await expect.poll(() => readOutline(page, task)).toEqual(['Set x 4: Work, Rest', 'Set break']);
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps[0])
      .toMatchObject({ status: 'done', timeSpentSeconds: 60 });
  });
});

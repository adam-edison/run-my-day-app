import { createAccount } from './_fixtures/account';
import { isInsideScreen, readBox } from './_fixtures/boxes';
import {
  addCleaningTask,
  addCleaningTaskWithGroupAtTheEnd,
  cleaningSteps,
} from './_fixtures/editor-tasks';
import { chooseInEditorMenu } from './_fixtures/editor-menu';
import { dragRowThroughEdge } from './_fixtures/step-drag';
import { addTabata, checkOffStep, openTask, readOutline } from './_fixtures/step-groups';
import { addToSteps, moveRow, pressRow } from './_fixtures/step-list';
import { readStepTitles } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the step rows of the task page', () => {
  test('opens one row at a time, shows its loops and its wait mark when it is closed, and shows no move buttons', async ({
    page,
  }) => {
    const rows = page.getByRole('list', { name: 'Steps' }).getByRole('listitem');
    const openRowButtons = page.getByRole('button', { name: /^Change the loop count of / });
    const dialog = page.getByRole('dialog', { name: 'Step loops' });
    await createAccount(page, 'step-rows-open@example.com');
    await openTask(page, await addCleaningTask(page));
    await expect(rows).toHaveCount(12);
    await expect(page.getByRole('button', { name: /^Move .*(up|down)$/ })).toHaveCount(0);

    await pressRow(page, 'Clear the counters');
    await expect(openRowButtons).toHaveAccessibleName(
      'Change the loop count of Clear the counters, 1 loop'
    );
    await expect(rows.nth(0).getByRole('button', { name: 'Wait for done' })).toBeVisible();
    await pressRow(page, 'Scrub the stove');
    await expect(openRowButtons).toHaveAccessibleName(
      'Change the loop count of Scrub the stove, 1 loop'
    );

    await openRowButtons.click();
    await page.keyboard.type('3');
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await rows.nth(2).getByRole('button', { name: 'Wait for done' }).click();
    await pressRow(page, 'Scrub the stove');
    await expect(openRowButtons).toHaveCount(0);
    await expect(rows.nth(2).getByRole('img', { name: 'Loops: 3' })).toBeVisible();
    await expect(rows.nth(2).getByRole('img', { name: 'Waits for done' })).toBeVisible();

    await checkOffStep(page, 'Scrub the stove', '200');
    await expect(rows.nth(2).getByText('1 of 3', { exact: true })).toBeVisible();
    await checkOffStep(page, 'Clear the counters', '200');
    await expect(rows.nth(0).getByRole('textbox')).toHaveCount(0);
    await expect(rows.nth(0).getByRole('button', { name: /^Change the length/ })).toHaveCount(0);
    await moveRow(page, 'Clear the counters', 'down');
    await expect
      .poll(() => readStepTitles(page))
      .toEqual(['Load the dishwasher', 'Clear the counters', ...cleaningSteps.slice(2)]);
  });

  test('drags the last step to the top and the first step to the end in one drag each, while the page scrolls', async ({
    page,
  }) => {
    await createAccount(page, 'step-rows-drag@example.com');
    const task = await addCleaningTask(page);
    await openTask(page, task);

    await dragRowThroughEdge(page, {
      name: 'Put out fresh towels',
      edge: 'top',
      target: 'Clear the counters',
    });
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Put out fresh towels', ...cleaningSteps.slice(0, 11)]);

    await dragRowThroughEdge(page, {
      name: 'Put out fresh towels',
      edge: 'bottom',
      target: 'Shake the rug',
    });
    await expect.poll(() => readOutline(page, task)).toEqual(cleaningSteps);
  });

  test('keeps the handle and the length of a step on the screen while it is dragged', async ({
    page,
  }) => {
    const handle = page.getByLabel('Move Scrub the stove', { exact: true });
    const length = page.getByRole('button', { name: /^Change the length of Scrub the stove, / });
    await createAccount(page, 'step-rows-on-screen@example.com');
    await openTask(page, await addCleaningTask(page));
    const start = await readBox(handle);
    const middle = { x: start.x + start.width / 2, y: start.y + start.height / 2 };

    await page.mouse.move(middle.x, middle.y);
    await page.mouse.down();
    await page.waitForTimeout(400);
    await page.mouse.move(middle.x, middle.y + 30, { steps: 10 });
    await page.waitForTimeout(400);

    const [handleBox, lengthBox] = [await readBox(handle), await readBox(length)];
    expect(handleBox.y).toBeGreaterThan(start.y + 15);
    expect(handleBox.x).toBeGreaterThanOrEqual(0);
    expect(lengthBox.x + lengthBox.width).toBeLessThanOrEqual(393);
    await page.mouse.up();
  });

  test('drags the last step of a group and then the whole group above ten other steps', async ({
    page,
  }) => {
    await createAccount(page, 'step-rows-drag-group@example.com');
    const task = await addCleaningTaskWithGroupAtTheEnd(page);
    await openTask(page, task);
    await page.getByRole('button', { name: 'Expand Finish' }).click();
    await expect(page.getByLabel('Move Put out fresh towels', { exact: true })).toBeVisible();
    await page.waitForTimeout(600);

    await dragRowThroughEdge(page, {
      name: 'Put out fresh towels',
      edge: 'top',
      target: 'Clear the counters',
    });
    await expect
      .poll(() => readOutline(page, task))
      .toEqual([
        'Put out fresh towels',
        ...cleaningSteps.slice(0, 10),
        'Finish x 2: Shake the rug',
      ]);

    await dragRowThroughEdge(page, {
      name: 'Finish',
      edge: 'top',
      target: 'Put out fresh towels',
    });
    await expect
      .poll(() => readOutline(page, task))
      .toEqual([
        'Finish x 2: Shake the rug',
        'Put out fresh towels',
        ...cleaningSteps.slice(0, 10),
      ]);
  });

  test('adds a step and a step group with the cursor in the new name, and ungroups a group from its open row', async ({
    page,
  }) => {
    await createAccount(page, 'step-rows-add@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);

    await addToSteps(page, 'Step');
    await expect(page.getByRole('textbox', { name: 'Step 4', exact: true })).toBeFocused();
    await expect(
      page.getByRole('button', { name: /^Change the loop count of Step 4/ })
    ).toBeVisible();
    await addToSteps(page, 'Step group');
    await expect(page.getByRole('textbox', { name: 'Group name' }).last()).toBeFocused();
    await expect(page.getByRole('button', { name: 'Ungroup Group 1' })).toBeVisible();

    await pressRow(page, 'Round');
    await page.getByRole('button', { name: 'Ungroup Round' }).click();
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Work', 'Rest', 'Set break', 'Step 4', 'Group 1 x 1: Step 5']);
  });

  test('refuses to delete every step, and shows the step that is pressed in the outline', async ({
    page,
  }) => {
    const bar = page.getByRole('toolbar', { name: 'Selected steps' });
    const outline = page.getByRole('dialog', { name: 'Outline' });
    const lastStep = page.getByRole('textbox', { name: 'Step 12', exact: true });
    await createAccount(page, 'step-rows-outline@example.com');
    await openTask(page, await addCleaningTask(page));

    await chooseInEditorMenu(page, 'Select steps');
    await bar.getByRole('button', { name: 'Select all' }).click();
    await bar.getByRole('button', { name: 'Delete selected steps' }).click();
    await expect(page.getByText('A task needs at least one step.')).toBeVisible();
    await bar.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByRole('tablist', { name: 'Areas' })).toBeVisible();

    await chooseInEditorMenu(page, 'Outline');
    await outline.getByRole('button', { name: 'Put out fresh towels, Step' }).click();
    await expect(outline).toBeHidden();
    await expect.poll(() => isInsideScreen(page, lastStep)).toBe(true);
  });
});

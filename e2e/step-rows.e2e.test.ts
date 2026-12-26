import { createAccount } from './_fixtures/account';
import { isAbove, isInsideScreen, readBox } from './_fixtures/boxes';
import {
  addCleaningTask,
  addCleaningTaskWithGroupAtTheEnd,
  cleaningSteps,
} from './_fixtures/editor-tasks';
import { chooseInEditorMenu } from './_fixtures/editor-menu';
import { readSettledTops } from './_fixtures/insert-place';
import { addTask } from './_fixtures/routine-run';
import { dragRowThroughEdge } from './_fixtures/step-drag';
import { addTabata, checkOffStep, openTask, readOutline } from './_fixtures/step-groups';
import {
  addToSteps,
  closeStep,
  fillNewStep,
  moveRow,
  openStep,
  setLoops,
} from './_fixtures/step-list';
import { readStepTitles } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the step rows of the task page', () => {
  test('shows the loops and the wait mark of a step in its row after its page changes them, and shows no move buttons', async ({
    page,
  }) => {
    const rows = page.getByRole('list', { name: 'Steps' }).getByRole('listitem');
    await createAccount(page, 'step-rows-open@example.com');
    await openTask(page, await addCleaningTask(page));
    await expect(rows).toHaveCount(12);
    await expect(page.getByRole('button', { name: /^Move .*(up|down)$/ })).toHaveCount(0);

    await openStep(page, 'Scrub the stove');
    await page.getByRole('switch', { name: 'Wait for done' }).click();
    await closeStep(page);
    await setLoops(page, { name: 'Scrub the stove', to: 3 });
    await expect(rows.nth(2).getByRole('img', { name: 'Loops: 3' })).toBeVisible();
    await expect(rows.nth(2).getByRole('img', { name: 'Waits for done' })).toBeVisible();

    await checkOffStep(page, 'Scrub the stove', '200');
    await expect(rows.nth(2).getByText('1 of 3', { exact: true })).toBeVisible();
    await checkOffStep(page, 'Clear the counters', '200');
    await expect(rows.nth(0).getByRole('button', { name: /^Settings of / })).toHaveCount(0);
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
    const row = page.getByRole('listitem').filter({ has: handle });
    const length = row.getByText(/^\d+ min$/);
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

  test('adds a step and a step group with the + button, and ungroups a group from its page', async ({
    page,
  }) => {
    await createAccount(page, 'step-rows-add@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);

    await page.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Step name' })).toBeFocused();
    await fillNewStep(page, { name: 'Walk' });
    await addToSteps(page, 'Step group', 'Cool down');
    await expect.poll(() => isInsideScreen(page, page.getByText('Cool down'))).toBe(true);

    await openStep(page, 'Round');
    await page.getByRole('button', { name: 'Ungroup' }).click();
    await expect(page.getByRole('heading', { name: 'Steps', exact: true })).toBeVisible();
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Work', 'Rest', 'Set break', 'Walk', 'Cool down x 1: ']);
  });

  test('shows a new last step and a new last group whole above the bottom bar of a long task', async ({
    page,
  }) => {
    const bottomBar = page.getByRole('tablist', { name: 'Areas' });
    await createAccount(page, 'step-rows-last@example.com');
    const task = await addTask(page, {
      title: 'Clean the house',
      steps: ['Hall', 'Kitchen', 'Bath', 'Office', 'Stairs', 'Porch', 'Attic'].map(title => ({
        title,
        estimateSeconds: 60,
      })),
    });
    await openTask(page, task);

    await addToSteps(page, 'Step', 'Garage');
    await readSettledTops(page);
    const newStep = page.getByRole('button', { name: 'Settings of Garage', exact: true });
    expect(await isAbove(newStep, bottomBar)).toBe(true);

    await addToSteps(page, 'Step group', 'Garden');
    await readSettledTops(page);
    const newGroup = page.getByRole('button', { name: 'Settings of Garden', exact: true });
    expect(await isAbove(newGroup, bottomBar)).toBe(true);
  });

  test('refuses to delete every step, and shows the step that is pressed in the outline', async ({
    page,
  }) => {
    const bar = page.getByRole('toolbar', { name: 'Selected steps' });
    const outline = page.getByRole('dialog', { name: 'Outline' });
    const lastStep = page.getByLabel('Step 12', { exact: true });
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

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
import { openTask, readOutline } from './_fixtures/step-groups';
import { addToSteps } from './_fixtures/step-list';
import { readStepRowsLayout } from './_fixtures/step-layout';
import { expect, test } from './_fixtures/test-with-server';

const rowsLaidOut = {
  areRowsInsideScreenWidth: true,
  isEachRowOnOneLine: true,
  arePartsApart: true,
  summaryLineCount: 1,
};

test.describe('the step rows of the task page', () => {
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

  test('fits a row with loops and a wait mark, shows a new last step and a new last group whole above the bottom bar, and scrolls to a step from the outline', async ({
    page,
  }) => {
    const bottomBar = page.getByRole('tablist', { name: 'Areas' });
    const outline = page.getByRole('dialog', { name: 'Outline' });
    const towels = page.getByLabel('Step 12', { exact: true });
    await createAccount(page, 'step-rows-last@example.com');
    const task = await addTask(page, {
      title: 'Clean the house',
      steps: [
        { title: 'Clear the counters', estimateSeconds: 60, loopCount: 3, waitForDone: true },
        ...cleaningSteps.slice(1).map(title => ({
          title,
          estimateSeconds: 60,
        })),
      ],
    });
    await openTask(page, task);
    await expect(page.getByRole('img', { name: 'Waits for done' })).toBeVisible();
    await expect.poll(() => readStepRowsLayout(page)).toEqual(rowsLaidOut);

    await addToSteps(page, 'Step', 'Garage');
    await readSettledTops(page);
    const newStep = page.getByRole('button', { name: 'Settings of Garage', exact: true });
    expect(await isAbove(newStep, bottomBar)).toBe(true);

    await addToSteps(page, 'Step group', 'Garden');
    await readSettledTops(page);
    const newGroup = page.getByRole('button', { name: 'Settings of Garden', exact: true });
    expect(await isAbove(newGroup, bottomBar)).toBe(true);

    await page.getByLabel('Title', { exact: true }).scrollIntoViewIfNeeded();
    await expect.poll(() => isInsideScreen(page, towels)).toBe(false);
    await chooseInEditorMenu(page, 'Outline');
    await outline.getByRole('button', { name: 'Put out fresh towels, Step' }).click();
    await expect(outline).toBeHidden();
    await expect.poll(() => isInsideScreen(page, towels)).toBe(true);
  });
});

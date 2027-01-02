import { createAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import { dueRow } from './_fixtures/detail-rows';
import { dragClockHandTo, dueDateDialog, dueTimeDialog } from './_fixtures/due';
import { addCleaningTaskWithGroupAtTheEnd, cleaningSteps } from './_fixtures/editor-tasks';
import { readSettledTops } from './_fixtures/insert-place';
import { dragRowThroughEdge } from './_fixtures/step-drag';
import { nestTagByTouch } from './_fixtures/labels-touch';
import { useRoutineByTouch } from './_fixtures/routines-touch';
import {
  addTabata,
  dragRow,
  flickDragHandle,
  holdRowOver,
  openTask,
  readOutline,
} from './_fixtures/step-groups';
import { readStepTitles } from './_fixtures/tasks';
import { useTasksByTouch } from './_fixtures/tasks-touch';
import { expect, test } from './_fixtures/test-with-server';
import { dragStepByTouch } from './_fixtures/touch';

test.use({ hasTouch: true, isMobile: true });

test('tasks, steps, groups, the entries of a routine, tags, and the hand of the clock move by touch and by drag, also past the edge of the screen', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await createAccount(page, 'touch-journey@example.com');

  await test.step('taps add a task twice, close the views and a menu, and move a task to tomorrow', () =>
    useTasksByTouch(page));

  const kitchen = await addCleaningTaskWithGroupAtTheEnd(page);

  await test.step('a tap at the edge of a row or a button works', async () => {
    await page.reload();
    const row = page.getByRole('listitem').filter({ hasText: 'Clean' });
    const rowBox = await readBox(row);
    await row.tap({ position: { x: rowBox.width - 8, y: rowBox.height / 2 } });
    await expect(page.getByLabel('Title', { exact: true })).toBeVisible();
    const more = page.getByRole('button', { name: 'More', exact: true });
    const moreBox = await readBox(more);
    await more.tap({ position: { x: 3, y: moreBox.height - 3 } });
    await expect(page.getByRole('menuitem', { name: 'Select steps' })).toBeVisible();
    await page.keyboard.press('Escape');
  });

  await test.step('a tap opens a step', async () => {
    await openTask(page, kitchen);
    await page.getByRole('button', { name: 'Settings of Load the dishwasher' }).tap();
    await expect(page.getByLabel('Step name')).toHaveValue('Load the dishwasher');
    await page.getByRole('button', { name: 'Back to the task' }).tap();
  });

  await test.step('a swipe over the steps scrolls the page and moves no step', async () => {
    const heading = page.getByRole('heading', { name: 'Steps' });
    const touch = await page.context().newCDPSession(page);
    const before = await readBox(heading);
    await touch.send('Input.synthesizeScrollGesture', { x: 200, y: 520, yDistance: -150 });
    await expect.poll(async () => (await readBox(heading)).y).toBeLessThanOrEqual(before.y - 100);
    expect(await readOutline(page, kitchen)).toEqual([
      ...cleaningSteps.slice(0, 10),
      'Finish x 2: Shake the rug, Put out fresh towels',
    ]);
  });

  await test.step('a finger on the handle moves a step', async () => {
    await dragStepByTouch(page, 'Clean the sink', 'Scrub the stove');
    await expect
      .poll(async () => (await readStepTitles(page)).slice(0, 4))
      .toEqual(['Clear the counters', 'Load the dishwasher', 'Clean the sink', 'Scrub the stove']);
  });

  await test.step('the last step leaves its group in one drag to the top', async () => {
    await page.getByRole('button', { name: 'Expand Finish' }).click();
    await expect(page.getByLabel('Move Put out fresh towels', { exact: true })).toBeVisible();
    await readSettledTops(page);
    const drag = {
      name: 'Put out fresh towels',
      edge: 'top',
      target: 'Clear the counters',
    } as const;
    await dragRowThroughEdge(page, drag);
    await expect.poll(async () => (await readStepTitles(page))[0]).toBe('Put out fresh towels');
  });

  await test.step('a whole group moves to the top in one drag', async () => {
    const drag = { name: 'Finish', edge: 'top', target: 'Put out fresh towels' } as const;
    await dragRowThroughEdge(page, drag);
    await expect
      .poll(async () => (await readOutline(page, kitchen)).slice(0, 2))
      .toEqual(['Finish x 2: Shake the rug', 'Put out fresh towels']);
  });

  const tabata = await addTabata(page, 8);

  await test.step('a step goes last into a closed group, out of it, and first into an open group', async () => {
    await openTask(page, tabata);
    await holdRowOver(page, { name: 'Set break', to: 'Round', part: 0.6 });
    const held = await readBox(page.getByLabel('Move Set break', { exact: true }));
    expect(held.x).toBeGreaterThanOrEqual(0);
    await page.mouse.up();
    await expect.poll(() => readStepTitles(page)).toEqual(['Round']);
    await page.getByRole('button', { name: 'Expand Round' }).click();
    await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Work', 'Rest', 'Set break']);
    await dragRow(page, { name: 'Set break', to: 'Round', offset: -25 });
    await expect.poll(() => readStepTitles(page)).toEqual(['Set break', 'Round', 'Work', 'Rest']);
    await holdRowOver(page, { name: 'Set break', to: 'Round', part: 0.6 });
    await page.mouse.up();
    await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Set break', 'Work', 'Rest']);
  });

  await test.step('a quick touch on each handle keeps the steps on the screen', async () => {
    for (const name of ['Round', 'Set break', 'Work', 'Rest']) {
      await flickDragHandle(page, name);
      await expect.poll(() => readStepTitles(page)).toEqual(['Round', 'Set break', 'Work', 'Rest']);
    }
    await dragRow(page, { name: 'Rest', to: 'Work', offset: -5 });
    await expect
      .poll(() => readOutline(page, tabata))
      .toEqual(['Round x 8: Set break, Rest, Work']);
  });

  await test.step('the last step of an open group goes right below the group', async () => {
    await dragRow(page, { name: 'Work', to: 'Work', offset: 30 });
    await expect
      .poll(() => readOutline(page, tabata))
      .toEqual(['Round x 8: Set break, Rest', 'Work']);
    await expect(page.getByRole('button', { name: 'Collapse Round' })).toBeVisible();
  });

  await test.step('taps and drags change a routine', () => useRoutineByTouch(page));

  await test.step('a finger drags a tag into another tag, and out of it', () =>
    nestTagByTouch(page));

  await openTask(page, tabata);

  await test.step('the hand of the clock drags to minute 47', async () => {
    const time = dueDateDialog(page).getByLabel('Time', { exact: true });
    await dueRow(page).click();
    await dueDateDialog(page).getByRole('button', { name: 'Open the clock' }).click();
    await dueTimeDialog(page).getByRole('radio', { name: '17', exact: true }).click();
    await expect(time).toHaveValue('17:00');
    await dragClockHandTo(page, -80, -17);
    await expect(time).toHaveValue('17:47');
  });
});

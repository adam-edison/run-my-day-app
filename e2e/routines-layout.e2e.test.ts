import { copyTaskAsNumberedTasks } from '../apps/server/tests/_fixtures/task/many-tasks';
import { createAccount } from './_fixtures/account';
import { checkAddedItems } from './_fixtures/added-item-layout';
import { checkBlockPages } from './_fixtures/block-layout';
import { addInARow } from './_fixtures/add-in-a-row-keyboard';
import { readBox } from './_fixtures/boxes';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { chooseInEditorMenu } from './_fixtures/editor-menu';
import { keptRunControls } from './_fixtures/kept-run';
import { bottomEdge } from './_fixtures/layout';
import { waitForRequestsLeft } from './_fixtures/request-limit';
import { checkTooLongStepInRoutine, checkViewsInRoutine } from './_fixtures/routine-view-layout';
import { addRoutine, addTask, startRoutine } from './_fixtures/routine-run';
import {
  expectColorOnlyUnderMovingPointer,
  expectEvenRoutineRows,
  expectGroupTitleStays,
  expectNameOnTwoLines,
} from './_fixtures/routines-look';
import { openAddPicker, openRoutineAddWindow } from './_fixtures/routines';
import { checkScreen } from './_fixtures/screen-fit';
import { openTask } from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';

test('nothing on the Routines and Blocks pages, in their editors, or around the bar of a running routine is cut off, overlaps, or lies under a bar', async ({
  page,
  testPostgres,
}) => {
  test.setTimeout(240_000);
  const longEnd = 'on gym days with a long meeting and the early train to the city '.repeat(4);
  const longTitle = `Get dressed ${longEnd}`.slice(0, 200).trim();
  const kitchen = `Kitchen routine ${longEnd}`.slice(0, 200).trim();
  const cleaning = `Cleaning routine ${longEnd}`.slice(0, 200).trim();
  const morning = `Morning routine ${longEnd}`.slice(0, 200).trim();
  const wholeDay = `Whole day ${longEnd}`.slice(0, 200).trim();
  const entries = page.getByRole('list', { name: 'In this routine' });
  const refusal = page.getByText('An included routine cannot include another routine', {
    exact: true,
  });
  const { current, overtime, minimize, runBar } = keptRunControls(page);
  await page.clock.install();
  await createAccount(page, 'routines-layout@example.com');
  const dressed = await addTask(page, {
    title: longTitle,
    status: 'ready',
    due: { date: toIsoDate(dayFromToday(-400)), time: '08:00', isOptional: false },
    repeat: {
      type: 'dueDates',
      ifMissed: 'oweAll',
      rule: { frequency: 'weekly', interval: 2, days: ['monday', 'tuesday', 'friday'] },
      ends: { type: 'onDate', date: '2099-12-31' },
    },
    steps: [{ title: longTitle, estimateSeconds: 300, waitForDone: true }],
  });
  const stamps = await addTask(page, { title: 'Buy stamps', status: 'ready' });
  await addRoutine(page, kitchen, []);
  const cleaningId = await addRoutine(
    page,
    cleaning,
    Array.from({ length: 20 }, () => stamps)
  );
  const morningId = await addRoutine(page, morning, [dressed, stamps, { routineId: cleaningId }]);
  const work = await addTask(page, {
    title: 'Deep work',
    steps: [{ title: 'Deep work', estimateSeconds: 86_340 }],
  });
  const wholeDayId = await addRoutine(page, wholeDay, [work]);
  const sundayId = await addRoutine(page, 'Sunday', [{ routineId: wholeDayId }]);
  await addTask(page, { title: 'Errand', status: 'ready' });
  const copies = { sourceTitle: 'Errand', count: 12 };
  await copyTaskAsNumberedTasks(testPostgres.settings, copies);
  for (let number = 1; number <= 10; number += 1) {
    await addRoutine(page, `Routine ${number}`, []);
  }

  await checkScreen(page, 'the Routines page with 15 routines', async () => {
    await page.goto('/routines');
    await expect(page.getByRole('link', { name: morning })).toBeAttached();
  });

  await test.step('its rows have one height, and its tabs stay while the rows scroll', () =>
    expectEvenRoutineRows(page));

  await checkScreen(page, 'the window to add a routine, with an error', async () => {
    const dialog = await openRoutineAddWindow(page);
    await dialog.getByLabel('Routine name').fill('  ');
    await page.keyboard.press('Enter');
    await expect(dialog.getByText('Enter a name.')).toBeVisible();
  });

  await checkScreen(page, 'the same window after three routines were added in a row', () =>
    addInARow(page, page.getByLabel('Routine name'), ['Laundry', 'Shopping', 'Cleaning'])
  );

  await checkScreen(page, 'a routine with a long name and the longest length', async () => {
    await page.goto(`/routines/${sundayId}`);
    await expectNameOnTwoLines(page, { name: wholeDay, length: '23 h 59 min' });
  });

  await checkScreen(page, 'a routine with a long name, a long task, and a routine', async () => {
    await page.goto(`/routines/${morningId}`);
    await expect(entries.getByRole('listitem')).toHaveCount(3);
  });

  await checkScreen(page, 'the menu of a routine', async () => {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(page.getByRole('menuitem', { name: 'Archive routine' })).toBeVisible();
  });

  await checkScreen(page, 'the question before a routine is archived', async () => {
    await page.getByRole('menuitem', { name: 'Archive routine' }).click();
    await expect(page.getByRole('button', { name: 'Archive', exact: true })).toBeVisible();
  });
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();

  await checkScreen(page, 'the settings of a routine with a long name', async () => {
    await chooseInEditorMenu(page, 'Routine settings');
    await expect(page.getByRole('switch', { name: 'When it ends' })).toContainText(morning);
  });
  await page.getByRole('button', { name: 'Back to the routine' }).click();

  await checkScreen(page, 'the tools for selected tasks and routines', async () => {
    await chooseInEditorMenu(page, 'Select');
    await page.getByRole('checkbox', { name: `Select ${longTitle}` }).click();
    const tools = page.getByRole('toolbar', { name: 'Selected items' });
    await expect.poll(() => bottomEdge(tools)).toBe(page.viewportSize()?.height);
  });
  await page.getByRole('button', { name: 'Done', exact: true }).click();

  await checkScreen(page, 'the outline of a routine', async () => {
    await chooseInEditorMenu(page, 'Outline');
    const outline = page.getByRole('dialog', { name: 'Outline' });
    const lines = [morning, cleaning, 'Buy stamps'].map(text => outline.getByText(text).last());
    const [routine, included, step] = await Promise.all(lines.map(readBox));
    expect(included?.x).toBeGreaterThan(routine?.x ?? Infinity);
    expect(step?.x).toBeGreaterThan(included?.x ?? Infinity);
  });

  await checkScreen(page, 'a routine of 20 tasks, opened from a long routine', async () => {
    await page.goto(`/routines/${cleaningId}?trail=${morningId}`);
    await expect(entries.getByRole('listitem')).toHaveCount(20);
    await expect(page.getByRole('link', { name: morning })).toBeVisible();
  });

  await checkScreen(page, 'the page to add a task or a routine', () => openAddPicker(page));

  await test.step('the title of its tasks stays while they scroll', () =>
    expectGroupTitleStays(page, 'Task 0003'));

  await test.step('it colors a match under a moving pointer, and no match while typing', () =>
    expectColorOnlyUnderMovingPointer(page, 'Kitchen'));

  const longBag = 'Pack the bag for the gym '.repeat(8).trim();
  for (const titles of [['Shower', 'Vitamins'], [longBag]]) {
    await checkScreen(page, `the same page after "${titles.join()}" was added with Enter`, () =>
      addInARow(page, page.getByRole('combobox', { name: 'Task, routine, or view' }), titles)
    );
  }
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the refusal of a routine inside a routine', async () => {
    await openAddPicker(page);
    await page.getByRole('combobox', { name: 'Task, routine, or view' }).fill('Kitchen');
    await page.getByRole('option', { name: `Add ${kitchen}` }).click();
    await expect(refusal).toBeVisible();
  });

  await test.step('the red status scrolls back to the refusal', async () => {
    await page.getByRole('button', { name: 'Close' }).click();
    await entries.getByRole('listitem').first().hover();
    await page.mouse.wheel(0, 5000);
    await expect(refusal).not.toBeInViewport();
    await page.getByRole('button', { name: /^Not saved/ }).click();
    await expect(refusal).toBeInViewport({ ratio: 1 });
  });

  await checkScreen(page, 'the question before the refused change is left', async () => {
    await page.getByRole('button', { name: /^Back to / }).click();
    await expect(page.getByRole('button', { name: 'Leave without them' })).toBeVisible();
  });

  await page.getByRole('button', { name: 'Leave without them' }).click();
  await checkViewsInRoutine(page, `Home ${longEnd}`.slice(0, 200).trim());
  await waitForRequestsLeft(page, 110);
  await checkTooLongStepInRoutine(page, `Long ${longEnd}`.slice(0, 200).trim());
  await waitForRequestsLeft(page, 110);
  await page.goto('/routines');
  await checkAddedItems(page, { field: 'Routine name', shortName: 'Garden' });
  await checkBlockPages(page, { longName: morning, routineId: morningId });
  await waitForRequestsLeft(page, 110);

  await checkScreen(page, 'Home on a day with nothing planned', async () => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Add a block' })).toBeVisible();
  });

  await checkScreen(page, 'the bar of a run in overtime on the Tasks page', async () => {
    await startRoutine(page, morning);
    await expect(current.getByRole('heading', { name: longTitle })).toBeVisible();
    await page.clock.fastForward('06:00');
    await expect(overtime).toBeVisible();
    await minimize.click();
    await page.getByRole('tab', { name: 'Tasks' }).click();
    await expect(page.getByRole('list', { name: 'Tasks', exact: true })).toBeVisible();
    await expect(runBar).toContainText(/\+1:0\d/);
    const areas = await readBox(page.getByRole('tablist', { name: 'Areas' }));
    expect(await bottomEdge(runBar)).toBeCloseTo(areas.y, 0);
  });

  await checkScreen(page, 'the bar of a run in the task editor', async () => {
    await openTask(page, dressed);
    await expect(page.getByRole('form', { name: 'Edit task' })).toBeVisible();
    await expect(runBar).toBeVisible();
  });

  await checkScreen(page, 'the bar of a run on the History page', async () => {
    await page.getByRole('tab', { name: 'Progress' }).click();
    await expect(page.getByRole('list', { name: 'History' })).toBeVisible();
    await expect(runBar).toBeVisible();
  });
});

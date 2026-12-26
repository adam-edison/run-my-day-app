import { copyTaskAsNumberedTasks } from '../apps/server/tests/_fixtures/task/many-tasks';
import { createAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { chooseInEditorMenu } from './_fixtures/editor-menu';
import { keptRunControls } from './_fixtures/kept-run';
import { addRoutine, addTask, startRoutine } from './_fixtures/routine-run';
import { openAddPicker } from './_fixtures/routines';
import { checkScreen } from './_fixtures/screen-fit';
import { openTask } from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';

test('nothing on the Routines page, in the routine editor, or around the bar of a running routine is cut off, overlaps, or lies under a bar', async ({
  page,
  testPostgres,
}) => {
  test.setTimeout(90_000);
  const longEnd = 'on gym days with a long meeting and the early train to the city '.repeat(4);
  const longTitle = `Get dressed ${longEnd}`.slice(0, 200).trim();
  const kitchen = `Kitchen routine ${longEnd}`.slice(0, 200).trim();
  const cleaning = `Cleaning routine ${longEnd}`.slice(0, 200).trim();
  const morning = `Morning routine ${longEnd}`.slice(0, 200).trim();
  const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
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
  const cleaningId = await addRoutine(page, cleaning, [stamps]);
  const morningId = await addRoutine(page, morning, [dressed, stamps, { routineId: cleaningId }]);
  for (let number = 1; number <= 7; number += 1) {
    await addRoutine(page, `Routine ${number}`, []);
  }

  await checkScreen(page, 'the Routines page with 10 routines', async () => {
    await page.goto('/routines');
    await expect(page.getByRole('link', { name: morning, exact: true })).toBeAttached();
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

  await checkScreen(page, 'the tools for selected tasks and routines', async () => {
    await chooseInEditorMenu(page, 'Select tasks and routines');
    await page.getByRole('checkbox', { name: `Select ${longTitle}` }).click();
  });
  await page.getByRole('button', { name: 'Done', exact: true }).click();

  await checkScreen(page, 'the outline of a routine', async () => {
    await chooseInEditorMenu(page, 'Outline');
    await expect(page.getByRole('dialog', { name: 'Outline' })).toBeVisible();
  });

  await checkScreen(page, 'the refusal of a routine inside a routine', async () => {
    await page.goto(`/routines/${cleaningId}`);
    await openAddPicker(page);
    await page.getByRole('combobox', { name: 'Task or routine' }).fill('Kitchen');
    await page.getByRole('option', { name: `Add ${kitchen}` }).click();
    await expect(
      page.getByText('An included routine cannot include another routine', { exact: true })
    ).toBeVisible();
  });

  await checkScreen(page, 'the bar of a run in overtime on the Tasks page', async () => {
    const copies = { sourceTitle: 'Buy stamps', count: 12 };
    await copyTaskAsNumberedTasks(testPostgres.settings, copies);
    await startRoutine(page, morning);
    await expect(current.getByRole('heading', { name: longTitle })).toBeVisible();
    await page.clock.fastForward('06:00');
    await expect(overtime).toBeVisible();
    await minimize.click();
    await page.getByRole('tab', { name: 'Tasks' }).click();
    await expect(runBar).toContainText(/\+1:0\d/);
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

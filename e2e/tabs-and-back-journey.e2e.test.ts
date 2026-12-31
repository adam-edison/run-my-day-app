import { createAccount } from './_fixtures/account';
import { notesField, notesRow, openNotesPage } from './_fixtures/notes-page';
import {
  addRoutine,
  addTask as addTaskThroughServer,
  openRunSteps,
  startRoutine,
} from './_fixtures/routine-run';
import { addTabata, openTask, readOutline } from './_fixtures/step-groups';
import { openStep } from './_fixtures/step-list';
import { addTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test('a second tab takes the app over, and the first tab takes it back', async ({
  page,
  context,
}) => {
  await createAccount(page, 'two-tabs@example.com');
  await addTask(page, 'Shower');
  const message = 'Run My Day is open in another tab.';
  const secondTab = await context.newPage();
  await expect(page.getByRole('link', { name: 'Shower', exact: true })).toBeVisible();
  await secondTab.goto('/tasks');
  await secondTab.getByRole('button', { name: 'Use here' }).click();
  await expect(secondTab.getByRole('link', { name: 'Shower', exact: true })).toBeVisible();
  await expect(page.getByText(message)).toBeVisible();
  await page.getByRole('button', { name: 'Use here' }).click();
  await expect(page.getByRole('link', { name: 'Shower', exact: true })).toBeVisible();
  await expect(secondTab.getByText(message)).toBeVisible();
  await secondTab.close();
});

test('Back of the browser leaves a step, the Notes page, a routine, and a finished run one page at a time', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.clock.install();
  await createAccount(page, 'browser-back@example.com');

  await test.step('Back leaves the page of a step after a reload', async () => {
    const tabata = await addTabata(page, 8);
    await openTask(page, tabata);
    await openStep(page, 'Set break');
    await page.getByRole('textbox', { name: 'Step name' }).fill('Water break');
    await expect
      .poll(() => readOutline(page, tabata))
      .toEqual(['Round x 8: Work, Rest', 'Water break']);
    await page.reload();
    await expect(page.getByRole('textbox', { name: 'Step name' })).toHaveValue('Water break');
    await page.goBack();
    await expect(page.getByRole('button', { name: 'Settings of Water break' })).toBeVisible();
  });

  await test.step('Back leaves the Notes page with its changes', async () => {
    const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');
    await title.fill('Evening workout');
    await openNotesPage(page);
    await notesField(page).fill('Bring a towel');
    await page.goBack();
    await expect(title).toHaveValue('Evening workout');
    await expect(notesRow(page)).toHaveAccessibleName('Notes, Bring a towel, 0 comments');
    await expect(page.getByText('All changes saved')).toBeVisible();
  });

  await test.step('Back and Forward keep the new name of a routine', async () => {
    const name = page.getByRole('textbox', { name: 'Name' });
    const kitchen = await addRoutine(page, 'Kitchen routine', []);
    await addRoutine(page, 'House reset', [{ routineId: kitchen }]);
    await page.goto('/routines');
    await page.getByRole('link', { name: 'House reset' }).click();
    await name.fill('Sunday reset');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('link', { name: /^Kitchen routine, Included routine/ }).click();
    await expect(name).toHaveValue('Kitchen routine');
    await page.reload();
    await expect(page.getByRole('link', { name: 'Sunday reset' })).toBeVisible();
    await page.goBack();
    await expect(name).toHaveValue('Sunday reset');
    await page.goBack();
    await expect(page.getByRole('link', { name: 'Sunday reset' })).toBeVisible();
    await page.goForward();
    await expect(name).toHaveValue('Sunday reset');
  });

  await test.step('Back after a run shows its end and starts no new run', async () => {
    const complete = page.getByRole('heading', { name: 'Morning routine complete' });
    await addRoutine(page, 'Morning routine', [
      await addTaskThroughServer(page, {
        title: 'Stretch',
        steps: [{ title: 'Stretch', estimateSeconds: 300, waitForDone: false }],
      }),
    ]);
    await startRoutine(page, 'Morning routine');
    await openRunSteps(page);
    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Step 1 of 1' })).toBeVisible();
    await page.clock.fastForward('05:01');
    await expect(complete).toBeVisible();
    await page.getByRole('button', { name: 'Back to routines' }).click();
    await expect(page).toHaveURL('/routines');
    await page.goBack();
    await expect(page).toHaveURL(/\/run$/);
    await expect(complete).toBeVisible();
    await expect(page.getByText('No task in this routine plays now.')).toHaveCount(0);
  });
});

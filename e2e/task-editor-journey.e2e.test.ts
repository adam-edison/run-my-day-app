import { createAccount } from './_fixtures/account';
import {
  chooseCustom,
  chooseInField,
  everyField,
  setRepeatButton,
  unitBox,
} from './_fixtures/custom-repeat';
import { dayFromToday } from './_fixtures/dates';
import { dueRow, repeatRow, toDueRowName } from './_fixtures/detail-rows';
import { dueDateDialog } from './_fixtures/due';
import { chooseInEditorMenu } from './_fixtures/editor-menu';
import {
  commentRows,
  leaveNotesPage,
  notesField,
  notesRow,
  openNotesPage,
  writeComment,
} from './_fixtures/notes-page';
import { readSettledTops } from './_fixtures/insert-place';
import { addTask } from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { dragRowThroughEdge } from './_fixtures/step-drag';
import { openTask, readOutline } from './_fixtures/step-groups';
import { closeStep, fillNewStep, openStep } from './_fixtures/step-list';
import { completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ colorScheme: 'light' });

test.describe('the task editor from its rows to its notes', () => {
  test('opens and changes a step, drags the last step to the top, groups and collapses two steps, and inserts a step', async ({
    page,
  }, testInfo) => {
    const saved = page.getByText('All changes saved');
    const bottomBar = page.getByRole('tablist', { name: 'Areas' });
    const rows = page.getByRole('list', { name: 'Steps' }).getByRole('listitem');
    const selecting = page.getByRole('toolbar', { name: 'Selected steps' });
    await createAccount(page, 'editor-journey-steps@example.com');
    const task = await addTask(page, {
      title: 'Morning workout',
      status: 'ready',
      notes: 'Go easy on the left knee.',
      steps: [
        { title: 'Warm up', estimateSeconds: 300 },
        { title: 'Squats', estimateSeconds: 180 },
        { title: 'Push-ups', estimateSeconds: 180 },
        { title: 'Rest', estimateSeconds: 60 },
        { title: 'Lunges', estimateSeconds: 180 },
        { title: 'Plank', estimateSeconds: 60 },
        { title: 'Pull-ups', estimateSeconds: 120 },
        { title: 'Sit-ups', estimateSeconds: 120 },
        { title: 'Burpees', estimateSeconds: 120 },
        { title: 'Jump rope', estimateSeconds: 300 },
        { title: 'Walk', estimateSeconds: 300 },
        { title: 'Stretch', estimateSeconds: 420 },
      ],
    });
    await openTask(page, task);
    await expect(rows).toHaveCount(12);
    await savePullRequestScreenshot(page, testInfo, '01-task-page');

    await openStep(page, 'Squats');
    await page.getByRole('button', { name: 'Loops, 1' }).click();
    await page.keyboard.type('3');
    await page.keyboard.press('Enter');
    await page.getByRole('switch', { name: 'Wait for done' }).click();
    await savePullRequestScreenshot(page, testInfo, '02-page-of-a-step');
    await closeStep(page);
    await expect(saved).toBeVisible();
    await expect(rows.nth(1).getByRole('img', { name: 'Loops: 3' })).toBeVisible();
    await expect(rows.nth(1).getByRole('img', { name: 'Waits for done' })).toBeVisible();

    await dragRowThroughEdge(page, { name: 'Stretch', edge: 'top', target: 'Warm up' });
    await expect
      .poll(async () => (await readOutline(page, task)).slice(0, 2))
      .toEqual(['Stretch', 'Warm up']);

    await chooseInEditorMenu(page, 'Select steps');
    await expect(bottomBar).toBeHidden();
    await page.getByRole('checkbox', { name: 'Select Squats' }).click();
    await page.getByRole('checkbox', { name: 'Select Push-ups' }).click();
    await savePullRequestScreenshot(page, testInfo, '03-selecting-steps');
    await selecting.getByRole('button', { name: 'Group selected steps' }).click();
    await selecting.getByRole('button', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Collapse Group 1' }).click();
    await expect(page.getByRole('button', { name: 'Settings of Squats' })).toHaveCount(0);
    await expect(page.getByText('12 min', { exact: true })).toBeVisible();

    await chooseInEditorMenu(page, 'Insert between steps');
    await savePullRequestScreenshot(page, testInfo, '04-inserting-between-steps');
    await page.getByRole('button', { name: 'Insert before the group Group 1' }).click();
    await savePullRequestScreenshot(page, testInfo, '05-adding-a-step');
    await fillNewStep(page, { name: 'Drink water' });
    await expect(bottomBar).toBeVisible();
    await expect
      .poll(async () => (await readOutline(page, task)).slice(0, 4))
      .toEqual(['Stretch', 'Warm up', 'Drink water', 'Group 1 x 1: Squats, Push-ups']);
    await readSettledTops(page);
    await savePullRequestScreenshot(page, testInfo, '06-inserted-step-above-a-collapsed-group');
  });

  test('sets an optional date and a custom repeat, writes notes and a comment, shows the dark theme, and completes the task', async ({
    page,
  }, testInfo) => {
    const dialog = dueDateDialog(page);
    const setDate = dialog.getByRole('button', { name: 'Set date' });
    await createAccount(page, 'editor-journey-details@example.com');
    await openTask(
      page,
      await addTask(page, {
        title: 'Morning workout',
        status: 'ready',
        steps: [
          { title: 'Warm up', estimateSeconds: 300 },
          { title: 'Squats', estimateSeconds: 180 },
        ],
      })
    );

    await dueRow(page).click();
    await dialog.getByRole('button', { name: /^Tomorrow / }).click();
    await dialog.getByRole('switch', { name: 'Optional' }).click();
    await savePullRequestScreenshot(page, testInfo, '07-due-page');
    await setDate.click();
    await expect(dueRow(page)).toHaveAccessibleName(`${toDueRowName(dayFromToday(1))}, optional`);

    await dueRow(page).click();
    await dialog.getByLabel('Date', { exact: true }).fill('2099-01-06');
    await chooseCustom(page, "Doesn't repeat");
    await everyField(page).fill('2');
    await chooseInField(page, unitBox(page, 'Days'), 'Weeks');
    await dialog.getByRole('checkbox', { name: 'Thursday' }).click();
    await savePullRequestScreenshot(page, testInfo, '08-custom-repeat-page');
    await setRepeatButton(page).click();
    await setDate.click();
    await expect(repeatRow(page)).toHaveAccessibleName('Repeat, Every 2 weeks on Tue, Thu');

    await openNotesPage(page);
    await notesField(page).fill(
      'Go easy on the left knee.\n\n- Use the blue mat\n- Keep the **back straight**'
    );
    await writeComment(page, 'Felt strong today');
    await expect(commentRows(page).getByText('Felt strong today')).toBeVisible();
    const notes = page.getByRole('region', { name: 'Notes' });
    await expect(notes.getByRole('listitem')).toHaveText([/Use the blue mat/, /Keep the/]);
    await expect(notes.getByText('back straight')).toBeVisible();
    await savePullRequestScreenshot(page, testInfo, '09-notes-and-comments');
    await leaveNotesPage(page);
    await expect(notesRow(page)).toHaveAccessibleName(
      'Notes, Go easy on the left knee., 1 comment'
    );

    await page.emulateMedia({ colorScheme: 'dark' });
    await savePullRequestScreenshot(page, testInfo, '10-task-page-dark');
    await page.emulateMedia({ colorScheme: 'light' });

    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('group', { name: /^Last done, / })).toBeVisible();
  });

  test('shows a task that is set to Done in normal text with no editing control, and keeps its status control', async ({
    page,
  }, testInfo) => {
    const title = page.getByRole('heading', { name: 'Call the insurance company' });
    await createAccount(page, 'editor-journey-done@example.com');
    await openTask(
      page,
      await addTask(page, {
        title: 'Call the insurance company',
        status: 'ready',
        steps: [
          { title: 'Find the policy number', estimateSeconds: 120 },
          { title: 'Write down the answer', estimateSeconds: 60 },
        ],
      })
    );

    await completeAllSteps(page, 'Ready');

    await expect(page.getByText('Done, read-only')).toBeVisible();
    await expect(title.last()).toBeVisible();
    await expect(page.getByRole('textbox')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Add', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeEnabled();
    await savePullRequestScreenshot(page, testInfo, '11-done-task');
  });
});

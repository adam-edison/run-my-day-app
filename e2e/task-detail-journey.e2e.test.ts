import { createAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate, toShortWeekdayName } from './_fixtures/dates';
import {
  dueRow,
  endsRow,
  readRowPlaces,
  repeatRow,
  toDueRowName,
  toFullDayText,
} from './_fixtures/detail-rows';
import { dueDateDialog, setRepeatCount } from './_fixtures/due';
import { addRoutine, addTask } from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { dragRow, openTask } from './_fixtures/step-groups';
import { chooseStatus, completeAllSteps, readStepTitles } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('task details from the editor to the task list', () => {
  test('sets the details and the steps of a task in the editor, and shows the same details in its row, after it is completed once, and after it is canceled', async ({
    page,
  }, testInfo) => {
    const past = dayFromToday(-3);
    const next = dayFromToday(-2);
    const today = dayFromToday(0);
    const yellow = 'rgb(255, 210, 31)';
    const dialog = dueDateDialog(page);
    const saved = page.getByText('All changes saved');
    const stamps = page.getByRole('link', { name: 'Buy stamps', exact: true });
    const water = page.getByRole('link', { name: /^Water plants/ });
    const lengthDialog = page.getByRole('dialog', { name: 'Step length' });
    await createAccount(page, 'detail-journey@example.com');
    await addTask(page, { title: 'Buy stamps' });
    await addTask(page, { title: 'Water plants', status: 'ready' });
    await page.reload();

    await expect(stamps.getByText('No due date', { exact: true })).toBeVisible();
    await expect(stamps.getByText("Doesn't repeat", { exact: true })).toBeVisible();
    await expect(stamps.getByText('1 step · 5 min', { exact: true })).toBeVisible();
    await expect(stamps.getByRole('img', { name: 'No priority' })).toHaveCount(0);
    await savePullRequestScreenshot(page, testInfo, '01-tasks-with-no-details');

    await water.click();
    await page.getByRole('button', { name: 'Priority, No priority' }).click();
    await page.getByRole('menuitem', { name: 'P2 - High' }).click();
    const priority = page.getByRole('button', { name: 'Priority, P2 - High' });
    await expect(priority.locator('svg path').first()).toHaveCSS('fill', yellow);
    await dueRow(page).click();
    await dialog.getByLabel('Date', { exact: true }).fill(toIsoDate(past));
    await dialog.getByLabel('Time', { exact: true }).fill('08:00');
    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await setRepeatCount(page, 'Never', '3');
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(dueRow(page)).toHaveAccessibleName(`${toDueRowName(past, '08:00')}, overdue`);
    await expect(repeatRow(page)).toHaveAccessibleName('Repeat, Daily');
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 3 left');
    await expect(saved).toBeVisible();
    await savePullRequestScreenshot(page, testInfo, '02-details-in-the-editor');

    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('textbox', { name: 'Step 2', exact: true }).fill('Fill the can');
    await expect(saved).toBeVisible();
    await dragRow(page, { name: 'Fill the can', to: 'Water plants', offset: -20 });
    await expect.poll(() => readStepTitles(page)).toEqual(['Fill the can', 'Water plants']);
    await page.getByRole('button', { name: /^Change the length of Fill the can, / }).click();
    await expect(lengthDialog.getByLabel('Length', { exact: true })).toBeFocused();
    await page.keyboard.type('200');
    await page.keyboard.press('Enter');
    await expect(
      page.getByRole('button', { name: 'Change the length of Fill the can, 2 min' })
    ).toBeVisible();
    await expect(page.getByText('2 steps · 7 min', { exact: true })).toBeVisible();
    await expect(saved).toBeVisible();
    await savePullRequestScreenshot(page, testInfo, '03-steps-after-the-drag-and-the-new-length');

    await page.getByRole('button', { name: 'Back' }).click();
    await expect(
      water.getByRole('img', { name: `${toShortWeekdayName(past)} 08:00, overdue`, exact: true })
    ).toBeVisible();
    await expect(water.getByText('daily', { exact: true })).toBeVisible();
    await expect(water.getByText('3 left', { exact: true })).toBeVisible();
    await expect(water.getByText('2 steps · 7 min', { exact: true })).toBeVisible();
    await expect(water.getByText('P2', { exact: true })).toBeVisible();
    expect(
      await readRowPlaces(water, {
        title: 'Water plants',
        due: `${toShortWeekdayName(past)} 08:00`,
        repeat: 'daily',
      })
    ).toEqual(
      await readRowPlaces(stamps, {
        title: 'Buy stamps',
        due: 'No due date',
        repeat: "Doesn't repeat",
      })
    );
    await savePullRequestScreenshot(page, testInfo, '04-same-details-in-the-list');

    await water.click();
    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('group', { name: /^Last done, / })).toHaveAccessibleName(
      `Last done, ${toFullDayText(today)}`
    );
    await expect(endsRow(page)).toHaveAccessibleName('Ends, After 3 times, 2 left');
    await expect(dueRow(page)).toHaveAccessibleName(`${toDueRowName(next, '08:00')}, overdue`);
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await savePullRequestScreenshot(page, testInfo, '05-last-done-and-times-left');

    await chooseStatus(page, 'Ready', 'Canceled');
    await page.getByRole('button', { name: 'Cancel task' }).click();
    await expect(page.getByRole('button', { name: 'Status, Canceled' })).toBeVisible();
    await expect(dueRow(page)).toHaveAccessibleName(toDueRowName(next, '08:00'));
    await savePullRequestScreenshot(page, testInfo, '06-canceled-is-not-overdue');
  });

  test('shows the same step total in the editor, the task list, and a routine after two steps join a group with 3 loops', async ({
    page,
  }) => {
    const past = dayFromToday(-3);
    const row = page.getByRole('link', { name: 'Stretch', exact: true });
    await createAccount(page, 'detail-journey-group@example.com');
    const task = await addTask(page, {
      title: 'Stretch',
      due: { date: toIsoDate(past), time: null, isOptional: false },
      steps: [
        { title: 'Reach', estimateSeconds: 120 },
        { title: 'Hold', estimateSeconds: 300 },
      ],
    });
    const routineId = await addRoutine(page, 'Morning', [task]);
    await openTask(page, task);

    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select Reach' }).click();
    await page.getByRole('checkbox', { name: 'Select Hold' }).click();
    await page.getByRole('button', { name: 'Group selected steps' }).click();
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await page.getByRole('button', { name: 'Change the loop count of Group 1, 1 loop' }).click();
    await page.getByRole('button', { name: '3', exact: true }).click();
    await page.getByRole('button', { name: 'OK' }).click();
    await expect(page.getByText('2 steps · 21 min', { exact: true })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();

    for (const path of ['/tasks', `/routines/${routineId}`]) {
      await page.goto(path);
      await expect(row.getByText('2 steps · 21 min', { exact: true })).toBeVisible();
      await expect(row.getByText("Doesn't repeat", { exact: true })).toBeVisible();
      await expect(
        row.getByRole('img', { name: `${toShortWeekdayName(past)}, overdue`, exact: true })
      ).toBeVisible();
    }
  });
});

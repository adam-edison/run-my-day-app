import { fillNewAccount } from './_fixtures/account';
import { dayFromToday, toIsoDate, toShortWeekdayName, toWeekdayName } from './_fixtures/dates';
import { dueDateDialog, pressCalendarDay } from './_fixtures/due';
import { readTaskRowLayout } from './_fixtures/task-row-layout';
import { addAndOpenTask } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow } from './_fixtures/detail-rows';

test.use({ viewport: { width: 1280, height: 800 } });

test.describe('repeat in the task list', () => {
  test('shows the due date and then the repeat as the repeat changes, is undone, and is cleared, and fits at desktop and phone width', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'task-list-repeat@example.com',
      password: 'a-long-test-password',
    };
    const tomorrow = dayFromToday(1);
    const weekly = toShortWeekdayName(tomorrow);
    const dialog = dueDateDialog(page);
    const dueDate = dueRow(page);
    const openDialog = dueRow(page);
    const setDate = dialog.getByRole('button', { name: 'Set date' });
    const saved = page.getByText('All changes saved');
    const backToTasks = page.getByRole('button', { name: 'Back' });
    const plants = page.getByRole('link', { name: 'Water plants', exact: true });
    const stamps = page.getByRole('link', { name: 'Buy stamps', exact: true });
    const plantsRepeat = plants.getByRole('img', { name: /^Repeats / });
    const plantsDue = plants.getByText('Tomorrow', { exact: true });
    const stampsDue = stamps.getByText('Tomorrow', { exact: true });
    const plantsEstimate = plants.getByText(/^\d+ steps? · /);
    const stampsEstimate = stamps.getByText(/^\d+ steps? · /);
    const plantsIcon = plantsRepeat.locator('svg');
    const plantsDaily = plantsRepeat.getByText('daily', { exact: true });
    const plantsWeekly = plantsRepeat.getByText(weekly, { exact: true });
    const dailyRow = {
      row: plants,
      lines: [
        [plantsDue, plantsEstimate],
        [plantsIcon, plantsDaily],
      ],
    };
    const weeklyRow = {
      row: plants,
      lines: [
        [plantsDue, plantsEstimate],
        [plantsIcon, plantsWeekly],
      ],
    };
    const stampsRow = { row: stamps, lines: [[stampsDue, stampsEstimate]] };
    const allLaidOut = {
      isRowOnScreen: true,
      isPageInsideScreenWidth: true,
      arePartsInsideRow: true,
      arePartsSideBySide: true,
      areLinePartsCentered: true,
      areLinesStacked: true,
      isEachPartOnOneLine: true,
    };

    await page.goto('/create-account');
    await fillNewAccount(page, account);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();

    await page.getByLabel('Task title').fill('Water plants');
    await page.getByLabel('Task title').press('Enter');
    await expect(plants).toBeVisible();
    await expect(plantsDue).toHaveCount(0);
    await expect(plantsRepeat).toHaveCount(0);

    await plants.click();
    await dueDate.click();
    await expect(dialog).toBeVisible();

    await pressCalendarDay(dialog, tomorrow);
    await expect(dialog.getByLabel('Date', { exact: true })).toHaveValue(toIsoDate(tomorrow));
    await expect(dialog.getByRole('button', { name: 'Repeat, Does not repeat' })).toBeVisible();

    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await expect(dialog.getByRole('button', { name: 'Repeat, Daily' })).toBeVisible();

    await setDate.click();
    await expect(dialog).toBeHidden();
    await expect(saved).toBeVisible();

    await backToTasks.click();
    await expect(plantsRepeat).toHaveAccessibleName('Repeats daily');
    await expect(plantsDaily).toBeVisible();
    await expect(plantsDue).toBeVisible();
    expect(await readTaskRowLayout(page, dailyRow)).toEqual(allLaidOut);

    await addAndOpenTask(page, 'Buy stamps');
    await openDialog.click();
    await pressCalendarDay(dialog, tomorrow);
    await setDate.click();
    await expect(saved).toBeVisible();

    await backToTasks.click();
    await expect(stampsDue).toBeVisible();
    await expect(stamps.getByRole('img', { name: /^Repeats / })).toHaveCount(0);
    expect(await readTaskRowLayout(page, stampsRow)).toEqual(allLaidOut);

    await plants.click();
    await openDialog.click();
    await dialog.getByRole('button', { name: 'Repeat, Daily' }).click();
    await page.getByRole('radio', { name: `Weekly on ${toWeekdayName(tomorrow)}` }).click();
    await setDate.click();
    await expect(saved).toBeVisible();

    await backToTasks.click();
    await expect(plantsRepeat).toHaveAccessibleName(`Repeats ${weekly}`);
    await expect(plantsDue).toBeVisible();
    expect(await readTaskRowLayout(page, weeklyRow)).toEqual(allLaidOut);

    await plants.click();
    await openDialog.click();
    await dialog.getByRole('button', { name: 'Remove the repeat' }).click();
    await setDate.click();
    await expect(saved).toBeVisible();

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(saved).toBeVisible();
    await openDialog.click();
    await expect(
      dialog.getByRole('button', { name: `Repeat, Weekly on ${toWeekdayName(tomorrow)}` })
    ).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(dialog).toBeHidden();

    await backToTasks.click();
    await expect(plantsRepeat).toHaveAccessibleName(`Repeats ${weekly}`);
    await expect(plantsWeekly).toBeVisible();

    await plants.click();
    await page.getByRole('button', { name: 'Clear the due date' }).click();
    await expect(dueDate).toHaveAccessibleName('Due, No due date');
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(plants).toBeVisible();
    await expect(plantsDue).toHaveCount(0);
    await expect(plantsRepeat).toHaveCount(0);

    await page.setViewportSize({ width: 390, height: 844 });
    await plants.click();
    await openDialog.click();
    await pressCalendarDay(dialog, tomorrow);
    await dialog.getByRole('button', { name: 'Repeat, Does not repeat' }).click();
    await page.getByRole('radio', { name: 'Daily' }).click();
    await setDate.click();
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(plantsRepeat).toHaveAccessibleName('Repeats daily');
    await expect(plantsDue).toBeVisible();
    expect(await readTaskRowLayout(page, dailyRow)).toEqual(allLaidOut);
    expect(await readTaskRowLayout(page, stampsRow)).toEqual(allLaidOut);

    await page.reload();
    await expect(plantsRepeat).toHaveAccessibleName('Repeats daily');
    await expect(plantsDaily).toBeVisible();
  });
});

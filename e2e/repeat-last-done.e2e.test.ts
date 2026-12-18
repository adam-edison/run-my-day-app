import { fillNewAccount } from './_fixtures/account';
import {
  addDays,
  dayFromToday,
  toIsoDate,
  toShortDayLabel,
  toShortWeekdayName,
  toWeekdayName,
} from './_fixtures/dates';
import { chooseDueDateWithRepeat, dueDateDialog } from './_fixtures/due';
import { isAbove } from './_fixtures/boxes';
import { readTaskRowLayout } from './_fixtures/layout';
import { readCrowdedTaskRowLayout } from './_fixtures/task-row-layout';
import { addTaskWithLoopedStepsThroughApi, completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const crowdedLaidOut = {
  isRowOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsInsideRow: true,
  arePartsApart: true,
  isEachPartOnOneLine: true,
};

const laidOut = {
  isRowOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsInsideRow: true,
  arePartsSideBySide: true,
  areLinePartsCentered: true,
  isEachPartOnOneLine: true,
};

test.describe('the last done date of a repeating task', () => {
  test('shows today as the last done date after a completion, leaves it out after an undo and without a repeat, keeps it after a reload, and fits at phone width below the due date and at desktop width beside it', async ({
    page,
  }) => {
    const today = dayFromToday(0);
    const weekday = toShortWeekdayName(today);
    const lastDoneText = `last done ${toShortDayLabel(today)}`;
    const dialog = dueDateDialog(page);
    const saved = page.getByText('All changes saved');
    const backToTasks = page.getByRole('button', { name: 'Back' });
    const plants = page.getByRole('link', { name: 'Water the plants', exact: true });
    const plantsRepeat = plants.getByRole('img', { name: `Repeats ${weekday}`, exact: true });
    const plantsLastDone = plants.getByText(/^last done /);
    const plantsDue = plants.getByText(toShortDayLabel(addDays(today, 7)), { exact: true });
    const completedToast = page.getByText(/^Completed\. Next due /);
    const plantsRow = {
      row: plants,
      lineParts: [
        plantsDue,
        plantsRepeat.locator('svg'),
        plantsRepeat.getByText(weekday, { exact: true }),
        plantsLastDone,
      ],
      estimate: plants.getByText(/^\d+ h \d+ min$/),
    };

    await page.goto('/create-account');
    await fillNewAccount(page, {
      name: 'Ada',
      email: 'repeat-last-done@example.com',
      password: 'a-long-test-password',
    });
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByLabel('Task title')).toBeVisible();
    const plantsId = await addTaskWithLoopedStepsThroughApi(page, 'Water the plants', [
      { title: 'Water', estimateSeconds: 5400, loopCount: 1 },
    ]);
    await page.goto('/tasks/' + plantsId);
    await chooseDueDateWithRepeat(page, toIsoDate(today), `Weekly on ${toWeekdayName(today)}`);
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(plantsRepeat).toBeVisible();
    await expect(plantsLastDone).toHaveCount(0);

    await plants.click();
    await completeAllSteps(page, 'Ready');
    await expect(completedToast).toBeVisible();
    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(plantsRepeat).toBeVisible();
    await expect(plantsLastDone).toHaveCount(0);

    await plants.click();
    const startedAt = Date.now();
    await completeAllSteps(page, 'Ready');
    await expect(completedToast).toBeVisible();
    await expect
      .poll(async () => {
        const list = await page.request.get('/api/tasks', {
          headers: { 'X-CSRF-Token': 'orpc' },
        });
        const [{ lastCompletedAt }] = await list.json();
        return Math.abs(Date.parse(lastCompletedAt) - startedAt) < 60_000;
      })
      .toBe(true);

    await backToTasks.click();
    await expect(plantsLastDone).toHaveText(lastDoneText);
    const phoneRow = { row: plants, parts: [...plantsRow.lineParts, plantsRow.estimate] };
    await expect.poll(() => readCrowdedTaskRowLayout(page, phoneRow)).toEqual(crowdedLaidOut);
    expect(await isAbove(plantsDue, plantsLastDone)).toBe(true);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readTaskRowLayout(page, plantsRow)).toEqual(laidOut);

    await page.reload();
    await expect(plantsLastDone).toHaveText(lastDoneText);

    await plants.click();
    await page.getByRole('button', { name: 'Open the due date dialog' }).click();
    await dialog.getByRole('button', { name: 'Remove the repeat' }).click();
    await dialog.getByRole('button', { name: 'Set date' }).click();
    await expect(saved).toBeVisible();
    await backToTasks.click();
    await expect(plants.getByRole('img', { name: /^Repeats / })).toHaveCount(0);
    await expect(plantsLastDone).toHaveCount(0);
  });
});

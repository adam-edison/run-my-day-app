import { createAccount } from './_fixtures/account';
import { isEachInside, isInsideScreen } from './_fixtures/boxes';
import {
  addRoutine,
  addTask,
  readRunScreenLayout,
  readTask,
  startRoutine,
  toTimesSpent,
} from './_fixtures/routine-run';
import { historyField, openHistoryEntry } from './_fixtures/history';
import { readStepRowsLayout } from './_fixtures/step-layout';
import { openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const runLaidOut = {
  isPageInsideScreenWidth: true,
  arePartsOnScreen: true,
  arePartsApart: true,
  areTextsInsideTheirCards: true,
};

const rowsLaidOut = {
  areRowsInsideScreenWidth: true,
  areLoopButtonsBesideMoveButtons: true,
  areLengthButtonsAboveLoopButtons: true,
  arePartsApart: true,
  summaryLineCount: 1,
};

test.describe('wait for done', () => {
  test('turns on wait for done for a step, keeps it after a reload, and shows the change in History', async ({
    page,
  }) => {
    const packSettings = page.getByRole('button', { name: /^Step settings of Pack gym bag/ });
    const shoesSettings = page.getByRole('button', { name: /^Step settings of Put on shoes/ });
    const dialog = page.getByRole('dialog', { name: 'Pack gym bag' });
    const waitForDone = dialog.getByRole('switch', { name: 'Wait for done' });
    await createAccount(page, 'wait-for-done-setting@example.com');
    const task = await addTask(page, {
      title: 'Get ready for the gym',
      steps: [
        { title: 'Pack gym bag', estimateSeconds: 30 },
        { title: 'Put on shoes', estimateSeconds: 30 },
      ],
    });
    await page.goto(`/tasks/${task.id}`);

    await expect(packSettings).toHaveAccessibleName('Step settings of Pack gym bag');
    await expect.poll(() => readStepRowsLayout(page)).toEqual(rowsLaidOut);

    await packSettings.click();

    await expect(waitForDone).not.toBeChecked();
    expect(await isInsideScreen(page, dialog)).toBe(true);
    expect(
      await isEachInside(dialog.getByRole('switch').or(dialog.getByRole('button')), dialog)
    ).toBe(true);

    await waitForDone.click();

    await expect(waitForDone).toBeChecked();

    await dialog.getByRole('button', { name: 'Close' }).click();

    await expect(dialog).toBeHidden();
    await expect(packSettings).toHaveAccessibleName(
      'Step settings of Pack gym bag, waits for done'
    );
    await expect(shoesSettings).toHaveAccessibleName('Step settings of Put on shoes');
    await expect(page.getByText('All changes saved')).toBeVisible();
    await expect.poll(() => readStepRowsLayout(page)).toEqual(rowsLaidOut);

    await page.reload();

    await expect(packSettings).toHaveAccessibleName(
      'Step settings of Pack gym bag, waits for done'
    );

    await openHistory(page);

    const entry = await openHistoryEntry(page, { title: 'Pack gym bag', change: 'Edited' });
    await expect(historyField(entry, 'Wait for done')).toHaveText('Wait for doneBeforeOffAfterOn');
  });

  test('runs a step with wait for done into overtime, confirms it done at +2:15, and finds the task Done with the overtime in its real time', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const overtime = page.getByRole('timer', { name: /overtime$/ });
    const timeLeft = page.getByRole('timer', { name: 'Time left' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await page.clock.install();
    await createAccount(page, 'wait-for-done-run@example.com');
    const task = await addTask(page, {
      title: 'Get ready for the gym',
      steps: [
        { title: 'Pack gym bag', estimateSeconds: 30 },
        { title: 'Put on shoes', estimateSeconds: 30 },
      ],
    });
    await page.goto(`/tasks/${task.id}`);
    await page.getByRole('button', { name: 'Step settings of Pack gym bag' }).click();
    await page.getByRole('switch', { name: 'Wait for done' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
    await expect
      .poll(async () => (await readTask(page, task)).steps.map(step => step.waitForDone))
      .toEqual([true, false]);
    await addRoutine(page, 'Gym routine', [task]);
    await startRoutine(page, 'Gym routine');

    await expect(current.getByRole('heading', { name: 'Pack gym bag' })).toBeVisible();
    await expect(timeLeft).toHaveText('0:30');

    await page.clock.fastForward('00:31');

    await expect(current.getByText('Step 1 of 2')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Pack gym bag' })).toBeVisible();
    await expect(overtime).toHaveText(/^\+0:0\d$/);
    await expect(timeLeft).toHaveCount(0);

    await page.clock.fastForward('02:14');

    await expect(overtime).toHaveText('+2:15');
    await expect(overtime).toHaveAccessibleName('2 minutes 15 seconds overtime');
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runLaidOut);

    await done.click();

    await expect(current.getByText('Step 2 of 2')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Put on shoes' })).toBeVisible();
    await expect(timeLeft).toHaveText('0:30');
    await expect(overtime).toHaveCount(0);
    await expect.poll(async () => toTimesSpent(await readTask(page, task))[0]).not.toBeNull();

    await page.clock.fastForward('00:31');

    await expect(page.getByRole('heading', { name: 'Gym routine complete' })).toBeVisible();
    await expect.poll(async () => (await readTask(page, task)).status).toBe('done');
    const [packSeconds, shoesSeconds] = toTimesSpent(await readTask(page, task));
    expect(packSeconds).toBeGreaterThanOrEqual(165);
    expect(packSeconds).toBeLessThan(175);
    expect(shoesSeconds).toBe(30);
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('keeps a last step with wait for done in overtime until Done, then completes the run', async ({
    page,
  }) => {
    const overtime = page.getByRole('timer', { name: /overtime$/ });
    await page.clock.install();
    await createAccount(page, 'wait-for-done-last@example.com');
    const task = await addTask(page, {
      title: 'Lock the door',
      steps: [{ title: 'Lock the door', estimateSeconds: 30, waitForDone: true }],
    });
    await addRoutine(page, 'Leave home', [task]);
    await startRoutine(page, 'Leave home');
    await expect(page.getByRole('timer', { name: 'Time left' })).toHaveText('0:30');

    await page.clock.fastForward('05:00');

    await expect(overtime).toHaveText(/^\+4:3\d$/);
    await expect(page.getByRole('heading', { name: 'Leave home complete' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Leave home complete' })).toBeVisible();
    await expect.poll(async () => (await readTask(page, task)).status).toBe('done');
  });

  test('fits the run screen in overtime with the longest names', async ({ page }) => {
    const longTitle = `Get ready ${'for the early gym class downtown '.repeat(7)}`
      .slice(0, 200)
      .trim();
    const longStep = `Pack ${'the gym bag with shoes and a towel '.repeat(6)}`.slice(0, 200).trim();
    const longName = `Gym routine ${'before the early train on weekdays '.repeat(3)}`.trim();
    await page.clock.install();
    await createAccount(page, 'wait-for-done-fit@example.com');
    const task = await addTask(page, {
      title: longTitle,
      steps: [
        { title: longStep, estimateSeconds: 30, waitForDone: true },
        { title: 'Put on shoes', estimateSeconds: 30 },
      ],
    });
    await addRoutine(page, longName, [task]);
    await startRoutine(page, longName);
    await expect(page.getByRole('timer', { name: 'Time left' })).toHaveText('0:30');

    await page.clock.fastForward('01:00:31');

    await expect(page.getByRole('timer', { name: /overtime$/ })).toHaveText(/^\+1:00:0\d$/);
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runLaidOut);
    await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeInViewport({
      ratio: 1,
    });
  });
});

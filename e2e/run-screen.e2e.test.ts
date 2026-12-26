import { createAccount } from './_fixtures/account';
import { isPageInsideScreenWidth, readBox } from './_fixtures/boxes';
import { keptRunControls } from './_fixtures/kept-run';
import {
  expectStepNumber,
  findNextStep,
  openRunSteps,
  readRunScreenLayout,
  readRunStepsLayout,
  startRoutine,
} from './_fixtures/routine-run';
import {
  addWorkoutRoutine,
  readShownStyle,
  runScreenLaidOut,
  runStepsLaidOut,
} from './_fixtures/run-screen';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { finishRunSteps } from './_fixtures/step-groups';
import { openAddWindow } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { darkBackground, lightBackground, readPageBackground } from './_fixtures/theme';

test.use({ timezoneId: 'America/New_York', colorScheme: 'light' });

test.describe('the run screen in the phone design', () => {
  test('runs a routine from the first step to the end with a pause, the page of steps, a task added on another page, and the dark theme', async ({
    page,
  }, testInfo) => {
    test.setTimeout(60_000);
    const { current, timeLeft, done, pause, resume, minimize, tasksTab, runBar } =
      keptRunControls(page);
    const stop = page.getByRole('button', { name: 'Stop', exact: true });
    const nextStep = findNextStep(page);
    await page.clock.install({ time: new Date('2026-12-21T12:00:00.000Z') });
    await createAccount(page, 'run-screen@example.com');
    await addWorkoutRoutine(page);
    await startRoutine(page, 'Morning routine');

    await expect(page.getByRole('heading', { level: 1, name: 'Morning routine' })).toBeVisible();
    await expect(page.getByText('ends 07:20')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Drink water' })).toBeVisible();
    await expect(nextStep).toHaveAccessibleName('Next Open curtains');
    await expect(page.getByRole('button')).toHaveText(['', '', '', 'Done', 'Pause', /^Next/]);
    await expect(page.getByRole('progressbar')).toHaveCount(0);
    await expect(runBar).toHaveCount(0);
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runScreenLaidOut);
    for (const button of [done, pause, nextStep]) {
      expect((await readBox(button)).height).toBeGreaterThanOrEqual(44);
    }
    await savePullRequestScreenshot(page, testInfo, '01-run-started');

    await pause.click();
    await expect(current.getByText('Paused')).toBeVisible();
    await expect(pause).toHaveCount(0);
    await expect(page.getByText('ends 07:20')).toBeVisible();
    for (const button of [resume, stop]) {
      expect((await readBox(button)).height).toBeGreaterThanOrEqual(44);
    }
    await savePullRequestScreenshot(page, testInfo, '02-run-paused');
    const pausedTime = await timeLeft.innerText();
    await stop.click();
    await savePullRequestScreenshot(page, testInfo, '03-stop-question');
    await page.getByRole('button', { name: 'Keep running' }).click();
    await expect(timeLeft).toHaveText(pausedTime);
    await resume.click();
    await page.clock.runFor(5000);
    await expect(timeLeft).toHaveText(/^0:5\d$/);

    const rows = (await openRunSteps(page)).getByRole('listitem');
    await expect(page.getByRole('heading', { level: 1, name: 'Step 1 of 10' })).toBeVisible();
    await expect(rows).toHaveText([
      /^Wake up2 steps2 min$/,
      /^Drink water0:[45]\d left$/,
      /^Open curtains1 min$/,
      /^Morning workout3 steps8 min$/,
      /^Breakfast1 step10 min$/,
    ]);
    await expect(runBar).toHaveCount(0);
    await expect.poll(() => readRunStepsLayout(page)).toEqual(runStepsLaidOut);
    await savePullRequestScreenshot(page, testInfo, '04-page-of-steps');
    await rows.nth(3).getByRole('button').click();
    await expect(rows.nth(4)).toHaveText(/^Warm up2 min$/);
    await expect(rows.nth(5)).toHaveText(/^Set3 loops6 min$/);
    await savePullRequestScreenshot(page, testInfo, '05-later-task-open');
    await page.getByRole('button', { name: 'Back', exact: true }).click();

    await finishRunSteps(page, 2);
    await openRunSteps(page);
    await expect(rows).toHaveText([
      /^Wake up2 steps2 min$/,
      /^Morning workout3 steps8 min$/,
      /^Warm up[12]:\d\d left$/,
      /^Set3 loops6 min$/,
      /^Squats1 min 30 s$/,
      /^Rest30 s$/,
      /^Breakfast1 step10 min$/,
    ]);
    await savePullRequestScreenshot(page, testInfo, '06-steps-of-the-next-task');
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await finishRunSteps(page, 1);
    await expect(current.getByRole('heading', { name: 'Squats' })).toBeVisible();
    await expect(current.getByRole('group', { name: 'Set 1 of 3' })).toBeVisible();
    await savePullRequestScreenshot(page, testInfo, '07-round-of-a-group');

    await minimize.click();
    await tasksTab.click();
    const secondsLeft = await runBar.innerText();
    const addWindow = await openAddWindow(page);
    await page.clock.runFor(4000);
    await addWindow.getByLabel('Task title').fill('Call the dentist');
    await page.keyboard.press('Enter');
    await expect(addWindow).toBeHidden();
    await expect(page.getByRole('link', { name: /^Call the dentist/ })).toBeVisible();
    await expect(runBar).toContainText('Squats');
    expect(await runBar.innerText()).not.toBe(secondsLeft);
    await expect(runBar).not.toContainText('Paused');
    await page.emulateMedia({ colorScheme: 'dark' });
    await runBar.click();
    await expect(current.getByRole('heading', { name: 'Squats' })).toBeVisible();
    await expect.poll(() => readPageBackground(page)).toBe(darkBackground);
    await savePullRequestScreenshot(page, testInfo, '08-run-in-the-dark-theme');
    await page.emulateMedia({ colorScheme: 'light' });

    await finishRunSteps(page, 6);
    await expect(current.getByRole('heading', { name: 'Eat' })).toBeVisible();
    await expect(nextStep).toHaveAccessibleName('All steps');
    await savePullRequestScreenshot(page, testInfo, '09-last-step');
    await expectStepNumber(page, 'Step 10 of 10');
    await done.click();

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Back to routines' })).toBeVisible();
    expect(await isPageInsideScreenWidth(page)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '10-routine-complete');
    await page.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page).toHaveURL('/routines');
  });

  test('uses the colors of the design on the run screen and the page of steps in both themes', async ({
    page,
  }) => {
    const { done } = keptRunControls(page);
    await createAccount(page, 'run-screen-colors@example.com');
    await addWorkoutRoutine(page);
    await startRoutine(page, 'Morning routine');
    await expect(done).toBeVisible();

    for (const { colorScheme, background, accent, now, focus } of [
      {
        colorScheme: 'light' as const,
        background: lightBackground,
        accent: 'rgb(226, 163, 59)',
        now: 'rgb(251, 238, 219)',
        focus: 'rgb(135, 81, 0)',
      },
      {
        colorScheme: 'dark' as const,
        background: darkBackground,
        accent: 'rgb(205, 175, 110)',
        now: 'rgb(72, 68, 59)',
        focus: 'rgb(220, 197, 145)',
      },
    ]) {
      await page.emulateMedia({ colorScheme });
      await expect.poll(() => readPageBackground(page)).toBe(background);
      expect(await readShownStyle(done, 'backgroundColor')).toBe(accent);
      const steps = await openRunSteps(page);
      const currentRow = steps.locator('[aria-current="step"]');
      expect(await readShownStyle(currentRow, 'backgroundColor')).toBe(now);
      expect(await readShownStyle(currentRow.getByText('Drink water'), 'color')).toBe(focus);
      await page.getByRole('button', { name: 'Back', exact: true }).click();
    }
  });
});

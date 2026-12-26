import { readHistoryFieldTexts, stepRunRow } from './_fixtures/history';
import { fillSignIn } from './_fixtures/account';
import {
  addMorningRoutine,
  keptRunControls,
  readRunBarLayout,
  runBarLaidOut,
  readTimerSeconds,
} from './_fixtures/kept-run';
import {
  addRoutine,
  addTask,
  readRunScreenLayout,
  saveRoutine,
  saveTask,
  startRoutine,
} from './_fixtures/routine-run';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';

test.use({ timezoneId: 'America/New_York' });

const runLaidOut = {
  isPageInsideScreenWidth: true,
  arePartsOnScreen: true,
  arePartsApart: true,
  areTextsInsideTheirCards: true,
};

test.describe('a run kept across downtime', () => {
  test('keeps Make bed through a reload and a paused reload, shows it in a bar above the bottom bar and the editor bar, and opens it from another routine', async ({
    page,
  }, testInfo) => {
    const { current, timeLeft, done, pause, resume, minimize, tasksTab, bottomBar, runBar } =
      keptRunControls(page);
    await addMorningRoutine(page, 'kept-run-reload@example.com');

    await startRoutine(page, 'Morning routine');
    await expect(current.getByText('Step 1 of 3')).toBeVisible();
    await page.clock.fastForward('01:00');
    await page.reload();

    await expect(current.getByText('Step 1 of 3')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();
    await expect(timeLeft).toHaveText(/^4:00$|^3:5\d$/);
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runLaidOut);
    await savePullRequestScreenshot(page, testInfo, '01-run-kept-after-a-reload');

    await minimize.click();
    await expect(page).toHaveURL('/routines');
    await tasksTab.click();

    await expect(runBar).toContainText('Make bed');
    await expect(runBar).toHaveAccessibleName(/^Open the run of Morning routine, Make bed, /);
    await expect(runBar).toContainText(/4:00|3:5\d/);
    await expect.poll(() => readRunBarLayout(page, bottomBar)).toEqual(runBarLaidOut);
    await savePullRequestScreenshot(page, testInfo, '02-run-bar-above-the-bottom-bar');

    await page.clock.fastForward('01:00');
    await expect(runBar).toContainText(/3:00|2:5\d/);

    await page.getByRole('link', { name: 'Make bed', exact: true }).click();
    const editorBar = page.getByRole('toolbar', { name: 'Task actions' });
    await expect(editorBar).toBeVisible();
    await expect.poll(() => readRunBarLayout(page, editorBar)).toEqual(runBarLaidOut);
    await savePullRequestScreenshot(page, testInfo, '03-run-bar-above-the-editor-bar');

    await runBar.click();
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();
    await expect(timeLeft).toHaveText(/^3:00$|^2:5\d$/);
    await expect(runBar).toHaveCount(0);

    const read = await addTask(page, { title: 'Read' });
    await addRoutine(page, 'Evening routine', [read]);
    await startRoutine(page, 'Evening routine');

    await expect(page.getByRole('button', { name: /^Morning routine Up next/ })).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();

    await pause.click();
    const pausedTimeLeft = await timeLeft.innerText();
    await page.reload();
    await page.clock.fastForward('20:00');

    await expect(resume).toBeVisible();
    await expect(timeLeft).toHaveText(pausedTimeLeft);

    await minimize.click();
    await expect(runBar).toContainText('Paused');
    await runBar.click();
    await resume.click();
    await done.click();

    await expect(current.getByText('Step 2 of 3')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();
  });

  test('keeps Shower through a closed app, an edit from another device, and a new sign-in, stops offline, shows the run once in History, and starts a new run at Get dressed', async ({
    page,
    context,
  }, testInfo) => {
    const account = {
      name: 'Ada',
      email: 'kept-run-sign-in@example.com',
      password: 'a-long-test-password',
    };
    const { current, timeLeft, done, pause, runBar } = keptRunControls(page);
    const entries = page.getByRole('listitem');
    const morning = await addMorningRoutine(page, account.email);
    await startRoutine(page, 'Morning routine');
    await done.click();
    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();

    await page.goto('about:blank');
    await page.clock.fastForward('10:00');
    await page.goto('/');
    await runBar.click();

    await expect(current.getByText('Step 2 of 3')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await expect(timeLeft).toHaveText(/^5:00$|^4:5\d$/);

    const stretch = await addTask(page, { title: 'Stretch' });
    const { makeBed, shower, getDressed } = morning;
    await saveRoutine(page, {
      id: morning.id,
      name: 'Morning routine',
      contents: [makeBed, shower, getDressed, stretch],
    });
    await page.reload();

    await expect(current.getByText('Step 2 of 3')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();

    const secondsBeforeSignIn = await readTimerSeconds(timeLeft);
    await context.clearCookies();
    await page.reload();

    await expect(page).toHaveURL(/\/sign-in/);

    await page.clock.fastForward('01:00');
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await expect(current.getByText('Step 2 of 3')).toBeVisible();
    expect(secondsBeforeSignIn - (await readTimerSeconds(timeLeft))).toBeLessThan(10);
    await savePullRequestScreenshot(page, testInfo, '01-shower-resumed-after-signing-in-again');

    await context.setOffline(true);
    await done.click();
    await expect(current.getByRole('heading', { name: 'Get dressed' })).toBeVisible();
    await page.clock.fastForward('00:30');
    await pause.click();
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Stop' }).click();

    await expect(page.getByRole('heading', { name: 'Morning routine stopped' })).toBeVisible();

    await context.setOffline(false);
    await page.goto('/history');

    await expect(entries.filter({ hasText: 'Run started' })).toHaveCount(1);
    await expect(stepRunRow(page, 'Make bed')).toHaveCount(1);
    await expect(stepRunRow(page, 'Shower')).toHaveCount(1);
    const stopped = { title: 'Get dressed', change: 'Interrupted' };
    const runEnd = { title: 'Morning routine', change: 'Run ended' };
    expect(await readHistoryFieldTexts(page, stopped, 'Time spent')).toEqual(['Time spent30 s']);
    expect(await readHistoryFieldTexts(page, runEnd, 'Done')).toEqual(['Done2 steps']);
    expect(await readHistoryFieldTexts(page, runEnd, 'Result')).toEqual(['ResultIncomplete']);
    await expect(page.getByText('Connecting…', { exact: true })).toBeHidden();
    await savePullRequestScreenshot(page, testInfo, '02-history-shows-the-stopped-run-once');

    await startRoutine(page, 'Morning routine');

    await expect(current.getByText('Step 1 of 2')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Get dressed' })).toBeVisible();
    await expect(timeLeft).toHaveText(/^5:00$|^4:5\d$/);
  });

  test('keeps a step with the longest title in overtime through a reload, cuts its title in the run bar, and removes the run bar when the run completes', async ({
    page,
  }, testInfo) => {
    const longTitle = `Get dressed ${'and lay out the clothes for tomorrow '.repeat(7)}`
      .slice(0, 200)
      .trim();
    const { current, overtime, done, minimize, tasksTab, bottomBar, runBar } =
      keptRunControls(page);
    const { getDressed } = await addMorningRoutine(page, 'kept-run-overtime@example.com');
    await saveTask(page, getDressed, {
      title: longTitle,
      steps: [{ title: longTitle, estimateSeconds: 300, waitForDone: true }],
    });
    await startRoutine(page, 'Morning routine');
    await done.click();
    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await done.click();
    await expect(current.getByRole('heading', { name: longTitle })).toBeVisible();

    await page.clock.fastForward('06:00');
    await expect(overtime).toHaveText(/^\+1:0\d$/);
    await page.reload();

    await expect(current.getByText('Step 3 of 3')).toBeVisible();
    await expect(current.getByRole('heading', { name: longTitle })).toBeVisible();
    await expect(overtime).toHaveText(/^\+1:0\d$/);
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runLaidOut);
    await savePullRequestScreenshot(page, testInfo, '01-overtime-kept-with-the-longest-title');

    await minimize.click();
    await tasksTab.click();

    await expect(runBar).toContainText(/\+1:0\d/);
    await expect
      .poll(() => readRunBarLayout(page, bottomBar))
      .toEqual({ ...runBarLaidOut, isStepTitleCut: true });
    await savePullRequestScreenshot(
      page,
      testInfo,
      '02-run-bar-in-overtime-with-the-longest-title'
    );

    await runBar.click();
    await done.click();

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await page.getByRole('button', { name: 'Back to routines' }).last().click();
    await tasksTab.click();
    await expect(bottomBar).toBeVisible();
    await expect(runBar).toHaveCount(0);
  });
});

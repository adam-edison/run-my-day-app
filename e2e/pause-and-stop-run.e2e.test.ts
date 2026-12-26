import { createAccount } from './_fixtures/account';
import { isInsideScreen } from './_fixtures/boxes';
import {
  addRoutine,
  addTask,
  expectStepNumber,
  readRunScreenLayout,
  readTask,
  startRoutine,
  toTimesSpent,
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

test.describe('pausing and stopping a run', () => {
  test('keeps the time left through a pause, starts Pack gym bag over after a stop without playing Shower again, and shows both runs in History', async ({
    page,
  }, testInfo) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const timeLeft = page.getByRole('timer', { name: 'Time left' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    const pause = page.getByRole('button', { name: 'Pause', exact: true });
    const resume = page.getByRole('button', { name: 'Resume', exact: true });
    const stop = page.getByRole('button', { name: 'Stop', exact: true });
    const dialog = page.getByRole('dialog', { name: 'Stop Morning routine?' });
    const entries = page.getByRole('listitem');
    const interrupted = entries.filter({
      hasText: /est 5 min · real 3 min( \d s)? · Interrupted/,
    });
    const stopped = page.getByRole('heading', { name: 'Morning routine stopped' });
    await page.clock.install({ time: new Date('2026-12-16T12:00:00.000Z') });
    await createAccount(page, 'stop-and-resume-run@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    const packGymBag = await addTask(page, { title: 'Pack gym bag' });
    const vitamins = await addTask(page, { title: 'Vitamins' });
    await addRoutine(page, 'Morning routine', [shower, packGymBag, vitamins]);
    await startRoutine(page, 'Morning routine');
    await expectStepNumber(page, 'Step 1 of 3');
    await expect(stop).toHaveCount(0);
    await done.click();
    await expect(current.getByRole('heading', { name: 'Pack gym bag' })).toBeVisible();
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runLaidOut);

    await page.clock.fastForward('03:00');
    await expect(timeLeft).toHaveText(/^1:5\d$/);
    await savePullRequestScreenshot(page, testInfo, '01-running-with-pause-under-done');
    await pause.click();

    await expect(pause).toHaveCount(0);
    await expect(current.getByText('Paused')).toHaveCount(1);
    await expect(page.getByText('ends 07:10')).toBeVisible();
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runLaidOut);
    expect(await isInsideScreen(page, resume)).toBe(true);
    expect(await isInsideScreen(page, stop)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '02-paused-with-resume-and-stop');
    const firstTimeLeft = await timeLeft.innerText();

    await page.clock.fastForward('10:00');
    await expect(timeLeft).toHaveText(firstTimeLeft);
    await expect(page.getByText('ends 07:20')).toBeVisible();

    await stop.click();
    await expect(dialog).toBeVisible();
    expect(await isInsideScreen(page, dialog)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '03-stop-asks-first');
    await dialog.getByRole('button', { name: 'Keep running' }).click();
    await expect(dialog).toBeHidden();
    await expect(timeLeft).toHaveText(firstTimeLeft);

    await stop.click();
    await dialog.getByRole('button', { name: 'Stop' }).click();
    await expect(stopped).toBeVisible();
    await savePullRequestScreenshot(page, testInfo, '04-stopped');
    await expect.poll(async () => (await readTask(page, shower)).status).toBe('done');
    const [stoppedStep] = (await readTask(page, packGymBag)).steps;
    expect(stoppedStep?.status).toBe('ready');
    expect(stoppedStep?.timeSpentSeconds).toBeNull();

    await page.getByRole('button', { name: 'Back to routines' }).last().click();
    await page.getByRole('button', { name: 'Start Morning routine' }).click();

    await expectStepNumber(page, 'Step 1 of 2');
    await expect(current.getByRole('heading', { name: 'Pack gym bag' })).toBeVisible();
    await expect(timeLeft).toHaveText(/^5:00$|^4:5\d$/);
    await savePullRequestScreenshot(page, testInfo, '05-started-again-with-the-full-time');

    await page.clock.fastForward('00:30');
    await pause.click();
    await page.clock.fastForward('05:00');
    await resume.click();
    await expect(timeLeft).toHaveText(/^4:[12]\d$/);
    await pause.click();
    await done.click();
    await expect(current.getByRole('heading', { name: 'Vitamins' })).toBeVisible();
    await expect(pause).toBeVisible();
    await done.click();

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect.poll(async () => (await readTask(page, packGymBag)).status).toBe('done');
    const [total] = toTimesSpent(await readTask(page, packGymBag));
    expect(total).toBeGreaterThanOrEqual(30);
    expect(total).toBeLessThan(50);
    await expect(page.getByRole('alert')).toHaveCount(0);

    await page.goto('/history');
    await expect(entries.filter({ hasText: 'Done · 2 steps' })).toHaveCount(1);
    const texts = await entries.allInnerTexts();
    const runRows = texts
      .filter(text => /Morning routine/.test(text) && !text.includes('Run started'))
      .map(text => /(Done|Incomplete) · \d steps?|(Shower|Pack gym bag|Vitamins)|$/.exec(text)?.[0])
      .filter(Boolean);
    expect(runRows).toEqual([
      'Done · 2 steps',
      'Vitamins',
      'Pack gym bag',
      'Incomplete · 1 step',
      'Pack gym bag',
      'Shower',
    ]);
    await expect(interrupted).toHaveCount(1);
    await expect(page.getByText('Connecting…', { exact: true })).toBeHidden();
    await interrupted.evaluate(entry => entry.scrollIntoView({ block: 'center' }));
    await savePullRequestScreenshot(
      page,
      testInfo,
      '06-history-shows-the-stopped-run-as-Incomplete'
    );
  });
});

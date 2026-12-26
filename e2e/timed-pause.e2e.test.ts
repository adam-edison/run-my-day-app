import { createAccount } from './_fixtures/account';
import { isInsideScreen } from './_fixtures/boxes';
import { historyField, historyRow, openHistorySearch } from './_fixtures/history';
import { keptRunControls } from './_fixtures/kept-run';
import { addRoutine, addTask, readRunScreenLayout, startRoutine } from './_fixtures/routine-run';
import { runScreenLaidOut } from './_fixtures/run-screen';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';
import {
  openPauseLengthDialog,
  pauseDialogLaidOut,
  pauseFor,
  pauseLengthDialog,
  readPauseLengthDialogLayout,
} from './_fixtures/timed-pause';

test.use({ timezoneId: 'America/New_York' });

test.describe('pausing a run for a set time', () => {
  test('resumes by itself when the set time is over, replaces the length with a new one, resumes early, and stays paused without a length', async ({
    page,
  }, testInfo) => {
    const { current, timeLeft, pause, resume, minimize, runBar } = keptRunControls(page);
    const menu = page.getByRole('menu', { name: 'More' });
    await page.clock.install({ time: new Date('2026-12-16T12:00:00.000Z') });
    await createAccount(page, 'timed-pause@example.com');
    const dishes = await addTask(page, {
      title: 'Dishes',
      steps: [{ title: 'Dishes', estimateSeconds: 600 }],
    });
    const counters = await addTask(page, { title: 'Counters' });
    await addRoutine(page, 'Morning routine', [dishes, counters]);
    await startRoutine(page, 'Morning routine');
    await expect(timeLeft).toHaveText(/^10:00$|^9:5\d$/);
    await page.clock.fastForward('04:00');
    await expect(timeLeft).toHaveText(/^6:00$|^5:5\d$/);

    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(menu.getByRole('menuitem')).toHaveText(['Pause for a set time']);
    await expect.poll(() => isInsideScreen(page, menu)).toBe(true);
    await savePullRequestScreenshot(page, testInfo, '01-menu-of-the-run');
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();

    const dialog = await openPauseLengthDialog(page);
    const length = dialog.getByLabel('Length', { exact: true });
    await expect(length).toHaveValue('');
    await expect(length).toHaveAttribute('placeholder', '00h 00m 00s');
    await expect.poll(() => readPauseLengthDialogLayout(page)).toEqual(pauseDialogLaidOut);
    await savePullRequestScreenshot(page, testInfo, '02-length-of-the-pause');
    await dialog.getByRole('button', { name: 'Close' }).click();
    await expect(pauseLengthDialog(page)).toBeHidden();
    await expect(pause).toBeVisible();

    await openPauseLengthDialog(page);
    await dialog.getByRole('button', { name: '0', exact: true }).click();
    await dialog.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect(dialog.getByRole('alert')).toHaveText('Enter at least 1 second.');
    await expect.poll(() => readPauseLengthDialogLayout(page)).toEqual(pauseDialogLaidOut);
    await page.keyboard.type('1000');
    await expect(length).toHaveValue('00h 10m 00s');
    await dialog.getByRole('button', { name: 'Pause', exact: true }).click();

    await expect(current.getByText(/^Paused, resumes in (10:00|9:5\d)$/)).toBeVisible();
    await expect(page.getByText('ends 07:15')).toBeVisible();
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runScreenLaidOut);
    await savePullRequestScreenshot(page, testInfo, '03-paused-for-10-minutes');
    const firstTimeLeft = await timeLeft.innerText();
    await page.clock.fastForward('05:00');
    await expect(timeLeft).toHaveText(firstTimeLeft);
    await expect(current.getByText(/^Paused, resumes in 4:[345]\d$/)).toBeVisible();
    await expect(page.getByText('ends 07:20')).toBeVisible();
    await page.clock.fastForward('05:00');
    await expect(pause).toBeVisible();
    await expect(current.getByText(/^Paused/)).toHaveCount(0);
    await expect(timeLeft).toHaveText(/^5:[345]\d$/);
    await savePullRequestScreenshot(page, testInfo, '04-resumed-by-itself');

    await pauseFor(page, '13000');
    await expect(current.getByText(/^Paused, resumes in 1:(30:00|29:5\d)$/)).toBeVisible();
    await pauseFor(page, '200');
    await expect(current.getByText(/^Paused, resumes in (2:00|1:5\d)$/)).toBeVisible();
    await page.clock.fastForward('02:00');
    await expect(pause).toBeVisible();

    await pauseFor(page, '1000');
    await page.clock.fastForward('01:00');
    await resume.click();
    await expect(pause).toBeVisible();
    await page.clock.fastForward('01:00');
    await expect(timeLeft).toHaveText(/^4:[2345]\d$/);

    await pause.click();
    await expect(current.getByText('Paused', { exact: true })).toBeVisible();
    await page.clock.fastForward('30:00');
    await expect(resume).toBeVisible();
    await resume.click();

    await pauseFor(page, '1000');
    await minimize.click();
    await expect(runBar).toContainText('Paused');
    await page.clock.fastForward('10:00');
    await expect(runBar).toContainText(/4:\d\d/);
    await runBar.click();
    await expect(pause).toBeVisible();
  });

  test('keeps a timed pause through a reload and a closed app, ends it with Done and Stop, and shows each pause and resume in History', async ({
    page,
  }, testInfo) => {
    test.setTimeout(60_000);
    const { current, timeLeft, done, pause, resume } = keptRunControls(page);
    const stop = page.getByRole('button', { name: 'Stop', exact: true });
    const changes = page.getByRole('button', { name: /^\d+:\d\d, .+, (Paused|Resumed), Step$/ });
    await page.clock.install({ time: new Date('2026-12-16T12:00:00.000Z') });
    await createAccount(page, 'timed-pause-history@example.com');
    const dishes = await addTask(page, { title: 'Dishes' });
    const counters = await addTask(page, { title: 'Counters' });
    await addRoutine(page, 'Morning routine', [dishes, counters]);
    await startRoutine(page, 'Morning routine');

    await pauseFor(page, '1000');
    await page.clock.fastForward('05:00');
    await page.reload();
    await expect(resume).toBeVisible();
    await expect(current.getByText(/^Paused, resumes in 4:[2345]\d$/)).toBeVisible();
    await page.clock.fastForward('05:00');
    await expect(pause).toBeVisible();

    await pauseFor(page, '1000');
    await page.goto('about:blank');
    await page.clock.fastForward('30:00');
    await page.goto('/');
    await page.getByRole('link', { name: /^Open the run of / }).click();
    await expect(pause).toBeVisible();
    await expect(timeLeft).toHaveText(/^4:[2345]\d$/);

    await pauseFor(page, '1000');
    await done.click();
    await expect(current.getByRole('heading', { name: 'Counters' })).toBeVisible();
    await expect(pause).toBeVisible();
    await expect(timeLeft).toHaveText(/^5:00$|^4:5\d$/);
    await page.clock.fastForward('02:00');
    await expect(timeLeft).toHaveText(/^3:00$|^2:5\d$/);

    await pause.click();
    await resume.click();
    await pauseFor(page, '13000');
    await stop.click();
    await page.getByRole('dialog').getByRole('button', { name: 'Stop' }).click();
    const stopped = page.getByRole('heading', { name: 'Morning routine stopped' });
    await expect(stopped).toBeVisible();
    await page.clock.fastForward('01:30:00');
    await expect(stopped).toBeVisible();

    await page.goto('/history');
    await expect(changes).toHaveCount(9);
    const names = await changes.evaluateAll(rows =>
      rows.map(row => row.getAttribute('aria-label') ?? '')
    );
    expect(names.map(name => name.replace(/^\d+:\d\d, /, ''))).toEqual([
      'Counters, Paused, Step',
      'Counters, Resumed, Step',
      'Counters, Paused, Step',
      'Dishes, Resumed, Step',
      'Dishes, Paused, Step',
      'Dishes, Resumed, Step',
      'Dishes, Paused, Step',
      'Dishes, Resumed, Step',
      'Dishes, Paused, Step',
    ]);
    expect(names[5]).toMatch(/^07:20, /);
    expect(names[6]).toMatch(/^07:10, /);
    await expect(page.getByText('Connecting…', { exact: true })).toBeHidden();
    await changes.first().evaluate(row => row.scrollIntoView({ block: 'center' }));
    await savePullRequestScreenshot(page, testInfo, '05-pauses-in-history');

    const details = page.locator('[role="dialog"][aria-label]');
    await changes.first().click();
    await expect(historyField(details, 'Task')).toHaveText('TaskCounters');
    await expect(historyField(details, 'Routine')).toHaveText('RoutineMorning routine');
    await expect(historyField(details, 'Length')).toHaveText('Length1 h 30 min');
    await savePullRequestScreenshot(page, testInfo, '06-details-of-a-timed-pause');
    await page.keyboard.press('Escape');
    await expect(details).toBeHidden();
    await changes.nth(2).click();
    await expect(historyField(details, 'Routine')).toHaveText('RoutineMorning routine');
    await expect(historyField(details, 'Length')).toHaveCount(0);
    await page.keyboard.press('Escape');

    await (await openHistorySearch(page)).fill('paused');
    await expect(changes).toHaveCount(5);
    await expect(historyRow(page, { title: 'Dishes', change: 'Resumed' })).toHaveCount(0);
    await expect(page.getByRole('listitem')).toHaveCount(5);
  });
});

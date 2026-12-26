import { createAccount, fillSignIn } from './_fixtures/account';
import { historyRow } from './_fixtures/history';
import { addMorningRoutine, keptRunControls } from './_fixtures/kept-run';
import { addRoutine, addTask, archiveTask, startRoutine } from './_fixtures/routine-run';
import { expect, test } from './_fixtures/test-with-server';
import { openPauseLengthDialog, pauseFor, pauseLengthDialog } from './_fixtures/timed-pause';

test.use({ timezoneId: 'America/New_York', hasTouch: true });

test.describe('changes around a pause for a set time', () => {
  test('pauses the step that plays when the length is confirmed, after the earlier step or an earlier pause ended behind the dialog, and closes the dialog when the run ends', async ({
    page,
  }) => {
    const { current, pause, resume } = keptRunControls(page);
    await page.clock.install({ time: new Date('2026-12-16T12:00:00.000Z') });
    await createAccount(page, 'timed-pause-dialog-open@example.com');
    const dishes = await addTask(page, { title: 'Dishes' });
    const counters = await addTask(page, { title: 'Counters' });
    await addRoutine(page, 'Morning routine', [dishes, counters]);
    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Dishes' })).toBeVisible();

    const dialog = pauseLengthDialog(page);
    await page.getByRole('button', { name: 'More', exact: true }).tap();
    await page.getByRole('menuitem', { name: 'Pause for a set time' }).tap();
    await dialog.getByRole('button', { name: '7', exact: true }).tap();
    await expect(dialog.getByLabel('Length', { exact: true })).toHaveValue('00h 00m 07s');
    await dialog.getByRole('button', { name: 'Close' }).tap();
    await expect(dialog).toBeHidden();

    await openPauseLengthDialog(page);
    await page.clock.fastForward('05:00');
    await expect(
      current.getByRole('heading', { name: 'Counters', includeHidden: true })
    ).toHaveText('Counters');
    await expect(dialog).toBeVisible();
    for (const digit of ['5', '0', '0']) {
      await dialog.getByRole('button', { name: digit, exact: true }).tap();
    }
    await dialog.getByRole('button', { name: 'Pause', exact: true }).tap();
    await expect(current.getByText(/^Paused, resumes in (5:00|4:5\d)$/)).toBeVisible();

    await openPauseLengthDialog(page);
    await page.clock.fastForward('05:00');
    await expect(dialog).toBeVisible();
    for (const digit of ['5', '0', '0']) {
      await dialog.getByRole('button', { name: digit, exact: true }).tap();
    }
    await dialog.getByRole('button', { name: 'Pause', exact: true }).tap();
    await expect(resume).toBeVisible();
    await expect(current.getByText(/^Paused, resumes in (5:00|4:5\d)$/)).toBeVisible();
    await resume.tap();
    await expect(pause).toBeVisible();

    await openPauseLengthDialog(page);
    await page.clock.fastForward('05:00');
    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect(pauseLengthDialog(page)).toHaveCount(0);
  });

  test('keeps the Stop question open when a timed pause runs out behind it, goes on with Keep running, and stops the run with Stop', async ({
    page,
  }) => {
    const { pause, resume, timeLeft } = keptRunControls(page);
    const stop = page.getByRole('button', { name: 'Stop', exact: true });
    const question = page.getByRole('dialog', { name: 'Stop Morning routine?' });
    await addMorningRoutine(page, 'timed-pause-stop-question@example.com');
    await startRoutine(page, 'Morning routine');
    await pauseFor(page, '1000');
    await stop.click();
    await expect(question).toBeVisible();

    await page.clock.fastForward('10:00');
    await expect(resume).toHaveCount(0);
    await expect(question).toBeVisible();
    await question.getByRole('button', { name: 'Keep running' }).click();
    await expect(question).toBeHidden();
    await expect(pause).toBeVisible();
    await page.clock.fastForward('01:00');
    await expect(timeLeft).toHaveText(/^3:[345]\d$/);
    await pause.click();
    await expect(resume).toBeVisible();
    await expect(question).toHaveCount(0);

    await pauseFor(page, '1000');
    await stop.click();
    await page.clock.fastForward('10:00');
    await expect(resume).toHaveCount(0);
    await question.getByRole('button', { name: 'Stop' }).click();
    await expect(page.getByRole('heading', { name: 'Morning routine stopped' })).toBeVisible();
  });

  test('leaves the run going when the dialog is closed by the browser back button or a reload', async ({
    page,
  }) => {
    const { current, pause, runBar } = keptRunControls(page);
    await addMorningRoutine(page, 'timed-pause-back@example.com');
    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();

    await openPauseLengthDialog(page);
    await page.reload();
    await expect(pause).toBeVisible();
    await expect(pauseLengthDialog(page)).toHaveCount(0);

    await openPauseLengthDialog(page);
    await page.goBack();
    await expect(page).toHaveURL('/routines');
    await expect(pauseLengthDialog(page)).toHaveCount(0);
    await expect(runBar).toContainText(/[45]:\d\d/);
  });

  test('records each pause once when the first send of the run end fails, also for a task archived on another device', async ({
    page,
  }) => {
    const { current, done, pause } = keptRunControls(page);
    await page.clock.install({ time: new Date('2026-12-16T12:00:00.000Z') });
    await createAccount(page, 'timed-pause-retry@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [shower]);
    await page.route('**/rpc/activityLog/recordRunEnd', route => route.abort('failed'), {
      times: 1,
    });
    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await archiveTask(page, shower);

    await pauseFor(page, '20');
    await expect(current.getByText(/^Paused, resumes in 0:(20|1\d)$/)).toBeVisible();
    await page.clock.fastForward('00:20');
    await expect(pause).toBeVisible();
    await done.click();
    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();

    await page.goto('/history');
    await expect(historyRow(page, { title: 'Shower', change: 'Paused' })).toHaveCount(1);
    await expect(historyRow(page, { title: 'Shower', change: 'Resumed' })).toHaveCount(1);
  });

  test('ends a timed pause during an expired session, and shows the run going after signing in again', async ({
    page,
    context,
  }) => {
    const account = {
      name: 'Ada',
      email: 'timed-pause-session@example.com',
      password: 'a-long-test-password',
    };
    const { current, pause, timeLeft } = keptRunControls(page);
    await addMorningRoutine(page, account.email);
    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();
    await pauseFor(page, '1000');
    await expect(current.getByText(/^Paused, resumes in (10:00|9:5\d)$/)).toBeVisible();

    await context.clearCookies();
    await page.reload();
    await expect(page).toHaveURL(/\/sign-in/);
    await page.clock.fastForward('15:00');
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();
    await expect(pause).toBeVisible();
    await expect(timeLeft).toHaveText(/^4:[2345]\d$/);
  });
});

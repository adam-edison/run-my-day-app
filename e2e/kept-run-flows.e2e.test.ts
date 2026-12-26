import { readHistoryFieldTexts } from './_fixtures/history';
import { chooseFromAccountMenu, createAccount, fillSignIn } from './_fixtures/account';
import { isAbove } from './_fixtures/boxes';
import {
  addMorningRoutine,
  keptRunControls,
  readRunBarLayout,
  readTimerSeconds,
} from './_fixtures/kept-run';
import { addRoutine, addTask, startRoutine } from './_fixtures/routine-run';
import { expect, test } from './_fixtures/test-with-server';

test.use({ timezoneId: 'America/New_York' });

test.describe('flows around a kept run', () => {
  test('keeps the run through a sign out, hides it from another account on the device, and resumes it with the time it had after signing in again', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'kept-run-sign-out@example.com',
      password: 'a-long-test-password',
    };
    const { current, timeLeft, minimize, tasksTab, runBar } = keptRunControls(page);
    await addMorningRoutine(page, account.email);
    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();
    await page.clock.fastForward('01:00');
    await expect(timeLeft).toHaveText(/^4:00$|^3:5\d$/);
    const secondsBeforeSignOut = await readTimerSeconds(timeLeft);

    await minimize.click();
    await chooseFromAccountMenu(page, 'Sign out');

    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

    await page.clock.fastForward('02:00');
    await createAccount(page, 'kept-run-other-account@example.com');
    await tasksTab.click();

    await expect(page.getByText('No tasks yet.')).toBeVisible();
    await expect(runBar).toHaveCount(0);

    await chooseFromAccountMenu(page, 'Sign out');
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(runBar).toContainText('Make bed');

    await runBar.click();

    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();
    expect(secondsBeforeSignOut - (await readTimerSeconds(timeLeft))).toBeLessThan(10);
    await expect(minimize).toBeVisible();
  });

  test('records the run start once in History when its first send fails', async ({ page }) => {
    const { current, done } = keptRunControls(page);
    const entries = page.getByRole('listitem');
    await addMorningRoutine(page, 'kept-run-start-retry@example.com');
    await page.route('**/rpc/activityLog/recordRunStart', route => route.abort('failed'), {
      times: 1,
    });
    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();

    await done.click();
    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await done.click();
    await expect(current.getByRole('heading', { name: 'Get dressed' })).toBeVisible();
    await done.click();
    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();

    await page.goto('/history');

    await expect(entries.filter({ hasText: 'Run started' })).toHaveCount(1);
    const runEnd = { title: 'Morning routine', change: 'Run ended' };
    expect(await readHistoryFieldTexts(page, runEnd, 'Done')).toEqual(['Done3 steps']);
    expect(await readHistoryFieldTexts(page, runEnd, 'Result')).toEqual(['ResultComplete']);
  });

  test('keeps the run bar clear of the last row of a long list, and the empty search result, and names a long routine in full', async ({
    page,
  }) => {
    const longName = `Morning routine ${'for the long weekday mornings '.repeat(4)}`.trim();
    const { minimize, tasksTab, bottomBar, runBar } = keptRunControls(page);
    await page.clock.install({ time: new Date('2026-12-22T12:00:00.000Z') });
    await createAccount(page, 'kept-run-long-list@example.com');
    const tasks = [];
    for (let number = 1; number <= 30; number += 1) {
      tasks.push(await addTask(page, { title: `Task ${String(number).padStart(2, '0')}` }));
    }
    await addRoutine(page, longName, tasks.slice(0, 1));
    await startRoutine(page, longName);
    await minimize.click();
    await tasksTab.click();
    const lastRow = page.getByRole('link', { name: 'Task 30', exact: true });

    await expect(runBar).toContainText('Task 01');
    await expect
      .poll(() => readRunBarLayout(page, bottomBar))
      .toEqual({
        isRunBarOnScreen: true,
        isRunBarAboveTheBar: true,
        areTextsInsideRunBar: true,
        areTextsApart: true,
        isStepTitleCut: false,
      });
    await expect(runBar).toHaveAccessibleName(
      new RegExp(`^Open the run of ${longName}, Task 01, `)
    );

    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 20000);

    await expect(lastRow).toBeVisible();
    await expect.poll(() => isAbove(lastRow, runBar)).toBe(true);

    await page.getByRole('button', { name: 'Search tasks' }).click();
    await page.getByRole('textbox', { name: 'Search tasks' }).fill('No task has this title');

    const empty = page.getByText(/No tasks match/);
    await expect(empty).toBeVisible();
    await expect.poll(() => isAbove(empty, runBar)).toBe(true);
  });
});

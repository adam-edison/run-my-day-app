import { chooseFromAccountMenu, createAccount, fillSignIn } from './_fixtures/account';
import { isAbove } from './_fixtures/boxes';
import {
  addMorningRoutine,
  keptRunControls,
  readRunBarLayout,
  readTimerSeconds,
  runBarLaidOut,
} from './_fixtures/kept-run';
import { addRoutine, addTask, readRunScreenLayout, startRoutine } from './_fixtures/routine-run';
import { runScreenLaidOut } from './_fixtures/run-screen';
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
    await expect.poll(() => readRunBarLayout(page, bottomBar)).toEqual(runBarLaidOut);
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
  test('fits the run bar above the bottom bar of the task editor, and cuts the longest step title in overtime after a reload', async ({
    page,
  }) => {
    const longTitle = `Get dressed ${'and lay out the clothes for tomorrow '.repeat(7)}`
      .slice(0, 200)
      .trim();
    const { current, overtime, done, minimize, tasksTab, bottomBar, runBar } =
      keptRunControls(page);
    await page.clock.install({ time: new Date('2026-12-22T12:00:00.000Z') });
    await createAccount(page, 'kept-run-overtime@example.com');
    const makeBed = await addTask(page, { title: 'Make bed' });
    const getDressed = await addTask(page, {
      title: longTitle,
      steps: [{ title: longTitle, estimateSeconds: 300, waitForDone: true }],
    });
    await addRoutine(page, 'Morning routine', [makeBed, getDressed]);
    await startRoutine(page, 'Morning routine');
    await minimize.click();
    await tasksTab.click();
    await page.getByRole('link', { name: 'Make bed', exact: true }).click();
    await expect(page.getByRole('form', { name: 'Edit task' })).toBeVisible();
    await expect.poll(() => readRunBarLayout(page, bottomBar)).toEqual(runBarLaidOut);

    await runBar.click();
    await done.click();
    await expect(current.getByRole('heading', { name: longTitle })).toBeVisible();
    await page.clock.fastForward('06:00');
    await expect(overtime).toHaveText(/^\+1:0\d$/);
    await page.reload();

    await expect(current.getByRole('heading', { name: longTitle })).toBeVisible();
    await expect(overtime).toHaveText(/^\+1:0\d$/);
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runScreenLaidOut);

    await minimize.click();
    await tasksTab.click();
    await expect(runBar).toContainText(/\+1:0\d/);
    await expect
      .poll(() => readRunBarLayout(page, bottomBar))
      .toEqual({ ...runBarLaidOut, isStepTitleCut: true });
  });
});

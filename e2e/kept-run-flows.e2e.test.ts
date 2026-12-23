import { chooseFromAccountMenu, createAccount, fillSignIn } from './_fixtures/account';
import { isAbove, isInsideScreen } from './_fixtures/boxes';
import {
  addMorningRoutine,
  archiveRoutine,
  keptRunControls,
  readRunPillLayout,
  readTimerSeconds,
} from './_fixtures/kept-run';
import { addRoutine, addTask, saveTask, startRoutine } from './_fixtures/routine-run';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 }, timezoneId: 'America/New_York' });

test.describe('flows around a kept run', () => {
  test('minimizes the run and opens it from the pill with the keyboard alone, and keeps it through back and forward', async ({
    page,
  }) => {
    const { current, minimize, pill } = keptRunControls(page);
    await addMorningRoutine(page, 'kept-run-keyboard@example.com');
    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();

    await minimize.focus();
    await page.keyboard.press('Enter');

    await expect(page).toHaveURL('/routines');
    await expect(pill).toBeVisible();

    await pill.focus();
    await page.keyboard.press('Enter');

    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();
    await expect(pill).toHaveCount(0);

    await page.goBack();

    await expect(page).toHaveURL('/routines');
    await expect(pill).toContainText('Make bed');

    await page.goForward();

    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();
    await expect(pill).toHaveCount(0);
  });

  test('keeps the run and its step titles when another device archives the routine and renames a step, and opens it from a new routine with the same name', async ({
    page,
  }) => {
    const { current, done, minimize, pill } = keptRunControls(page);
    const morning = await addMorningRoutine(page, 'kept-run-elsewhere@example.com');
    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();

    await archiveRoutine(page, morning.id);
    await saveTask(page, morning.shower, { title: 'Rinse off' });
    await page.reload();

    await expect(current.getByText('Step 1 of 3')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();

    await done.click();

    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();

    const read = await addTask(page, { title: 'Read' });
    await addRoutine(page, 'Morning routine', [read]);
    await startRoutine(page, 'Morning routine');

    await expect(current.getByText('Step 2 of 3')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();

    await minimize.click();

    await expect(pill).toContainText('Shower');
    await expect(pill).toContainText('Morning routine · step 2 of 3');
  });

  test('keeps the run through a sign out, hides it from another account on the device, and resumes it with the time it had after signing in again', async ({
    page,
  }) => {
    const account = {
      name: 'Ada',
      email: 'kept-run-sign-out@example.com',
      password: 'a-long-test-password',
    };
    const { current, timeLeft, minimize, tasksTab, pill } = keptRunControls(page);
    await addMorningRoutine(page, account.email);
    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();
    await page.clock.fastForward('01:00');
    await expect(timeLeft).toHaveText(/^4:00$|^3:5\d$/);
    const secondsBeforeSignOut = await readTimerSeconds(timeLeft);

    await chooseFromAccountMenu(page, 'Sign out');

    await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

    await page.clock.fastForward('02:00');
    await createAccount(page, 'kept-run-other-account@example.com');
    await tasksTab.click();

    await expect(page.getByRole('heading', { name: 'All tasks' })).toBeVisible();
    await expect(pill).toHaveCount(0);

    await chooseFromAccountMenu(page, 'Sign out');
    await fillSignIn(page, account);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();

    await expect(pill).toContainText('Make bed');

    await pill.click();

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

    await expect(entries.filter({ hasText: 'Done · 3 steps' })).toHaveCount(1);
    await expect(entries.filter({ hasText: 'Run started' })).toHaveCount(1);
  });

  test('keeps the pill clear of the last row of a long list, the empty search result, and the hidden bottom bar, and cuts a long routine name', async ({
    page,
  }) => {
    const longName = `Morning routine ${'for the long weekday mornings '.repeat(4)}`.trim();
    const { minimize, tasksTab, bottomBar, pill } = keptRunControls(page);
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

    await expect(pill).toContainText('Task 01');
    await expect
      .poll(() => readRunPillLayout(page, bottomBar))
      .toEqual({
        isPillOnScreen: true,
        isPillAboveTheBar: true,
        areTextsInsidePill: true,
        areTextsApart: true,
        isStepTitleCut: false,
      });
    expect(
      await pill
        .getByText(/· step 1 of 1$/)
        .evaluate(element => element.scrollWidth > element.clientWidth)
    ).toBe(true);

    await page.mouse.move(200, 300);
    await page.mouse.wheel(0, 200);

    await expect(bottomBar).toHaveCount(0);
    expect(await isInsideScreen(page, pill)).toBe(true);

    await page.mouse.wheel(0, 20000);

    await expect(lastRow).toBeVisible();
    await expect.poll(() => isAbove(lastRow, pill)).toBe(true);

    await page.getByLabel('Search tasks').fill('No task has this title');

    const empty = page.getByText(/No tasks match/);
    await expect(empty).toBeVisible();
    await expect.poll(() => isAbove(empty, pill)).toBe(true);
  });
});

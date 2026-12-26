import { createAccount } from './_fixtures/account';
import { isEachInside, isInsideScreen } from './_fixtures/boxes';
import { keptRunControls } from './_fixtures/kept-run';
import { readMenuLayout } from './_fixtures/menu-layout';
import {
  addRoutine,
  addTask,
  archiveTask,
  readRunScreenLayout,
  startRoutine,
} from './_fixtures/routine-run';
import { runScreenLaidOut } from './_fixtures/run-screen';
import { countHeldScreenWakeLocks, watchScreenWakeLocks } from './_fixtures/screen-wake-lock';
import { waitForSettledScreen } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';
import {
  openPauseLengthDialog,
  pauseDialogLaidOut,
  pauseFor,
  pauseLengthDialog,
  readPauseLengthDialogLayout,
} from './_fixtures/timed-pause';

const menuLaidOut = {
  isMenuOnScreen: true,
  areItemsInsideMenu: true,
  isFocusedItemInsideMenu: true,
};

test.describe('flows around a pause for a set time', () => {
  test('resumes by itself offline, and continues the overtime where it stopped', async ({
    page,
    context,
  }) => {
    const { current, overtime, pause } = keptRunControls(page);
    await page.clock.install({ time: new Date('2026-12-16T12:00:00.000Z') });
    await createAccount(page, 'timed-pause-offline@example.com');
    const pack = await addTask(page, {
      title: 'Pack gym bag',
      steps: [{ title: 'Pack gym bag', estimateSeconds: 30, waitForDone: true }],
    });
    await addRoutine(page, 'Gym routine', [pack]);
    await startRoutine(page, 'Gym routine');
    await expect(pause).toBeVisible();
    await context.setOffline(true);
    await page.clock.fastForward('02:45');
    await expect(overtime).toHaveText(/^\+2:[12]\d$/);

    await pauseFor(page, '100');

    await expect(current.getByText(/^Paused, resumes in (1:00|0:5\d)$/)).toBeVisible();
    await expect(overtime).toHaveText(/^\+2:[12]\d$/);
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runScreenLaidOut);

    await page.clock.fastForward('01:00');

    await expect(pause).toBeVisible();
    await expect(overtime).toHaveText(/^\+2:[123]\d$/);
    await expect(page.getByRole('alert')).toHaveCount(0);

    await context.setOffline(false);
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Gym routine complete' })).toBeVisible();
  });

  test('keeps the screen on during both kinds of pause while the light bulb is on, and lets it turn off during a pause once the light bulb is off', async ({
    page,
  }) => {
    const { pause, resume } = keptRunControls(page);
    const bulb = page.getByRole('button', { name: 'Keep screen awake' });
    const keepAwake = page.getByRole('menuitemcheckbox', { name: 'Keep screen awake' });
    await watchScreenWakeLocks(page, 'allowed');
    await createAccount(page, 'timed-pause-screen@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [shower]);
    await startRoutine(page, 'Morning routine');
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(1);

    await pause.click();
    await expect(resume).toBeVisible();
    await waitForSettledScreen(page);
    expect(await countHeldScreenWakeLocks(page)).toBe(1);

    await pauseFor(page, '1000');
    await expect(page.getByText(/^Paused, resumes in (10:00|9:5\d)$/)).toBeVisible();
    expect(await countHeldScreenWakeLocks(page)).toBe(1);

    await bulb.click();
    await keepAwake.click();
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(0);
    await keepAwake.click();
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(1);
  });

  test('opens the menu, types a length, and pauses with the keyboard alone, and closes the menu and the dialog with Escape', async ({
    page,
  }) => {
    const { pause } = keptRunControls(page);
    const more = page.getByRole('button', { name: 'More', exact: true });
    const item = page.getByRole('menuitem', { name: 'Pause for a set time' });
    const dialog = pauseLengthDialog(page);
    await createAccount(page, 'timed-pause-keyboard@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [shower]);
    await startRoutine(page, 'Morning routine');

    await more.focus();
    await page.keyboard.press('Enter');
    await expect(item).toBeFocused();
    await waitForSettledScreen(page);
    await expect.poll(() => readMenuLayout(page, 'More')).toEqual(menuLaidOut);
    await page.keyboard.press('Escape');
    await expect(item).toBeHidden();
    await expect(more).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(item).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dialog.getByLabel('Length', { exact: true })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(pause).toBeVisible();
    await expect(more).toBeFocused();

    await page.keyboard.press('Enter');
    await expect(item).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dialog.getByLabel('Length', { exact: true })).toBeFocused();
    await page.keyboard.type('2000');
    await page.keyboard.press('Enter');

    await expect(dialog).toBeHidden();
    await expect(page.getByText(/^Paused, resumes in (20:00|19:5\d)$/)).toBeVisible();
    await expect(more).toBeFocused();
  });

  test('fits the run screen, the menu, and the dialog with the longest names and pause, an hour of overtime, the offline badge, and a notice', async ({
    page,
    context,
  }) => {
    const longName = `Routine ${'before the early train on weekdays '.repeat(8)}`
      .slice(0, 200)
      .trim();
    const longStep = `Pack ${'the gym bag with shoes and a towel '.repeat(8)}`.slice(0, 200).trim();
    const { current, overtime, done, resume } = keptRunControls(page);
    const more = page.getByRole('button', { name: 'More', exact: true });
    const stop = page.getByRole('button', { name: 'Stop', exact: true });
    await page.clock.install({ time: new Date('2026-12-16T12:00:00.000Z') });
    await createAccount(page, 'timed-pause-fit@example.com');
    const vitamins = await addTask(page, { title: 'Vitamins' });
    const pack = await addTask(page, {
      title: longStep,
      steps: [{ title: longStep, estimateSeconds: 30, waitForDone: true }],
    });
    await addRoutine(page, longName, [vitamins, pack]);
    await startRoutine(page, longName);
    await expect(current.getByRole('heading', { name: 'Vitamins' })).toBeVisible();
    await archiveTask(page, vitamins);
    await done.click();
    await expect(page.getByRole('alert')).toContainText('“Vitamins” was not saved');
    await context.setOffline(true);
    await expect(page.getByRole('button', { name: /^Offline/ })).toBeVisible();
    await page.clock.fastForward('01:00:31');
    await expect(overtime).toHaveText(/^\+1:00:0\d$/);

    await more.click();
    await waitForSettledScreen(page);
    await expect.poll(() => readMenuLayout(page, 'More')).toEqual(menuLaidOut);
    await page.keyboard.press('Escape');
    const dialog = await openPauseLengthDialog(page);
    await page.keyboard.press('0');
    await dialog.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect(dialog.getByRole('alert')).toHaveText('Enter at least 1 second.');
    await expect.poll(() => readPauseLengthDialogLayout(page)).toEqual(pauseDialogLaidOut);
    await page.keyboard.type('999999');
    await expect.poll(() => readPauseLengthDialogLayout(page)).toEqual(pauseDialogLaidOut);
    await dialog.getByRole('button', { name: 'Pause', exact: true }).click();

    await expect(current.getByText(/^Paused, resumes in 100:40:3\d$/)).toBeVisible();
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runScreenLaidOut);
    expect(await isEachInside(current.getByText(/./), current)).toBe(true);
    for (const button of [more, resume, stop]) {
      expect(await isInsideScreen(page, button)).toBe(true);
    }
  });
});

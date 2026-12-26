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
import { waitForSettledScreen } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';
import {
  openPauseLengthDialog,
  pauseDialogLaidOut,
  pauseLengthDialog,
  readPauseLengthDialogLayout,
} from './_fixtures/timed-pause';

const menuLaidOut = {
  isMenuOnScreen: true,
  areItemsInsideMenu: true,
  isFocusedItemInsideMenu: true,
};

test.describe('flows around a pause for a set time', () => {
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

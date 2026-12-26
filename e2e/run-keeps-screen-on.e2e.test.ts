import { isAbove, isEachInside, isInsideScreen, isOnTop } from './_fixtures/boxes';
import {
  addRoutine,
  addTask,
  archiveTask,
  readRunScreenLayout,
  startRoutine,
} from './_fixtures/routine-run';
import {
  allowScreenWakeLocks,
  countHeldScreenWakeLocks,
  watchScreenWakeLocks,
} from './_fixtures/screen-wake-lock';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

const MESSAGE = 'The app could not keep the screen on, so it may turn off during this run.';

const laidOut = {
  isPageInsideScreenWidth: true,
  arePartsOnScreen: true,
  arePartsApart: true,
  areTextsInsideTheirCards: true,
};

test.describe('keep the screen on while a routine runs', () => {
  test('says in the light bulb menu that the screen may turn off after a refusal, and keeps the screen on when the switch is pressed once the browser allows it', async ({
    page,
  }) => {
    await watchScreenWakeLocks(page, 'refused');
    await createAccount(page, 'screen-refused@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [shower]);
    const bulb = page.getByRole('button', { name: 'Keep screen awake' });
    const keepAwake = page.getByRole('menuitemcheckbox', { name: 'Keep screen awake' });

    await startRoutine(page, 'Morning routine');
    await expect(bulb).toBeVisible();
    await expect(page.getByText(MESSAGE)).toHaveCount(0);
    await bulb.press('Enter');

    await expect(page.getByText(MESSAGE)).toBeVisible();
    await expect(keepAwake).toHaveAttribute('aria-checked', 'false');

    await allowScreenWakeLocks(page);
    await keepAwake.click();

    await expect(keepAwake).toHaveAttribute('aria-checked', 'true');
    await expect(page.getByText(MESSAGE)).toHaveCount(0);
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(1);
  });

  test('says in the menu that the screen may turn off in a browser without the Screen Wake Lock API, and still runs the routine', async ({
    page,
  }) => {
    await watchScreenWakeLocks(page, 'missing');
    await createAccount(page, 'screen-missing@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [shower]);
    const bulb = page.getByRole('button', { name: 'Keep screen awake' });

    await startRoutine(page, 'Morning routine');
    await bulb.click();

    await expect(page.getByText(MESSAGE)).toBeVisible();

    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect(bulb).toHaveCount(0);
  });

  test('fits the open menu of the light bulb with the run screen, with short titles and with the longest titles and a notice', async ({
    page,
  }) => {
    const longTitle = `Make the bed ${'and fold the blanket neatly '.repeat(7)}`
      .slice(0, 200)
      .trim();
    const longStep = `Fold ${'the blanket into thirds carefully '.repeat(6)}`.slice(0, 200).trim();
    const menu = page.getByRole('menu', { name: 'Keep screen awake' });
    const bulb = page.getByRole('button', { name: 'Keep screen awake' });
    await watchScreenWakeLocks(page, 'refused');
    await createAccount(page, 'screen-message-fit@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    const bed = await addTask(page, {
      title: longTitle,
      steps: [
        { title: 'Smooth the sheet', estimateSeconds: 60 },
        { title: longStep, estimateSeconds: 3600 },
      ],
    });
    await addRoutine(page, 'Short routine', [shower]);
    await addRoutine(page, 'Long routine', [bed]);

    await startRoutine(page, 'Short routine');
    await expect.poll(() => readRunScreenLayout(page)).toEqual(laidOut);
    await bulb.click();

    await expect(page.getByText(MESSAGE)).toBeVisible();
    await expect.poll(() => isInsideScreen(page, menu)).toBe(true);
    await expect.poll(() => isInsideScreen(page, page.getByText(MESSAGE))).toBe(true);
    await expect.poll(() => isOnTop(menu)).toBe(true);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Short routine complete' })).toBeVisible();

    await startRoutine(page, 'Long routine');
    await expect(page.getByRole('heading', { name: 'Smooth the sheet' })).toBeVisible();
    await archiveTask(page, bed);
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('“Smooth the sheet” was not saved');
    await expect(page.getByRole('heading', { name: longStep })).toBeVisible();
    await expect.poll(() => readRunScreenLayout(page)).toEqual(laidOut);
    await bulb.click();

    await expect(page.getByText(MESSAGE)).toBeVisible();
    await expect.poll(() => isInsideScreen(page, menu)).toBe(true);
    await expect.poll(() => isInsideScreen(page, page.getByText(MESSAGE))).toBe(true);
    await expect.poll(() => isOnTop(menu)).toBe(true);
    await expect.poll(() => isEachInside(menu.getByText(/./), menu)).toBe(true);
    await expect.poll(() => isAbove(menu, page.getByText(MESSAGE))).toBe(true);
  });
});

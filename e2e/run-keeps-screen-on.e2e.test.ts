import { isAbove, isInsideScreen } from './_fixtures/boxes';
import {
  addRoutine,
  addTask,
  deleteTask,
  readRunScreenLayout,
  startRoutine,
} from './_fixtures/routine-run';
import {
  allowScreenWakeLocks,
  countHeldScreenWakeLocks,
  countTakenScreenWakeLocks,
  hidePage,
  showPage,
  watchScreenWakeLocks,
} from './_fixtures/screen-wake-lock';
import { createAccount } from './_fixtures/service-worker';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const MESSAGE = 'The browser did not keep the screen on, so it may turn off during this run.';

const laidOut = {
  isPageInsideScreenWidth: true,
  arePartsOnScreen: true,
  arePartsApart: true,
  areTextsInsideTheirCards: true,
};

test.describe('keep the screen on while a routine runs', () => {
  test('holds a screen wake lock while the run runs, takes it again when the page is shown again, and releases it when the run ends or the screen is left', async ({
    page,
  }) => {
    await watchScreenWakeLocks(page, 'allowed');
    await createAccount(page, 'keep-screen-on@example.com');
    const shower = await addTask(page, {
      title: 'Shower',
      steps: [{ title: 'Shower', estimateSeconds: 60 }],
    });
    const teeth = await addTask(page, { title: 'Brush teeth' });
    await addRoutine(page, 'Morning routine', [shower]);
    await addRoutine(page, 'Evening routine', [teeth]);

    await startRoutine(page, 'Morning routine');

    await expect(page.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(1);

    await hidePage(page);

    expect(await countHeldScreenWakeLocks(page)).toBe(0);

    await showPage(page);

    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(1);
    expect(await countTakenScreenWakeLocks(page)).toBe(2);

    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(0);

    await hidePage(page);
    await showPage(page);

    expect(await countTakenScreenWakeLocks(page)).toBe(2);
    await expect(page.getByText(MESSAGE)).toHaveCount(0);

    await page.getByRole('button', { name: 'Back to routines' }).last().click();
    await page.getByRole('button', { name: 'Start Evening routine' }).click();
    await expect(page.getByRole('heading', { name: 'Brush teeth' })).toBeVisible();
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(1);
    await page.getByRole('button', { name: 'Back to routines' }).click();

    await expect(page).toHaveURL('/routines');
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(0);
  });

  test('says the screen may turn off when the browser refuses the wake lock, and stops saying it once the browser allows it', async ({
    page,
  }) => {
    await watchScreenWakeLocks(page, 'refused');
    await createAccount(page, 'screen-refused@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [shower]);

    await startRoutine(page, 'Morning routine');

    const message = page.getByText(MESSAGE);
    await expect(message).toBeVisible();
    expect(await isAbove(message, page.getByRole('region', { name: 'Current step' }))).toBe(true);

    await allowScreenWakeLocks(page);
    await hidePage(page);
    await showPage(page);

    await expect(message).toHaveCount(0);
    expect(await countHeldScreenWakeLocks(page)).toBe(1);
  });

  test('says the screen may turn off in a browser without the Screen Wake Lock API, and still runs the routine', async ({
    page,
  }) => {
    await watchScreenWakeLocks(page, 'missing');
    await createAccount(page, 'screen-missing@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [shower]);

    await startRoutine(page, 'Morning routine');

    await expect(page.getByText(MESSAGE)).toBeVisible();

    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect(page.getByText(MESSAGE)).toHaveCount(0);
  });

  test('fits the message with the run screen at desktop and phone sizes, with short titles and with the longest titles and a save note', async ({
    page,
  }) => {
    const longTitle = `Make the bed ${'and fold the blanket neatly '.repeat(7)}`
      .slice(0, 200)
      .trim();
    const longStep = `Fold ${'the blanket into thirds carefully '.repeat(6)}`.slice(0, 200).trim();
    const message = page.getByText(MESSAGE);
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
    await expect(message).toBeVisible();

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ]) {
      await page.setViewportSize(viewport);
      await expect.poll(() => readRunScreenLayout(page)).toEqual(laidOut);
      expect(await isInsideScreen(page, message)).toBe(true);
    }

    await startRoutine(page, 'Long routine');
    await expect(page.getByRole('heading', { name: 'Smooth the sheet' })).toBeVisible();
    await deleteTask(page, bed);
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByText('“Smooth the sheet” was not saved')).toBeVisible();
    await expect(page.getByRole('heading', { name: longStep })).toBeVisible();

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ]) {
      await page.setViewportSize(viewport);
      await expect.poll(() => readRunScreenLayout(page)).toEqual(laidOut);
      expect(await isInsideScreen(page, message)).toBe(true);
      await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeInViewport({
        ratio: 1,
      });
    }
  });
});

import { isInsideScreen, isOnTop, readBox } from './_fixtures/boxes';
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
  countTakenScreenWakeLocks,
  hidePage,
  showPage,
  watchScreenWakeLocks,
} from './_fixtures/screen-wake-lock';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const MESSAGE = 'The app could not keep the screen on, so it may turn off during this run.';

const laidOut = {
  isPageInsideScreenWidth: true,
  arePartsOnScreen: true,
  arePartsApart: true,
  areTextsInsideTheirCards: true,
};

test.describe('keep the screen on while a routine runs', () => {
  test('holds a screen wake lock from the run start, lets Keep screen awake turn it off and on, and releases it when the run ends or is minimized', async ({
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
    const keepAwake = page.getByRole('button', { name: 'Keep screen awake' });

    await startRoutine(page, 'Morning routine');

    await expect(page.getByRole('heading', { name: 'Shower' })).toBeVisible();
    await expect(keepAwake).toHaveAttribute('aria-pressed', 'true');
    await expect(keepAwake).toBeInViewport({ ratio: 1 });
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(1);

    await hidePage(page);

    expect(await countHeldScreenWakeLocks(page)).toBe(0);

    await showPage(page);

    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(1);
    expect(await countTakenScreenWakeLocks(page)).toBe(2);

    await keepAwake.click();

    await expect(keepAwake).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(0);

    await hidePage(page);
    await showPage(page);

    expect(await countTakenScreenWakeLocks(page)).toBe(2);

    await keepAwake.click();

    await expect(keepAwake).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(1);
    await expect(page.getByRole('button', { name: 'Why the screen may turn off' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect(keepAwake).toHaveCount(0);
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(0);

    await hidePage(page);
    await showPage(page);

    expect(await countTakenScreenWakeLocks(page)).toBe(3);

    await page.getByRole('button', { name: 'Back to routines' }).last().click();
    await page.getByRole('button', { name: 'Start Evening routine' }).click();
    await expect(page.getByRole('heading', { name: 'Brush teeth' })).toBeVisible();
    await expect(keepAwake).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(1);
    await page.getByRole('button', { name: 'Minimize routine' }).click();

    await expect(page).toHaveURL('/routines');
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(0);
  });

  test('shows Keep screen awake off with an info button that explains a refusal, and keeps the screen on when pressed once the browser allows it', async ({
    page,
  }) => {
    await watchScreenWakeLocks(page, 'refused');
    await createAccount(page, 'screen-refused@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [shower]);
    const keepAwake = page.getByRole('button', { name: 'Keep screen awake' });
    const info = page.getByRole('button', { name: 'Why the screen may turn off' });

    await startRoutine(page, 'Morning routine');

    await expect(info).toBeVisible();
    await expect(keepAwake).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByText(MESSAGE)).toHaveCount(0);

    await info.click();

    await expect(page.getByRole('tooltip')).toHaveText(MESSAGE);
    expect(await isInsideScreen(page, page.getByRole('tooltip'))).toBe(true);

    let infoBox = await readBox(info);
    await expect
      .poll(async () => {
        const latest = await readBox(info);
        const isStable = latest.x === infoBox.x && latest.y === infoBox.y;
        infoBox = latest;
        return isStable;
      })
      .toBe(true);
    await page.mouse.click(infoBox.x + infoBox.width / 2, infoBox.y + infoBox.height / 2);

    await expect(page.getByText(MESSAGE)).toHaveCount(0);

    await info.press('Enter');

    await expect(page.getByRole('tooltip')).toHaveText(MESSAGE);

    await page.keyboard.press('Escape');

    await expect(page.getByText(MESSAGE)).toHaveCount(0);

    await allowScreenWakeLocks(page);
    await keepAwake.click();

    await expect(keepAwake).toHaveAttribute('aria-pressed', 'true');
    await expect(info).toHaveCount(0);
    await expect.poll(() => countHeldScreenWakeLocks(page)).toBe(1);
  });

  test('shows Keep screen awake off with the info button in a browser without the Screen Wake Lock API, and still runs the routine', async ({
    page,
  }) => {
    await watchScreenWakeLocks(page, 'missing');
    await createAccount(page, 'screen-missing@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [shower]);

    await startRoutine(page, 'Morning routine');

    await expect(page.getByRole('button', { name: 'Why the screen may turn off' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Keep screen awake' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );

    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Why the screen may turn off' })).toHaveCount(0);
  });

  test('fits the buttons and the open explanation with the run screen, with short titles and with the longest titles and a save note', async ({
    page,
  }) => {
    const longTitle = `Make the bed ${'and fold the blanket neatly '.repeat(7)}`
      .slice(0, 200)
      .trim();
    const longStep = `Fold ${'the blanket into thirds carefully '.repeat(6)}`.slice(0, 200).trim();
    const tooltip = page.getByRole('tooltip');
    const keepAwake = page.getByRole('button', { name: 'Keep screen awake' });
    const info = page.getByRole('button', { name: 'Why the screen may turn off' });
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
    await info.click();

    await expect(tooltip).toHaveText(MESSAGE);
    await expect.poll(() => readRunScreenLayout(page)).toEqual(laidOut);
    expect(await isInsideScreen(page, tooltip)).toBe(true);
    expect(await isOnTop(tooltip)).toBe(true);
    await expect(keepAwake).toBeInViewport({ ratio: 1 });
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Short routine complete' })).toBeVisible();

    await startRoutine(page, 'Long routine');
    await expect(page.getByRole('heading', { name: 'Smooth the sheet' })).toBeVisible();
    await archiveTask(page, bed);
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await expect(page.getByText('“Smooth the sheet” was not saved')).toBeVisible();
    await expect(page.getByRole('heading', { name: longStep })).toBeVisible();
    await info.click();

    await expect(tooltip).toHaveText(MESSAGE);
    await expect.poll(() => readRunScreenLayout(page)).toEqual(laidOut);
    expect(await isInsideScreen(page, tooltip)).toBe(true);
    expect(await isOnTop(tooltip)).toBe(true);
    await expect(keepAwake).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeInViewport({
      ratio: 1,
    });
  });
});

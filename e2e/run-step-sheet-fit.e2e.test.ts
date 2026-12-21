import { isEachInside } from './_fixtures/boxes';
import {
  addRoutine,
  addTask,
  readRunScreenLayout,
  readRunStepSheetLayout,
  startRoutine,
} from './_fixtures/routine-run';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const laidOut = {
  isPageInsideScreenWidth: true,
  arePartsOnScreen: true,
  arePartsApart: true,
  areTextsInsideTheirCards: true,
};

const sheetLaidOut = {
  isSheetFullScreen: true,
  isHeaderInsideSheet: true,
  areRowTextsInsideSheetWidth: true,
};

test.describe('run step bar and sheet fit', () => {
  test('fits the run screen at desktop and phone sizes, and the bar and open sheet at phone size, with plain steps', async ({
    page,
  }) => {
    await createAccount(page, 'run-step-sheet-plain@example.com');
    const makeBed = await addTask(page, { title: 'Make bed' });
    const shower = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [makeBed, shower]);
    await startRoutine(page, 'Morning routine');
    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => readRunScreenLayout(page)).toEqual(laidOut);
    await page.setViewportSize({ width: 393, height: 659 });
    await expect.poll(() => readRunScreenLayout(page)).toEqual(laidOut);
    const stepBar = page.getByRole('button', { name: /^Morning routine/ });
    await expect.poll(() => isEachInside(stepBar.getByText(/./), stepBar)).toBe(true);
    await stepBar.click();
    await expect.poll(() => readRunStepSheetLayout(page, 'Morning routine')).toEqual(sheetLaidOut);
  });

  test('fits the bar and the open sheet with the longest names and 40 steps, and opens the sheet at the current step', async ({
    page,
  }) => {
    const longName = `Morning routine ${'before the early train on gym days '.repeat(3)}`.trim();
    const longTitle = `Make the bed ${'and fold the blanket neatly '.repeat(7)}`
      .slice(0, 200)
      .trim();
    const longStep = `Fold ${'the blanket into thirds carefully '.repeat(6)}`.slice(0, 200).trim();
    const steps = [
      { title: 'Wake up', estimateSeconds: 60 },
      { title: longStep, estimateSeconds: 3600 },
      ...Array.from({ length: 38 }, (_, index) => ({
        title: `Stretch ${index + 3}`,
        estimateSeconds: 60,
      })),
    ];
    await createAccount(page, 'run-step-sheet-long@example.com');
    const task = await addTask(page, { title: longTitle, steps });
    await addRoutine(page, longName, [task]);
    const stepBar = page.getByRole('button', { name: /Up next|Last step/ });
    const sheet = page.getByRole('dialog', { name: `${longName} steps` });
    const rows = sheet.getByRole('listitem');
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await startRoutine(page, longName);
    await done.click();
    await expect(stepBar).toContainText('Previous: Wake up');

    for (const viewport of [
      { width: 1280, height: 800 },
      { width: 393, height: 659 },
    ]) {
      await page.setViewportSize(viewport);
      await expect.poll(() => readRunScreenLayout(page)).toEqual(laidOut);
      await expect(done).toBeInViewport({ ratio: 1 });
    }

    await expect.poll(() => isEachInside(stepBar.getByText(/./), stepBar)).toBe(true);
    await stepBar.click();
    await expect(rows).toHaveCount(42);
    await expect.poll(() => readRunStepSheetLayout(page, longName)).toEqual(sheetLaidOut);
    await expect(sheet.getByRole('heading', { name: longStep })).toBeInViewport({ ratio: 1 });
    await expect(rows.nth(3)).toBeInViewport({ ratio: 1 });
    await rows.nth(41).scrollIntoViewIfNeeded();
    await expect(rows.nth(41)).toBeInViewport({ ratio: 1 });
    await expect.poll(() => isEachInside(rows.nth(41), sheet)).toBe(true);
    await sheet.getByRole('button', { name: 'Close steps' }).click();

    for (let step = 3; step <= 30; step += 1) {
      await done.click();
      await expect(current.getByText(`Step ${step} of 40`)).toBeVisible();
    }
    await stepBar.click();

    await expect(rows.nth(31)).toHaveAttribute('aria-current', 'step');
    await expect(rows.nth(31)).toBeInViewport({ ratio: 1 });
    await expect.poll(() => isEachInside(rows.nth(31), sheet)).toBe(true);
  });
});

import { isEachInside } from './_fixtures/boxes';
import { addRoutine, addTask, readRunStepSheetLayout, startRoutine } from './_fixtures/routine-run';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

const sheetLaidOut = {
  isSheetFullScreen: true,
  isHeaderInsideSheet: true,
  areRowTextsInsideSheetWidth: true,
};

test.describe('run step bar and sheet', () => {
  test('shows the previous and next step in the bar, opens every step with its mark in the sheet by mouse or Enter, keeps the sheet current as a step runs out, and closes it by button, Escape, or the end of the run', async ({
    page,
  }) => {
    const stepBar = page.getByRole('button', { name: /^Morning routine/ });
    const sheet = page.getByRole('dialog', { name: 'Morning routine steps' });
    const rows = sheet.getByRole('listitem');
    const done = page.getByRole('button', { name: 'Done', exact: true });
    const current = page.getByRole('region', { name: 'Current step' });
    await page.clock.install();
    await createAccount(page, 'run-step-sheet@example.com');
    const makeBed = await addTask(page, {
      title: 'Make bed',
      steps: [
        { title: 'Make bed', estimateSeconds: 60 },
        { title: 'Fold blanket', estimateSeconds: 180 },
      ],
    });
    const shower = await addTask(page, {
      title: 'Shower',
      steps: [{ title: 'Shower', estimateSeconds: 600 }],
    });
    const getDressed = await addTask(page, { title: 'Get dressed' });
    await addRoutine(page, 'Morning routine', [makeBed, shower, getDressed]);
    await startRoutine(page, 'Morning routine');

    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();
    await expect(stepBar).toContainText('Up next: Fold blanket');
    await expect(stepBar).not.toContainText('Shower');
    await expect(stepBar).not.toContainText('Previous:');
    await expect.poll(() => isEachInside(stepBar.getByText(/./), stepBar)).toBe(true);

    await done.click();

    await expect(current.getByRole('heading', { name: 'Fold blanket' })).toBeVisible();
    await expect(stepBar).toContainText('Previous: Make bed');
    await expect(stepBar).toContainText('Up next: Shower');
    await expect(stepBar).not.toContainText('Get dressed');
    await expect.poll(() => isEachInside(stepBar.getByText(/./), stepBar)).toBe(true);

    await stepBar.click();

    await expect(sheet.getByRole('heading', { name: 'Morning routine' })).toBeVisible();
    await expect(rows).toHaveCount(8);
    await expect(rows.nth(0)).toContainText('Morning routine');
    await expect(rows.nth(0)).toContainText('19 min');
    await expect(rows.nth(1)).toContainText('Make bed');
    await expect(rows.nth(1)).toContainText('Task');
    await expect(rows.nth(1)).toContainText('4 min');
    await expect(rows.nth(2)).toContainText('Make bed');
    await expect(rows.nth(2)).toContainText('1 min');
    await expect(rows.nth(2).getByLabel('Done')).toBeVisible();
    await expect(rows.nth(3)).toContainText('Fold blanket');
    await expect(rows.nth(3)).toContainText(/[23]:\d\d left/);
    await expect(rows.nth(3)).toHaveAttribute('aria-current', 'step');
    await expect(rows.nth(3).getByLabel('Done')).toHaveCount(0);
    await expect(rows.nth(5)).toContainText('Shower');
    await expect(rows.nth(5)).toContainText('10 min');
    await expect(rows.nth(7)).toContainText('Get dressed');
    await expect(rows.nth(7)).toContainText('5 min');
    for (const index of [5, 7]) {
      await expect(rows.nth(index)).not.toHaveAttribute('aria-current', 'step');
      await expect(rows.nth(index).getByLabel('Done')).toHaveCount(0);
    }
    await expect.poll(() => readRunStepSheetLayout(page, 'Morning routine')).toEqual(sheetLaidOut);

    await sheet.getByRole('button', { name: 'Close steps' }).click();

    await expect(sheet).toBeHidden();
    await expect(stepBar).toBeFocused();

    await page.keyboard.press('Enter');

    await expect(sheet).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(sheet).toBeHidden();

    await stepBar.click();
    await expect(rows.nth(3)).toHaveAttribute('aria-current', 'step');
    await page.clock.fastForward('03:01');

    await expect(rows.nth(3).getByLabel('Done')).toBeVisible();
    await expect(rows.nth(5)).toHaveAttribute('aria-current', 'step');

    await sheet.getByRole('button', { name: 'Close steps' }).click();
    await done.click();

    await expect(current.getByRole('heading', { name: 'Get dressed' })).toBeVisible();
    await expect(stepBar).toContainText('Previous: Shower');
    await expect(stepBar).toContainText('Last step');

    await stepBar.click();
    await expect(rows.nth(7)).toHaveAttribute('aria-current', 'step');
    await page.clock.fastForward('05:01');

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect(sheet).toBeHidden();
  });
});

import { createAccount } from './_fixtures/account';
import { isAbove, readBox } from './_fixtures/boxes';
import { addRoutine, addTask, startRoutine } from './_fixtures/routine-run';
import { addTabata } from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('run progress in the step sheet', () => {
  test('shows the step number, the end time, and the time left at the top of a full screen sheet, and keeps them in place while 40 steps scroll', async ({
    page,
  }) => {
    const sheet = page.getByRole('dialog', { name: 'Morning routine steps' });
    const rows = sheet.getByRole('listitem');
    const progress = sheet.getByRole('progressbar', { name: 'Run progress' });
    await page.clock.install({ time: new Date('2026-12-21T15:00:00Z') });
    await createAccount(page, 'run-sheet-progress@example.com');
    const task = await addTask(page, {
      title: 'Stretch',
      steps: Array.from({ length: 40 }, (_, index) => ({
        title: `Stretch ${index + 1}`,
        estimateSeconds: 60,
      })),
    });
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await page.getByRole('button', { name: /^Morning routine/ }).click();

    await expect(sheet.getByText('Step 2 of 40', { exact: true })).toBeVisible();
    await expect(sheet.getByText(/^ends \d\d:\d\d$/)).toBeVisible();
    await expect(progress).toHaveAttribute('aria-valuenow', '1');
    await expect(rows.nth(3)).toContainText('Stretch 2');
    await expect(rows.nth(3)).toContainText(/0:5\d left|1:00 left/);
    await expect(rows.nth(4)).toContainText('1 min');

    await page.clock.runFor(30_000);

    await expect(rows.nth(3)).toContainText(/0:2\d left|0:30 left/);

    const before = await readBox(progress);
    await rows.nth(41).scrollIntoViewIfNeeded();
    await expect(rows.nth(41)).toBeInViewport({ ratio: 1 });
    await expect(rows.nth(3)).not.toBeInViewport();
    expect(await readBox(progress)).toEqual(before);
    await expect(progress).toBeInViewport({ ratio: 1 });

    await page.clock.runFor(10_000);
    await expect(rows.nth(41)).toBeInViewport({ ratio: 1 });

    await page.clock.runFor(21_000);

    await expect(sheet.getByText('Step 3 of 40', { exact: true })).toBeVisible();
    await expect(progress).toHaveAttribute('aria-valuenow', '2');
  });

  test('shows the current step, its round, and one bar for each round at the top of the sheet, and moves them on as the step runs out', async ({
    page,
  }) => {
    const sheet = page.getByRole('dialog', { name: 'Morning routine steps' });
    const list = sheet.getByRole('list', { name: 'Steps in this run' });
    const bars = sheet.getByTestId('loop-bar');
    await page.clock.install({ time: new Date('2026-12-21T15:00:00Z') });
    await createAccount(page, 'run-sheet-round@example.com');
    const task = await addTabata(page, 8);
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    await page.getByRole('button', { name: /^Morning routine/ }).click();

    await expect(sheet.getByRole('heading', { name: 'Work' })).toBeInViewport({ ratio: 1 });
    await expect(sheet.getByText('1 of 8', { exact: true })).toHaveCount(2);
    await expect(bars).toHaveCount(8);
    await expect(bars.last()).toBeInViewport({ ratio: 1 });
    expect(await isAbove(bars.last(), list)).toBe(true);

    await page.clock.runFor(21_000);
    await expect(sheet.getByRole('heading', { name: 'Rest' })).toBeVisible();

    await page.clock.runFor(10_000);
    await expect(sheet.getByRole('heading', { name: 'Work' })).toBeVisible();
    await expect(sheet.getByText('2 of 8', { exact: true })).toHaveCount(2);
  });
});

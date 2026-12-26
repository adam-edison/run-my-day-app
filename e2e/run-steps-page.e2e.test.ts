import { createAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import { addRoutine, addTask, openRunSteps, startRoutine } from './_fixtures/routine-run';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the page of steps of a run', () => {
  test('keeps the top bar in place while 40 steps scroll, and opens at the current step', async ({
    page,
  }) => {
    await page.clock.install({ time: new Date('2026-12-21T15:00:00Z') });
    await createAccount(page, 'run-steps-scroll@example.com');
    const task = await addTask(page, {
      title: 'Stretch',
      steps: Array.from({ length: 40 }, (_, index) => ({
        title: `Stretch ${index + 1}`,
        estimateSeconds: 60,
      })),
    });
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    for (let finished = 0; finished < 29; finished += 1) {
      await page.getByRole('button', { name: 'Done', exact: true }).click();
    }

    const rows = (await openRunSteps(page)).getByRole('listitem');

    await expect(rows.nth(30)).toHaveAttribute('aria-current', 'step');
    await expect(rows.nth(30)).toBeInViewport({ ratio: 1 });
    await expect(rows.nth(0)).not.toBeInViewport();
    const title = page.getByRole('heading', { level: 1, name: 'Step 30 of 40' });
    const before = await readBox(title);
    await rows.nth(40).scrollIntoViewIfNeeded();
    await expect(rows.nth(40)).toBeInViewport({ ratio: 1 });
    await rows.nth(0).scrollIntoViewIfNeeded();
    await expect(rows.nth(0)).toBeInViewport({ ratio: 1 });
    expect(await readBox(title)).toEqual(before);
    await page.clock.runFor(5000);
    await expect(rows.nth(0)).toBeInViewport({ ratio: 1 });
  });
});

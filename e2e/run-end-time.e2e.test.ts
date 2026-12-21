import { createAccount } from './_fixtures/account';
import { addRoutine, addTask, startRoutine } from './_fixtures/routine-run';
import { readRunEndTimeLayout } from './_fixtures/run-end-time';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 }, timezoneId: 'America/New_York' });

const laidOut = {
  isPageInsideScreenWidth: true,
  isEndTimeOnScreen: true,
  areApart: true,
  isOneLine: true,
  areTextsInsideTheirCard: true,
};

test.describe('the end time of a run', () => {
  test('shows when the run ends beside the step count, keeps it while the countdown runs, and moves it earlier when a step is done early', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const timer = page.getByRole('timer', { name: 'Time left' });
    await page.clock.install({ time: new Date('2026-12-16T12:30:00.000Z') });
    await createAccount(page, 'run-end-time@example.com');
    const makeBed = await addTask(page, { title: 'Make bed' });
    const shower = await addTask(page, { title: 'Shower' });
    const dress = await addTask(page, { title: 'Get dressed' });
    await addRoutine(page, 'Morning routine', [makeBed, shower, dress]);
    await page.clock.setSystemTime(new Date('2026-12-16T12:37:20.000Z'));

    await startRoutine(page, 'Morning routine');

    await expect(current.getByText('Step 1 of 3')).toBeVisible();
    await expect(current.getByText('ends 07:52')).toBeVisible();
    await expect.poll(() => readRunEndTimeLayout(page)).toEqual(laidOut);

    await page.clock.fastForward('01:10');

    await expect(timer).toHaveText(/^3:[45]\d$/);
    await expect(current.getByText('ends 07:52')).toBeVisible();

    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(current.getByText('Step 2 of 3')).toBeVisible();
    await expect(current.getByText('ends 07:48')).toBeVisible();

    await page.clock.fastForward('05:01');

    await expect(current.getByText('Step 3 of 3')).toBeVisible();
    await expect(current.getByText('ends 07:48')).toBeVisible();

    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect(page.getByText(/^ends /)).toHaveCount(0);
  });

  test('fits the step count and the end time on one line on the last of 40 steps with a long step title', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    await page.clock.install({ time: new Date('2026-12-17T04:50:00.000Z') });
    await createAccount(page, 'run-end-time-longest@example.com');
    const longTitle = 'Wash every window in the house and wipe each sill dry '.repeat(3).trim();
    const steps = Array.from({ length: 40 }, (_, index) => ({
      title: index === 39 ? longTitle : `Step ${index + 1}`,
      estimateSeconds: 60,
    }));
    const chores = await addTask(page, { title: 'Chores', steps });
    await addRoutine(page, 'Evening routine', [chores]);
    await page.clock.setSystemTime(new Date('2026-12-17T04:58:00.000Z'));

    await startRoutine(page, 'Evening routine');
    for (let step = 1; step < 40; step += 1) {
      await expect(current.getByText(`Step ${step} of 40`)).toBeVisible();
      await page.getByRole('button', { name: 'Done', exact: true }).click();
    }

    await expect(current.getByText('Step 40 of 40')).toBeVisible();
    await expect(current.getByText('ends 23:59')).toBeVisible();
    await expect.poll(() => readRunEndTimeLayout(page)).toEqual(laidOut);
  });
});

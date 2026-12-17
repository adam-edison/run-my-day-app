import { readHistoryLayout } from './_fixtures/layout';
import { addRoutine, addTask } from './_fixtures/routine-run';
import { createAccount } from './_fixtures/account';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const laidOut = {
  arePartsOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsApart: true,
  isSearchTextWhole: true,
};

test.describe('routine runs in History', () => {
  test('runs a routine of two tasks and finds the run start, both step runs, and the run end in History, by kind and by search', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    const entries = page.getByRole('listitem');
    const search = page.getByLabel('Search history');
    const filters = page.getByRole('group', { name: 'Show' });
    const historyParts = { search, filters: filters.getByRole('button'), entries };
    const runStarted = entries.filter({ hasText: 'Run started' });
    const makeBedRun = entries.filter({
      hasText: 'est 1 min · real 20 s · Done',
    });
    const showerRun = entries.filter({
      hasText: 'est 1 min · real 1 min · Done',
    });
    const runComplete = entries.filter({ hasText: 'Run complete · 2 steps' });
    await page.clock.install();
    await createAccount(page, 'routine-run-history@example.com');
    const makeBed = await addTask(page, {
      title: 'Make bed',
      steps: [{ title: 'Make bed', estimateSeconds: 60 }],
    });
    const shower = await addTask(page, {
      title: 'Shower',
      steps: [{ title: 'Shower', estimateSeconds: 60 }],
    });
    await addRoutine(page, 'Morning routine', [makeBed, shower]);

    await page.goto('/routines');
    await page.getByRole('button', { name: 'Start Morning routine' }).click();
    await expect(current.getByText('Step 1 of 2')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Make bed' })).toBeVisible();

    await page.clock.fastForward('00:20');
    await done.click();
    await expect(current.getByText('Step 2 of 2')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Shower' })).toBeVisible();

    await page.clock.fastForward('01:01');
    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();

    await page.goto('/history');
    await expect(runStarted).toContainText('Morning routine');
    await expect(runStarted).toContainText('Routine');
    await expect(makeBedRun).toContainText('Make bed');
    await expect(makeBedRun).toContainText('Step');
    await expect(makeBedRun).toContainText('Morning routine');
    await expect(showerRun).toContainText('Shower');
    await expect(showerRun).toContainText('Morning routine');
    await expect(runComplete).toContainText('Morning routine');
    await expect(runComplete).toContainText('Routine');
    const texts = await entries.allInnerTexts();
    const runOrder = ['Run complete', 'real 1 min', 'real 20 s', 'Run started'].map(text =>
      texts.findIndex(entry => entry.includes(text))
    );
    expect(runOrder).toEqual([...runOrder].sort((first, second) => first - second));

    await filters.getByRole('button', { name: 'Routines', exact: true }).click();
    await expect(entries).toHaveCount(2);
    await expect(runComplete).toHaveCount(1);
    await expect(runStarted).toHaveCount(1);
    await expect.poll(() => readHistoryLayout(page, historyParts)).toEqual(laidOut);

    await filters.getByRole('button', { name: 'Steps', exact: true }).click();
    await expect(makeBedRun).toHaveCount(1);
    await expect(showerRun).toHaveCount(1);

    await search.fill('est 1 min');
    await expect(entries).toHaveCount(2);
    await expect.poll(() => readHistoryLayout(page, historyParts)).toEqual(laidOut);

    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(entries).toHaveCount(2);
    await expect.poll(() => readHistoryLayout(page, historyParts)).toEqual(laidOut);
  });
});

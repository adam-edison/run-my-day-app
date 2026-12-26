import { historyField, openHistorySearch } from './_fixtures/history';
import { readHistoryLayout } from './_fixtures/layout';
import { addRoutine, addTask } from './_fixtures/routine-run';
import { createAccount } from './_fixtures/account';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { expect, test } from './_fixtures/test-with-server';

const laidOut = {
  arePartsOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsApart: true,
  isSearchTextWhole: true,
};

test.describe('routine runs in History', () => {
  test('runs a routine of two tasks and finds the run start, both step runs, and the run end in History, by kind and by search, at phone size', async ({
    page,
  }, testInfo) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    const entries = page.getByRole('listitem');
    const search = page.getByLabel('Search history');
    const filters = page.getByRole('group', { name: 'Show' });
    const historyParts = { search, filters: filters.getByRole('button'), entries };
    const runStarted = entries.filter({ hasText: 'Run started' });
    const makeBedRun = entries.filter({ hasText: /Make bed2\d s$/ });
    const showerRun = entries.filter({ hasText: /Shower1 min$/ });
    const runEnded = entries.filter({ hasText: 'Run ended' });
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
    await expect(runEnded).toHaveCount(1);
    const texts = await entries.allTextContents();
    const runOrder = [/Run ended$/, /Shower1 min$/, /Make bed2\d s$/, /Run started$/].map(text =>
      texts.findIndex(entry => text.test(entry))
    );
    expect(runOrder[0]).toBe(0);
    expect(runOrder).toEqual([...runOrder].sort((first, second) => first - second));

    await makeBedRun.getByRole('button').click();
    const stepDetails = page.getByRole('dialog', { name: 'Make bed' });
    await expect(historyField(stepDetails, 'Task')).toHaveText('TaskMake bed');
    await expect(historyField(stepDetails, 'Routine')).toHaveText('RoutineMorning routine');
    await expect(historyField(stepDetails, 'Length')).toHaveText('Length1 min');
    await expect(historyField(stepDetails, 'Time spent')).toHaveText(/^Time spent2\d s$/);
    await expect(historyField(stepDetails, 'Result')).toHaveText('ResultDone');
    await savePullRequestScreenshot(page, testInfo, '01-history-details-of-a-step');
    await page.keyboard.press('Escape');

    await runEnded.getByRole('button').click();
    const runDetails = page.getByRole('dialog', { name: 'Morning routine' });
    await expect(historyField(runDetails, 'Started')).toHaveText(/^Started\d+:\d\d$/);
    await expect(historyField(runDetails, 'Done')).toHaveText('Done2 steps');
    await expect(historyField(runDetails, 'Result')).toHaveText('ResultComplete');
    await savePullRequestScreenshot(page, testInfo, '02-history-details-of-a-run-end');
    await page.keyboard.press('Escape');
    await expect(runDetails).toBeHidden();

    await filters.getByRole('button', { name: 'Routines', exact: true }).click();
    await expect(entries).toHaveCount(2);
    await expect(runEnded).toHaveCount(1);
    await expect(runStarted).toHaveCount(1);
    await expect.poll(() => readHistoryLayout(page, historyParts)).toEqual(laidOut);

    await filters.getByRole('button', { name: 'Steps', exact: true }).click();
    await expect(makeBedRun).toHaveCount(1);
    await expect(showerRun).toHaveCount(1);
    await savePullRequestScreenshot(page, testInfo, '03-history-with-only-steps');

    await (await openHistorySearch(page)).fill('est 1 min');
    await expect(entries).toHaveCount(2);
    await expect.poll(() => readHistoryLayout(page, historyParts)).toEqual(laidOut);
  });
});

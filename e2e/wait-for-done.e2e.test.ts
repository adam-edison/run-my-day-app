import { createAccount } from './_fixtures/account';
import { addRoutine, addTask, readRunScreenLayout, startRoutine } from './_fixtures/routine-run';
import { expect, test } from './_fixtures/test-with-server';

const runLaidOut = {
  isPageInsideScreenWidth: true,
  arePartsOnScreen: true,
  arePartsApart: true,
  areTextsInsideTheirCards: true,
};

test.describe('wait for done', () => {
  test('fits the run screen in overtime with the longest names', async ({ page }) => {
    const longTitle = `Get ready ${'for the early gym class downtown '.repeat(7)}`
      .slice(0, 200)
      .trim();
    const longStep = `Pack ${'the gym bag with shoes and a towel '.repeat(6)}`.slice(0, 200).trim();
    const longName = `Gym routine ${'before the early train on weekdays '.repeat(3)}`.trim();
    await page.clock.install();
    await createAccount(page, 'wait-for-done-fit@example.com');
    const task = await addTask(page, {
      title: longTitle,
      steps: [
        { title: longStep, estimateSeconds: 30, waitForDone: true },
        { title: 'Put on shoes', estimateSeconds: 30 },
      ],
    });
    await addRoutine(page, longName, [task]);
    await startRoutine(page, longName);
    await expect(page.getByRole('timer', { name: 'Time left' })).toHaveText('0:30');

    await page.clock.fastForward('01:00:31');

    await expect(page.getByRole('timer', { name: /overtime$/ })).toHaveText(/^\+1:00:0\d$/);
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runLaidOut);
    await expect(page.getByRole('button', { name: 'Done', exact: true })).toBeInViewport({
      ratio: 1,
    });
  });
});

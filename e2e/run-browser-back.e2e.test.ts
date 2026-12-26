import { createAccount } from './_fixtures/account';
import { addRoutine, addTask, openRunSteps, startRoutine } from './_fixtures/routine-run';
import { expect, test } from './_fixtures/test-with-server';

test.describe('the Back of the browser after a run', () => {
  for (const { name, email, isEndedOnStepsPage } of [
    { name: 'the run screen', email: 'run-back-run@example.com', isEndedOnStepsPage: false },
    { name: 'the page of steps', email: 'run-back-steps@example.com', isEndedOnStepsPage: true },
  ]) {
    test(`shows the end of the run, and starts no new run, with the Back of the browser after a reload and an end on ${name}`, async ({
      page,
    }) => {
      const complete = page.getByRole('heading', { name: 'Morning routine complete' });
      await page.clock.install();
      await createAccount(page, email);
      const shower = await addTask(page, { title: 'Shower' });
      await addRoutine(page, 'Morning routine', [shower]);
      await startRoutine(page, 'Morning routine');
      await openRunSteps(page);
      await page.reload();
      await expect(page.getByRole('heading', { level: 1, name: 'Step 1 of 1' })).toBeVisible();
      if (!isEndedOnStepsPage) {
        await page.getByRole('button', { name: 'Back', exact: true }).click();
        await expect(page.getByRole('timer')).toBeVisible();
      }
      await page.clock.fastForward('05:01');
      await expect(complete).toBeVisible();
      await page.getByRole('button', { name: 'Back to routines' }).click();
      await expect(page).toHaveURL('/routines');

      await page.goBack();

      await expect(page).toHaveURL(/\/run$/);
      await expect(complete).toBeVisible();
      await expect(page.getByText('No task in this routine plays now.')).toHaveCount(0);
    });
  }
});

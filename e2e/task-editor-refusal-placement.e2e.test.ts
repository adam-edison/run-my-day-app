import { createAccount } from './_fixtures/account';
import { changeNextRequest } from './_fixtures/changed-request';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { dueDateDialog, setRepeatCount } from './_fixtures/due';
import { readRefusalPlacement } from './_fixtures/refusal-placement';
import { addTask } from './_fixtures/routine-run';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

const csrf = { 'x-csrf-token': 'orpc' };

const shownUnderSaveLine = {
  isPageInsideScreenWidth: true,
  isReasonInsideScreen: true,
  isReasonBetweenSaveLineAndTitle: true,
};

const endCountRefusal =
  'This task was completed elsewhere, so the number of times is now too low. ' +
  'Choose a higher number to save.';

const repeatedStepRefusal =
  'The server rejected these steps because one appears twice. ' + 'Your changes are not saved.';

const dailyThreeTimes = {
  type: 'dueDates',
  rule: { frequency: 'daily', interval: 1, skipWeekends: false },
  ends: { type: 'afterCount', count: 3, completedCount: 0 },
};

const longSteps = Array.from({ length: 10 }, (_, index) => ({
  title: `Take the morning vitamins with a full glass of water, part ${index + 1}`,
  estimateSeconds: 300,
}));

test.describe('task editor refusal placement', () => {
  test('shows the reason for a refused save right under "Not saved." at the top of the editor, on a phone and a desktop, for a short task and a long task', async ({
    page,
  }) => {
    const today = toIsoDate(dayFromToday(0));
    await createAccount(page, 'refusal-placement@example.com');
    const shortTask = await addTask(page, {
      title: 'Vitamins',
      due: { date: today, time: null },
      repeat: dailyThreeTimes,
    });
    const longTask = await addTask(page, {
      title: 'Morning vitamins',
      steps: longSteps,
      due: { date: today, time: null },
      repeat: dailyThreeTimes,
    });

    for (const { id, size } of [
      { id: shortTask.id, size: { width: 393, height: 659 } },
      { id: longTask.id, size: { width: 393, height: 659 } },
      { id: shortTask.id, size: { width: 1280, height: 800 } },
      { id: longTask.id, size: { width: 1280, height: 800 } },
    ]) {
      await page.setViewportSize(size);
      await page.goto(`/tasks/${id}`);
      await expect(page.getByText('All changes saved')).toBeVisible();
      const timesDone = await page.request.get(`/api/tasks/${id}`, { headers: csrf });
      const { repeat } = await timesDone.json();
      const doneBefore: number = repeat.ends.completedCount;
      await page.request.post(`/api/tasks/${id}/complete`, {
        headers: csrf,
        failOnStatusCode: true,
      });

      await page.getByRole('button', { name: 'Open the due date dialog' }).click();
      await setRepeatCount(page, `Ends after ${3 + doneBefore} times`, String(doneBefore + 1));
      await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();

      await expect(page.getByRole('alert')).toHaveText(endCountRefusal);
      await expect(page.getByText('Not saved.', { exact: true })).toBeVisible();
      await expect.poll(() => readRefusalPlacement(page)).toEqual(shownUnderSaveLine);

      await page.getByRole('button', { name: 'Open the due date dialog' }).click();
      await setRepeatCount(
        page,
        `Ends after ${doneBefore + 1} time${doneBefore === 0 ? '' : 's'}`,
        String(doneBefore + 4)
      );
      await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();

      await expect(page.getByText('All changes saved')).toBeVisible();
      await expect(page.getByRole('alert')).toHaveCount(0);
    }
  });

  test('shows a refused step save under "Not saved." at the top while the last step sits below the screen', async ({
    page,
  }) => {
    await createAccount(page, 'refusal-placement-steps@example.com');
    const task = await addTask(page, { title: 'Morning vitamins', steps: longSteps });
    await page.goto(`/tasks/${task.id}`);
    await expect(page.getByText('All changes saved')).toBeVisible();
    const title = page.getByLabel('Title', { exact: true });

    await changeNextRequest(page, '**/rpc/tasks/update', body => ({
      ...body,
      json: { ...body.json, steps: [...body.json.steps, ...body.json.steps] },
    }));
    await title.click();
    await title.pressSequentially(' today');

    await expect(page.getByRole('alert')).toHaveText(repeatedStepRefusal);
    await expect(title).toHaveValue('Morning vitamins today');
    await expect(page.getByRole('textbox', { name: 'Step 10' })).not.toBeInViewport();
    await expect.poll(() => readRefusalPlacement(page)).toEqual(shownUnderSaveLine);
  });
});

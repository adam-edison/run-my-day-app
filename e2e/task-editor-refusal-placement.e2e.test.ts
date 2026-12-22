import { createAccount } from './_fixtures/account';
import { changeNextRequest } from './_fixtures/changed-request';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { dueDateDialog, setRepeatCount } from './_fixtures/due';
import { readEditorRefusalLayout } from './_fixtures/refusal-layout';
import { addTask } from './_fixtures/routine-run';
import { completeTaskThroughApi } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { dueRow } from './_fixtures/detail-rows';
import { focusAtEnd } from './_fixtures/caret';

test.use({ viewport: { width: 393, height: 659 } });

const shownUnderSaveLine = {
  isPageInsideScreenWidth: true,
  isReasonInsideScreen: true,
  isReasonBelowTitleAndSaveLine: true,
};

const endCountRefusal =
  'This task was completed elsewhere, so the number of times is now too low. ' +
  'Choose a higher number to save.';

const repeatedStepRefusal =
  'The server rejected these steps because one appears twice. ' + 'Your changes are not saved.';

const dailyThreeTimes = {
  type: 'dueDates',
  ifMissed: 'oweAll',
  rule: { frequency: 'daily', interval: 1, skipWeekends: false },
  ends: { type: 'afterCount', count: 3, completedCount: 0 },
};

const longSteps = Array.from({ length: 10 }, (_, index) => ({
  title: `Take the morning vitamins with a full glass of water, part ${index + 1}`,
  estimateSeconds: 300,
}));

test.describe('task editor refusal placement', () => {
  test('shows the reason for a refused repeat count right under "Not saved." on a phone, for a short task and a long task', async ({
    page,
  }) => {
    const due = { date: toIsoDate(dayFromToday(0)), time: null, isOptional: false };
    await createAccount(page, 'refusal-placement@example.com');
    const shortTask = await addTask(page, { title: 'Vitamins', due, repeat: dailyThreeTimes });
    const longTask = await addTask(page, {
      title: 'Morning vitamins',
      steps: longSteps,
      due,
      repeat: dailyThreeTimes,
    });

    for (const id of [shortTask.id, longTask.id]) {
      await page.goto(`/tasks/${id}`);
      await expect(page.getByText('All changes saved')).toBeVisible();
      await completeTaskThroughApi(page, id);

      await dueRow(page).click();
      await setRepeatCount(page, 'Ends after 3 times', '1');
      await dueDateDialog(page).getByRole('button', { name: 'Set date' }).click();

      await expect(page.getByRole('alert')).toHaveText(endCountRefusal);
      await expect(page.getByText('Not saved.', { exact: true })).toBeVisible();
      await expect.poll(() => readEditorRefusalLayout(page)).toEqual(shownUnderSaveLine);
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
    await focusAtEnd(title);
    await title.pressSequentially(' today');

    await expect(page.getByRole('alert')).toHaveText(repeatedStepRefusal);
    await expect(title).toHaveValue('Morning vitamins today');
    await expect(page.getByRole('textbox', { name: 'Step 10' })).not.toBeInViewport();
    await expect.poll(() => readEditorRefusalLayout(page)).toEqual(shownUnderSaveLine);
  });
});

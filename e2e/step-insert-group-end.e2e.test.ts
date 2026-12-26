import { createAccount } from './_fixtures/account';
import {
  addTabataWithRoundAtTheEnd,
  readRemainingTopShift,
  readSettledTops,
  scrollToBottom,
  tabataSteps,
} from './_fixtures/insert-place';
import { savePullRequestScreenshot } from './_fixtures/screenshots';
import { openTask } from './_fixtures/step-groups';
import { readStepTitles } from './_fixtures/tasks';
import { fillNewStep } from './_fixtures/step-list';
import { expect, test } from './_fixtures/test-with-server';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

const roundSteps = [...tabataSteps.slice(0, 5), 'Round', ...tabataSteps.slice(5)];

test.describe('insert at the end of a group', () => {
  test('puts the new step inside the group, and Undo takes it out with the rows above in place', async ({
    page,
  }, testInfo) => {
    await createAccount(page, 'insert-group-end@example.com');
    await openTask(page, await addTabataWithRoundAtTheEnd(page));
    await page.getByRole('button', { name: 'Expand Round' }).click();
    await expect(page.getByRole('button', { name: 'Collapse Round' })).toBeVisible();
    await scrollToBottom(page);

    await chooseInEditorMenu(page, 'Insert between steps');
    await page.getByRole('button', { name: 'Insert at the end of the group Round' }).click();
    await fillNewStep(page, { name: 'Shake' });
    await expect.poll(() => readStepTitles(page)).toEqual([...roundSteps, 'Shake']);
    await expect(page.getByText('All changes saved')).toBeVisible();
    await savePullRequestScreenshot(page, testInfo, '01-new-step-at-the-end-of-the-group');

    await chooseInEditorMenu(page, 'Insert between steps');
    await expect(
      page.getByRole('button', { name: 'Insert in the group Round before Shake' })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Cancel' }).click();

    await page.getByRole('list', { name: 'Steps' }).hover();
    await page.mouse.wheel(0, -400);
    const tops = await readSettledTops(page);
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect.poll(() => readStepTitles(page)).toEqual(roundSteps);
    await expect.poll(() => readRemainingTopShift(page, tops)).toBeLessThanOrEqual(1);
  });
});

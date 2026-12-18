import { createAccount } from './_fixtures/account';
import { isAbove, isInsideScreen } from './_fixtures/boxes';
import { addTaskWithStepsThroughApi } from './_fixtures/routines';
import { addAndOpenTask, chooseStatus, readTaskThroughApi } from './_fixtures/tasks';
import { readPopupLayout } from './_fixtures/popup-layout';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 390, height: 844 } });

const laidOut = {
  isOnScreen: true,
  isPageInsideScreenWidth: true,
  arePartsInside: true,
  arePartsApart: true,
};

test.describe('task statuses and steps marked done', () => {
  test('lists the statuses in order, and shows Ready on the task row after choosing it in the editor', async ({
    page,
  }) => {
    const menu = page.getByRole('menu', { name: 'Status' });
    const row = page.getByRole('link', { name: 'Call the bank', exact: true });
    await createAccount(page, 'statuses-ready@example.com');
    await page.getByLabel('Task title').fill('Call the bank');
    await page.getByLabel('Task title').press('Enter');
    await row.click();

    await page
      .getByRole('form', { name: 'Edit task' })
      .getByRole('button', { name: 'Status, Inbox' })
      .click();
    await expect(menu.getByRole('menuitem')).toHaveText([
      'Inbox',
      'Ready',
      'Started',
      'Done',
      'Canceled',
      'Archived',
    ]);
    await menu.getByRole('menuitem', { name: 'Ready' }).click();
    await expect(page.getByText('All changes saved')).toBeVisible();
    await page.getByRole('button', { name: 'Back', exact: true }).click();

    await expect(row.getByRole('img', { name: 'Ready' })).toBeVisible();
  });

  test('redoes a step marked done, locks the done step, closes the completion question three ways, keeps the step time on completion, and undoes only the steps the completion closed', async ({
    page,
  }) => {
    const question = page.getByRole('dialog', { name: 'Complete all steps of this task?' });
    const undo = page.getByRole('button', { name: 'Undo', exact: true });
    const firstDone = page.getByRole('checkbox', { name: 'Clean kitchen 1 done', exact: true });
    const markSecond = page.getByRole('checkbox', { name: 'Mark Clean kitchen 2 done' });
    const markThird = page.getByRole('checkbox', { name: 'Mark Clean kitchen 3 done' });
    await createAccount(page, 'statuses-steps@example.com');
    const id = await addTaskWithStepsThroughApi(page, 'Clean kitchen', [600, 300, 300]);
    await page.goto(`/tasks/${id}`);

    await page.getByRole('checkbox', { name: 'Mark Clean kitchen 1 done' }).click();
    await page.keyboard.type('1200');
    await page.getByRole('button', { name: 'Mark done' }).click();
    await expect(firstDone).toBeChecked();
    await undo.click();
    await expect(firstDone).toHaveCount(0);
    await page.getByRole('button', { name: 'Redo', exact: true }).click();
    await expect(firstDone).toBeChecked();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();

    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Change the length of Clean kitchen 1, 10 min' })
    ).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Move Clean kitchen 1 down' })).toBeDisabled();

    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select Clean kitchen 1' }).click();
    await expect(page.getByRole('button', { name: 'Delete selected steps' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Copy', exact: true })).toBeEnabled();
    await page.getByRole('button', { name: 'Done', exact: true }).click();

    await chooseStatus(page, 'Ready', 'Done');
    await question.getByRole('button', { name: 'Cancel' }).click();
    await expect(question).toBeHidden();
    await chooseStatus(page, 'Ready', 'Done');
    await question.getByRole('button', { name: 'Close' }).click();
    await expect(question).toBeHidden();
    await chooseStatus(page, 'Ready', 'Done');
    await page.mouse.click(5, 5);
    await expect(question).toBeHidden();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(markSecond).not.toBeChecked();

    await chooseStatus(page, 'Ready', 'Done');
    await question.getByRole('button', { name: 'Complete all steps' }).click();
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect(page.getByText('All changes saved')).toBeVisible();
    expect((await readTaskThroughApi(page, id)).steps[0]?.timeSpentSeconds).toBe(720);

    await undo.click();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
    await expect(firstDone).toBeChecked();
    await expect(markSecond).not.toBeChecked();
    await expect(markThird).not.toBeChecked();
  });

  test('fits the Status menu, the completion question, and the time spent question with a long step title at 393 by 659', async ({
    page,
  }) => {
    const longTitle = 'Call the insurance company about the cracked windshield claim';
    await page.setViewportSize({ width: 393, height: 659 });
    await createAccount(page, 'statuses-fit@example.com');
    await addAndOpenTask(page, longTitle);

    await page.getByRole('button', { name: 'Status, Ready' }).click();
    await expect
      .poll(() => readPopupLayout(page, page.getByRole('menu', { name: 'Status' })))
      .toEqual(laidOut);
    const hint = page.getByText('A task becomes Done when each of its steps is done or skipped', {
      exact: false,
    });
    expect(await isInsideScreen(page, hint)).toBe(true);
    expect(await isAbove(hint, page.getByText('Select', { exact: true }))).toBe(true);
    await page.getByRole('menuitem', { name: 'Done' }).click();
    const question = page.getByRole('dialog', { name: 'Complete all steps of this task?' });
    await expect.poll(() => readPopupLayout(page, question)).toEqual(laidOut);
    await question.getByRole('button', { name: 'Cancel' }).click();

    await page.getByRole('checkbox', { name: `Mark ${longTitle} done` }).click();
    const timeSpent = page.getByRole('dialog', { name: 'How long did it take?' });
    await expect(timeSpent.getByText(`Suggested answer for ${longTitle}`)).toBeVisible();
    await expect.poll(() => readPopupLayout(page, timeSpent)).toEqual(laidOut);
  });
});

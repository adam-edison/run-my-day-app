import { fillSignIn } from './_fixtures/account';
import { createAccountWithTask, openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';
import { readTimeSpentDialogLayout, timeSpentDialog } from './_fixtures/time-spent';

test.use({ viewport: { width: 1280, height: 800 } });

test.describe('time spent for a long estimate', () => {
  test('suggests 120h 00m 00s for a 120-hour step, marks it done, undoes, and records it in History, and fits at desktop and phone width', async ({
    page,
    baseURL,
  }) => {
    const account = {
      name: 'Ada',
      email: 'long-estimate@example.com',
      password: 'a-long-test-password',
    };
    const dialog = timeSpentDialog(page);
    const task = page.getByRole('link', { name: 'Write the thesis', exact: true });
    const stepTitle = page.getByRole('textbox', { name: 'Step 1', exact: true });
    const estimate = page.getByRole('button', {
      name: 'Change the length of Write the thesis, 120 h',
    });
    const markDoneBox = page.getByRole('checkbox', { name: 'Mark Write the thesis done' });
    const doneBox = page.getByRole('checkbox', { name: 'Write the thesis done' });
    const suggestion = dialog.getByText('Suggested answer for Write the thesis: 120 h.', {
      exact: true,
    });
    const timeSpent = dialog.getByLabel('Time spent', { exact: true });
    const markDone = dialog.getByRole('button', { name: 'Mark done' });
    const allLaidOut = { isDialogOnScreen: true, arePartsOnScreen: true, arePartsUncut: true };

    await createAccountWithTask(baseURL ?? '', account, {
      title: 'Write the thesis',
      estimateSeconds: 120 * 60 * 60,
    });

    await page.goto('/sign-in');
    await fillSignIn(page, account);
    await page.getByLabel('Password', { exact: true }).press('Enter');
    await expect(task).toBeVisible();

    await task.click();
    await expect(page.getByRole('textbox', { name: 'Step 2', exact: true })).toHaveCount(0);
    await expect(stepTitle).toHaveValue('Write the thesis');
    await expect(estimate).toBeVisible();
    await expect(estimate).toHaveText('120 h');

    await markDoneBox.click();
    await expect(dialog).toBeVisible();
    await expect(suggestion).toBeVisible();
    await expect(timeSpent).toHaveValue('120h 00m 00s');
    expect(await readTimeSpentDialogLayout(page)).toEqual(allLaidOut);

    await markDone.click();
    await expect(dialog).toBeHidden();
    await expect(doneBox).toBeChecked();
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();

    await page.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(markDoneBox).not.toBeChecked();
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await markDoneBox.click();
    await expect(dialog).toBeVisible();
    await expect(suggestion).toBeVisible();
    await expect(timeSpent).toHaveValue('120h 00m 00s');
    expect(await readTimeSpentDialogLayout(page)).toEqual(allLaidOut);

    await markDone.click();
    await expect(dialog).toBeHidden();
    await expect(doneBox).toBeChecked();
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();

    await openHistory(page);
    const entry = page.getByRole('listitem').filter({ hasText: 'Done · 120 h' });
    await expect(entry.first()).toContainText('Write the thesis');
  });
});

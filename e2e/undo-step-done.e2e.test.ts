import { isAbove, isInsideScreen } from './_fixtures/boxes';
import { historyField, historyRow, openHistoryEntry } from './_fixtures/history';
import { addTaskWithStepsThroughApi } from './_fixtures/routines';
import { createAccount } from './_fixtures/account';
import { markStepDoneThroughApi, openHistory, readTaskThroughApi } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('undoing a step marked done by hand', () => {
  test('undoes a step marked done, keeps it Ready after a reload with no History event, and shows a message for a step already done elsewhere', async ({
    page,
  }) => {
    const alert = page.getByRole('alert');
    const undo = page.getByRole('button', { name: 'Undo', exact: true });
    const markFirst = page.getByRole('checkbox', { name: 'Mark Clean kitchen 1 done' });
    const firstDone = page.getByRole('checkbox', { name: 'Clean kitchen 1 done' });
    const bar = page.getByRole('toolbar', { name: 'Task actions' });
    await createAccount(page, 'undo-step-done@example.com');
    const id = await addTaskWithStepsThroughApi(page, 'Clean kitchen', [600, 300]);
    const stepId = (await readTaskThroughApi(page, id)).steps[0]?.id ?? '';
    await page.goto(`/tasks/${id}`);

    await markFirst.click();
    await page.keyboard.type('1200');
    await page.getByRole('button', { name: 'Mark done' }).click();

    await expect(firstDone).toBeChecked();

    await undo.click();

    await expect(markFirst).not.toBeChecked();
    await expect(page.getByRole('textbox', { name: 'Step 1', exact: true })).toHaveValue(
      'Clean kitchen 1'
    );
    await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();

    await page.reload();

    await expect(markFirst).not.toBeChecked();
    expect((await readTaskThroughApi(page, id)).steps[0]).toMatchObject({
      status: 'ready',
      timeSpentSeconds: null,
    });

    await openHistory(page);

    await expect(page.getByRole('listitem').filter({ hasText: 'Added' }).first()).toBeVisible();
    await expect(
      historyRow(page, { title: 'Clean kitchen 1', change: 'Status changed' })
    ).toHaveCount(0);

    await page.goto(`/tasks/${id}`);
    await expect(markFirst).toBeEnabled();
    await markStepDoneThroughApi(page, { id, stepId, timeSpentSeconds: 1200 });
    await markFirst.click();
    await page.getByRole('button', { name: 'Mark done' }).click();

    await expect(alert).toHaveText('This step is already done, so it was not marked done again.');
    await expect(firstDone).toBeChecked();
    await expect(undo).toBeDisabled();
    expect((await readTaskThroughApi(page, id)).steps[0]).toMatchObject({
      status: 'done',
      timeSpentSeconds: 1200,
    });

    for (const viewport of [
      { width: 393, height: 659 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);
      await alert.scrollIntoViewIfNeeded();

      await expect.poll(() => isInsideScreen(page, alert)).toBe(true);
      await expect.poll(() => isAbove(alert, bar)).toBe(true);
    }

    await page.reload();

    await expect(firstDone).toBeChecked();
    await expect(alert).toBeHidden();

    for (const viewport of [
      { width: 393, height: 659 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(viewport);

      await firstDone.scrollIntoViewIfNeeded();

      await expect.poll(() => isInsideScreen(page, firstDone)).toBe(true);
      await expect.poll(() => isInsideScreen(page, bar)).toBe(true);
    }

    await openHistory(page);

    const doneRow = { title: 'Clean kitchen 1', change: 'Status changed' };
    await expect(historyRow(page, doneRow)).toHaveCount(1);
    const done = await openHistoryEntry(page, doneRow);
    await expect(historyField(done, 'Time spent')).toHaveText('Time spentBeforeNoneAfter20 min');
  });
});

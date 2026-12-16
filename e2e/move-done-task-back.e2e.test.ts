import { addTaskWithStepsThroughApi } from './_fixtures/routines';
import { createAccount } from './_fixtures/service-worker';
import { completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('a Done task moves back to another status', () => {
  for (const viewport of [
    { width: 393, height: 659 },
    { width: 1280, height: 800 },
  ]) {
    test(`moves a Done task back to Ready after a reload at ${viewport.width}x${viewport.height}, resets its steps with no Undo left, and completes it again`, async ({
      page,
    }) => {
      const title = page.getByRole('textbox', { name: 'Title', exact: true });
      const saved = page.getByText('All changes saved');
      const undo = page.getByRole('button', { name: 'Undo', exact: true });
      await page.setViewportSize(viewport);
      await createAccount(page, `move-back-${viewport.width}@example.com`);
      const id = await addTaskWithStepsThroughApi(page, 'Clean kitchen', [600, 300]);
      await page.goto(`/tasks/${id}`);
      await completeAllSteps(page, 'Ready');
      await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
      await expect(saved).toBeVisible();
      await page.reload();

      await expect(page.getByRole('checkbox', { name: 'Clean kitchen 1 done' })).toBeDisabled();
      await expect(title).not.toBeEditable();

      await page.getByRole('button', { name: 'Status, Done' }).click();
      await page.getByRole('menuitem', { name: 'Ready' }).click();

      await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
      await expect(saved).toBeVisible();
      await expect(page.getByRole('checkbox', { name: 'Mark Clean kitchen 1 done' })).toBeEnabled();
      await expect(page.getByRole('checkbox', { name: 'Mark Clean kitchen 2 done' })).toBeEnabled();
      await expect(title).toBeEditable();
      await expect(undo).toBeDisabled();

      await page.reload();

      await expect(page.getByRole('button', { name: 'Status, Ready' })).toBeVisible();
      await expect(page.getByRole('checkbox', { name: 'Mark Clean kitchen 1 done' })).toBeEnabled();

      await completeAllSteps(page, 'Ready');

      await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
      await expect(page.getByRole('checkbox', { name: 'Clean kitchen 2 done' })).toBeVisible();
    });
  }
});

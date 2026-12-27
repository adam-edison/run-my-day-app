import { expect, type Page } from '@playwright/test';

import { addPlainTask } from './full-task';
import { expectTallRows } from './parts-fit';
import type { CreatedTask } from './routine-run.domain';
import { checkScreen } from './screen-fit';
import { openTask } from './step-groups';
import { closeStep } from './step-list';
import { changeTaskThroughApi } from './tasks';

export async function checkPlainTask(page: Page): Promise<void> {
  const title = page.getByRole('form', { name: 'Edit task' }).getByLabel('Title');
  const longTitle = `Tidy ${'every corner of the whole house '.repeat(8)}`.slice(0, 199).trim();
  const task = await addPlainTask(page);

  await checkScreen(page, 'a task with one step and nothing else set', async () => {
    await openTask(page, task);
    await expect(title).toHaveValue('Pay rent');
    await expectTallRows(page);
  });

  await checkScreen(page, 'the page of its only step', async () => {
    await page.getByRole('button', { name: 'Settings of Pay rent' }).click();
    await expect(page.getByRole('form', { name: 'Edit step' })).toBeVisible();
    await expectTallRows(page);
  });
  await closeStep(page);

  await checkScreen(page, 'its long title from another device', async () => {
    await changeTaskThroughApi(page, task.id, { title: longTitle });
    await expect(title).toHaveValue(longTitle);
  });
}

export async function checkStepsFromOtherDevice(page: Page, task: CreatedTask): Promise<void> {
  const steps = Array.from({ length: 30 }, (_, index) => ({
    title: `${index + 1} ${'x'.repeat(190)}`,
    estimateSeconds: 60,
  }));

  await checkScreen(page, 'the error while 30 steps arrive from another device', async () => {
    await changeTaskThroughApi(page, task.id, { steps, groups: [] });
    await expect(page.getByText(/^30 steps/)).toBeVisible();
    await expect(page.getByText('Enter a title.', { exact: true })).toBeVisible();
  });
}

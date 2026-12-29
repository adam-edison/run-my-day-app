import { expect, type Page } from '@playwright/test';

import { keptRunControls } from './kept-run';
import { archiveTask } from './routine-run';
import type { CreatedTask } from './routine-run.domain';
import { checkScreen } from './screen-fit';

export async function checkRunsByHand(
  page: Page,
  { shortTask, longTask }: { shortTask: CreatedTask; longTask: CreatedTask }
): Promise<void> {
  const { current, done, pause, resume } = keptRunControls(page);

  await checkScreen(page, 'the run of a step with a short name', async () => {
    await page.goto(`/tasks/${shortTask.id}/steps/${shortTask.steps[0]?.id}`);
    await page.getByRole('button', { name: 'Start this step now' }).click();
    await expect(current).toBeVisible();
    for (const button of [done, pause]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  });

  await checkScreen(page, 'the run of the longest task, with a paused step', async () => {
    await page.goto(`/tasks/${longTask.id}`);
    await page.getByRole('button', { name: 'Start', exact: true }).click();
    await expect(current).toBeVisible();
    await expect(page.getByRole('button', { name: 'Resume Buy stamps' })).toBeVisible();
  });

  await checkScreen(page, 'the longest task with a note about a refused save', async () => {
    await archiveTask(page, longTask);
    await done.click();
    await expect(page.getByRole('alert')).toContainText('was not saved');
  });

  await checkScreen(page, 'the last page of the run of the longest task', async () => {
    await page.getByRole('button', { name: 'Resume Buy stamps' }).click();
    await pause.click();
    await stopPausedRun(page);
    await expect(current.getByRole('heading', { name: 'Buy stamps' })).toBeHidden();
    await expect(resume).toBeVisible();
    await stopPausedRun(page);
    await expect(page.getByRole('heading', { name: /^Squats .+ stopped$/ })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Back to the task' }).last()).toBeInViewport({
      ratio: 1,
    });
  });
}

async function stopPausedRun(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Stop' }).click();
}

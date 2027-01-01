import { randomUUID } from 'node:crypto';

import { expect, type Page } from '@playwright/test';

import { logRun } from './history-runs';
import type { CreatedTask } from './routine-run.domain';
import { checkScreen } from './screen-fit';
import { chooseView } from './task-view-tools';

export async function checkSkippedView(
  page: Page,
  { shortTask, longTask }: { shortTask: CreatedTask; longTask: CreatedTask }
): Promise<void> {
  const reasons = page.getByText("The view's time was up", { exact: true });

  await checkScreen(page, 'Skipped without tasks', async () => {
    await chooseView(page, 'Skipped');
    await expect(page.getByText('Nothing was skipped.')).toBeVisible();
  });

  await checkScreen(page, 'Skipped, with a short title and a title of two lines', async () => {
    const place = { entryKey: 'skipped' };
    await logRun(page, {
      runId: randomUUID(),
      source: { routineId: randomUUID(), routineName: 'Morning routine' },
      outcome: 'incomplete',
      steps: [
        { task: shortTask, place, realSeconds: 0, outcome: 'skipped' },
        {
          task: longTask,
          place,
          realSeconds: 60,
          outcome: 'interrupted',
          stopReason: 'viewTimeUp',
        },
      ],
    });
    await page.goto('/tasks');
    await chooseView(page, 'Skipped');
    const rows = page.getByRole('list', { name: 'Tasks', exact: true }).getByRole('link');
    await expect(rows).toHaveCount(2);
    await expect(rows.first()).toHaveAccessibleName(/, The view's time was up$/);
    await expect(rows.last()).toHaveAccessibleName(/, Skipped by you$/);
    await expect(reasons).toBeInViewport({ ratio: 1 });
  });
}

import { expect, type Page } from '@playwright/test';

import { changeNextRequest, withRepeatedStep } from './changed-request';
import { dayFromToday, toIsoDate } from './dates';
import { chooseInEditorMenu } from './editor-menu';
import { addTask } from './routine-run';
import { checkScreen } from './screen-fit';
import { openTask } from './step-groups';
import { changeTaskThroughApi, completeAllSteps } from './tasks';

export async function checkExtraCompletions(page: Page): Promise<void> {
  const longTitle = `Sit ${'in the quietest corner of the house '.repeat(8)}`.slice(0, 200).trim();
  const setting = page.getByRole('switch', { name: 'Extra completions' });
  const row = page.getByRole('button', { name: 'Extra completions, On' });
  const refusal = page.getByText(/one appears twice/);
  const due = { date: toIsoDate(dayFromToday(700)), time: '23:45', isOptional: false };
  const task = await addTask(page, { title: 'Meditate', status: 'ready', due });

  await checkScreen(page, 'the settings of a task with a short title', async () => {
    await openTask(page, task);
    await chooseInEditorMenu(page, 'Task settings');
    await expect(setting).not.toBeChecked();
  });

  await checkScreen(page, 'the task while its extra completions are on', async () => {
    await setting.press('Enter');
    await expect(setting).toBeChecked();
    await page.getByRole('button', { name: 'Back to the task' }).click();
    await expect(row).toBeVisible();
  });

  await checkScreen(page, 'the message that the task is still due', async () => {
    await completeAllSteps(page, 'Ready');
    await expect(page.getByText(/^Completed\. Still due .+\.$/)).toBeInViewport({ ratio: 1 });
  });

  await checkScreen(page, 'its settings with a long title and a refused save', async () => {
    await changeTaskThroughApi(page, task.id, { title: longTitle });
    await openTask(page, task);
    await row.click();
    await expect(setting).toBeChecked();
    await changeNextRequest(page, '**/rpc/tasks/update', withRepeatedStep);
    await setting.click();
    await expect(refusal.last()).toBeInViewport({ ratio: 1 });
  });
  await setting.click();
  await expect(refusal).toHaveCount(0);
}

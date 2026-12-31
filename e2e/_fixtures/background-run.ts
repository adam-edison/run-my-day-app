import { expect, type Locator, type Page } from '@playwright/test';

import { addRoutine, addTask, openRunSteps, startRoutine } from './routine-run';
import { keptRunControls } from './kept-run';
import { checkScreen } from './screen-fit';
import { openTask } from './step-groups';
import { checkMessageBelowStepName } from './step-message';

const LONG_WAIT_SECONDS = 9_000;

export async function checkBackgroundStep(page: Page): Promise<void> {
  const { current, done, runBar } = keptRunControls(page);
  const { line, sheet, waiting } = backgroundControls(page);
  const laundry = await addTask(page, {
    title: 'Laundry',
    steps: [
      { title: 'Wash', estimateSeconds: 120, runsInBackground: true },
      { title: 'Load dryer', estimateSeconds: 60 },
    ],
  });
  const vacuum = await addTask(page, {
    title: 'Vacuum',
    steps: [{ title: 'Vacuum', estimateSeconds: 30, waitForDone: true }],
  });
  await addRoutine(page, 'Housework', [laundry, vacuum]);

  await checkScreen(page, 'a short step with one step in the background', async () => {
    await startRoutine(page, 'Housework');
    await expect(current.getByRole('heading', { name: 'Vacuum' })).toBeVisible();
    await expect(line).toBeInViewport({ ratio: 1 });
  });

  await checkScreen(page, 'the Waiting sheet with one step', async () => {
    await line.click();
    await expect(sheet.getByRole('listitem')).toHaveCount(1);
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the whole day with one step in the background', () =>
    openAlsoToday(page, 1)
  );

  await openTask(page, vacuum);
  await page.getByRole('button', { name: /^Settings of / }).click();
  await checkMessageBelowStepName(page, runBar);
  await page.goto('/day');

  await checkScreen(page, 'the wait for a step with a short name', async () => {
    await openRunAgain(page);
    await done.click();
    await expect(waiting.getByRole('heading', { name: 'Wash' })).toBeVisible();
    await expectInView(waiting, ['Done', 'Skip', 'Add 1 min', 'Open the step']);
  });

  await checkScreen(page, 'a short step of a task that came back', async () => {
    await page.clock.fastForward('02:01');
    await expect(current.getByText('Resuming Laundry')).toBeVisible();
  });
  await done.click();
  await expect(page.getByRole('heading', { name: 'Housework complete' })).toBeVisible();
}

export async function checkLongestBackgroundSteps(page: Page, longText: string): Promise<void> {
  const { current, done, pause } = keptRunControls(page);
  const { line, sheet, waiting } = backgroundControls(page);
  const name = `Chores ${longText}`.slice(0, 200).trim();
  const tasks = [];
  for (let number = 1; number <= 10; number += 1) {
    const title = `${number} ${longText}`.slice(0, 200).trim();
    const estimateSeconds = number === 1 ? 600 : LONG_WAIT_SECONDS;
    const task = await addTask(page, {
      title,
      steps: [
        { title, estimateSeconds, runsInBackground: true },
        { title: longText, estimateSeconds: 60, waitForDone: true },
      ],
    });
    tasks.push(task);
  }
  const last = await addTask(page, {
    title: longText,
    steps: [{ title: longText, estimateSeconds: 60, waitForDone: true }],
  });
  const errands = await addTask(page, { title: 'Call the bank' });
  await addRoutine(page, 'Errands', [errands]);
  await addRoutine(page, name, [...tasks, last]);

  await checkScreen(page, 'the longest step with ten steps in the background', async () => {
    await startRoutine(page, 'Errands');
    await expect(current).toBeVisible();
    await startRoutine(page, name);
    await expect(current.getByRole('heading', { name: longText })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Resume Errands' })).toBeVisible();
    for (const button of [done, pause, line]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  });

  await checkScreen(page, 'the Waiting sheet with ten steps', async () => {
    await line.click();
    await expect(sheet.getByRole('listitem')).toHaveCount(10);
  });

  await checkScreen(page, 'the end of the Waiting sheet with ten steps', async () => {
    const lastRow = sheet.getByRole('listitem').last();
    await lastRow.scrollIntoViewIfNeeded();
    for (const name of [/^Mark .+ done$/, /^Skip /, /^Add 1 min to /, /^Add more time to /]) {
      await expect(lastRow.getByRole('button', { name })).toBeInViewport({ ratio: 1 });
    }
  });

  await checkScreen(page, 'the menu to add time in the Waiting sheet', async () => {
    await sheet.getByRole('button', { name: /^Add more time to 1 / }).click();
    await expect(page.getByRole('menu', { name: 'Add more time' })).toBeVisible();
  });
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();

  await checkScreen(page, 'the page of steps with ten steps in the background', async () => {
    const steps = await openRunSteps(page);
    await expect(steps.getByText(/ left$/)).toHaveCount(11);
  });

  await checkScreen(page, 'the whole day with ten steps in the background', () =>
    openAlsoToday(page, 10)
  );

  await checkScreen(page, 'the wait for a step with the longest name', async () => {
    await openRunAgain(page);
    await done.click();
    await expect(waiting.getByRole('heading', { name: /^1 / })).toBeVisible();
    await expect(line).toHaveAccessibleName(/^Background, 2 /);
    await expectInView(waiting, ['Done', 'Skip', 'Add 1 min']);
  });

  await checkScreen(page, 'the longest step of a task that came back', async () => {
    await page.clock.fastForward('10:01');
    await expect(current.getByText(/^Resuming 1 /)).toBeVisible();
    for (const button of [done, pause]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  });
}

function backgroundControls(page: Page): Record<'line' | 'sheet' | 'waiting', Locator> {
  return {
    line: page.getByRole('button', { name: /^Background, / }),
    sheet: page.getByRole('dialog', { name: 'Waiting' }),
    waiting: page.getByRole('region', { name: 'Waiting' }),
  };
}

async function expectInView(waiting: Locator, names: string[]): Promise<void> {
  for (const name of names) {
    const button = waiting.getByRole('button', { name, exact: true });
    await expect(button).toBeInViewport({ ratio: 1 });
  }
}

async function openAlsoToday(page: Page, count: number): Promise<void> {
  await page.goto('/day');
  const rows = page.getByRole('list', { name: 'Also today' }).getByRole('listitem');
  await expect(rows).toHaveCount(count);
}

async function openRunAgain(page: Page): Promise<void> {
  const { runBar } = keptRunControls(page);
  await runBar.click();
}

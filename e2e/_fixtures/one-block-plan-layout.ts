import { expect, type Page } from '@playwright/test';

import { addBlock } from './blocks';
import type { CalendarBlockSetup } from './blocks.domain';
import { toGoogleEvent } from './google-events';
import { addRoutine, addTask } from './routine-run';
import { checkScreen } from './screen-fit';

const minutesPerDay = 1440;

export async function checkOneBlockPlan(
  page: Page,
  { google, longName }: CalendarBlockSetup
): Promise<void> {
  const name = `Plan of ${longName}`;
  const longTitle = `Paint ${'all the walls of the garden house '.repeat(8)}`.slice(0, 100).trim();
  const shortBlock = page.getByRole('link', { name: /^Evening/ });
  const overBadge = page.getByText(/^over by/).first();
  const readUntil = page.getByText(/^Your calendar has been read until/);
  const paint = await addTask(page, {
    title: 'Paint',
    steps: [{ title: 'Paint', estimateSeconds: 86_340 }],
  });
  const paintAgain = await addTask(page, {
    title: 'Paint again',
    steps: [{ title: 'Paint again', estimateSeconds: 3600 }],
  });
  const routineId = await addRoutine(page, longTitle, [paint]);
  const lateRoutineId = await addRoutine(page, `Then ${longTitle}`.slice(0, 100).trim(), [
    paintAgain,
  ]);
  const contents = [{ routineId }, { routineId: lateRoutineId }];
  const blockId = await addBlock(page, { name, contents });
  const [calendar] = google.calendarEvents.calendars;
  const starts = [0, 60].map(minutes =>
    toGoogleEvent(name, {
      fromMinutes: minutesPerDay + minutes,
      toMinutes: minutesPerDay + minutes + 30,
    })
  );
  calendar?.events.push(...starts);

  await checkScreen(page, 'the plan of a block with a short name as a week', async () => {
    await page.goto('/blocks');
    await shortBlock.click();
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await page.getByRole('menuitem', { name: 'Plan' }).click();
    await expect(page.getByRole('radio', { name: 'Week' })).toBeChecked();
    await expect(page.getByRole('link', { name: 'Calls, 5 min' }).first()).toBeVisible();
    await expect(readUntil).toBeVisible();
  });

  await checkScreen(page, 'the plan of a block with a short name as a month', async () => {
    await page.getByRole('radio', { name: 'Month' }).click();
    await page
      .getByRole('button', { name: /, 5 min$/ })
      .first()
      .click();
    await expect(page.getByRole('link', { name: 'Calls, 5 min' })).toBeVisible();
  });

  await checkScreen(page, 'the plan of a block with long names as a week', async () => {
    await page.goto(`/blocks/${blockId}/plan`);
    await expect(overBadge).toBeVisible();
    await expect(page.getByRole('link', { name: longTitle }).first()).toBeVisible();
    await expect(page.getByText('does not fit').first()).toBeVisible();
  });

  await checkScreen(page, 'the plan of a block with long names as a month', async () => {
    await page.getByRole('radio', { name: 'Month' }).click();
    await page
      .getByRole('button', { name: /, overbooked$/ })
      .first()
      .click();
    await expect(overBadge).toBeVisible();
    await expect(readUntil).toBeAttached();
  });
}

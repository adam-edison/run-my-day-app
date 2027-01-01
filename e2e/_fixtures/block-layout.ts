import { expect, type Page } from '@playwright/test';

import { checkAddedItems, expectHighlight } from './added-item-layout';
import { addBlock, addEmptyBlock } from './blocks';
import type { BlockPagesSetup, CalendarBlockSetup } from './blocks.domain';
import { keptRunControls } from './kept-run';
import { createManualView } from './manual-views';
import { addRoutine, addTask } from './routine-run';
import { toGoogleEvent } from './google-events';
import { checkScreen } from './screen-fit';

export async function checkBlockPages(
  page: Page,
  { longName, routineId }: BlockPagesSetup
): Promise<void> {
  const list = page.getByRole('list', { name: 'In this block' });
  const sheet = page.getByRole('dialog', { name: 'Add to the block' });
  const taskViewId = await createManualView(page, 'Errands', []);
  const contents = Array.from({ length: 10 }, () => [{ routineId }, { taskViewId }]).flat();

  await checkScreen(page, 'the Blocks page without blocks', async () => {
    await page.goto('/blocks');
    await expect(page.getByText('No blocks yet.')).toBeVisible();
  });

  const shortId = await addBlock(page, { name: 'Evening', contents: [{ taskViewId }] });
  const longId = await addBlock(page, { name: longName, contents });

  await checkScreen(page, 'the Blocks page with a short and a long name', async () => {
    await page.reload();
    await expect(page.getByRole('link', { name: /^Evening/ })).toBeVisible();
  });

  await checkAddedItems(page, { field: 'Block name', shortName: 'Lunch' });

  await checkScreen(page, 'a new block in the middle of a long list, added from Home', async () => {
    for (let number = 1; number <= 30; number += 1) {
      await addEmptyBlock(page, number <= 15 ? `Early ${number}` : `Late ${number}`);
    }
    await page.goto('/');
    await page.getByRole('button', { name: 'Add a block' }).click();
    await page.getByLabel('Block name', { exact: true }).fill('Garden');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Added "Garden".')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
    await expectHighlight(page.getByRole('link', { name: 'Garden' }));
  });

  await checkScreen(page, 'a block with a short name and one item', async () => {
    await page.goto(`/blocks/${shortId}`);
    await expect(list.getByRole('listitem')).toHaveCount(1);
  });

  await checkScreen(page, 'a block with a long name and 20 items', async () => {
    await page.goto(`/blocks/${longId}`);
    await expect(list.getByRole('listitem')).toHaveCount(20);
  });

  await checkScreen(page, 'the announcements of a block with a long name', async () => {
    await page.getByRole('button', { name: 'Announces, 4 of 4 announcements' }).click();
    await expect(page.getByRole('switch', { name: 'When it ends' })).toBeChecked();
  });

  await checkScreen(page, 'the window for the warning with a refused length', async () => {
    await page.getByRole('button', { name: 'How long before, 5 min' }).click();
    await page.keyboard.press('0');
    await page.keyboard.press('Enter');
    await expect(page.getByText('Enter at least 1 second.')).toBeVisible();
  });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Back to the block' }).click();

  await checkScreen(page, 'the sheet of a long routine in a block', async () => {
    await list
      .getByRole('button', { name: /^Morning routine/ })
      .first()
      .click();
    await expect(page.getByRole('button', { name: 'Remove from the block' })).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the sheet to add to a block', async () => {
    await page.getByRole('button', { name: 'Add a routine or a view' }).click();
    await expect(sheet.getByRole('listitem').last()).toBeAttached();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'a block with the refusal of a name that is taken', async () => {
    await page.goto(`/blocks/${shortId}`);
    await page.getByRole('textbox', { name: 'Name' }).fill(longName);
    await page.keyboard.press('Tab');
    await expect(page.getByText(/^You already have a block/).first()).toBeVisible();
  });
}

export async function checkEmptyOverbooked(page: Page): Promise<void> {
  await page.request.put('/api/settings/calendar/read-ahead', {
    data: { daysAhead: 2 },
    headers: { 'x-csrf-token': 'orpc' },
    failOnStatusCode: true,
  });

  await checkScreen(page, 'Overbooked in Schedule without blocks', async () => {
    await page.goto('/schedule');
    await page.getByRole('radio', { name: 'Overbooked' }).click();
    await expect(page.getByText('No block has too much work.')).toBeVisible();
    await expect(page.getByText(/^Your calendar has been read until/)).toBeVisible();
  });
}

export async function checkSchedulePage(
  page: Page,
  { google, longName }: CalendarBlockSetup
): Promise<void> {
  const list = page.getByRole('list', { name: /^(?:Week of|\w+day,)/ });
  const nextDay = page.getByRole('button', { name: 'Next day' });
  const callId = await addTask(page, { title: 'Call' });
  const routineId = await addRoutine(page, 'Calls', [callId]);
  await addBlock(page, { name: 'Evening', contents: [{ routineId }] });
  const [calendar] = google.calendarEvents.calendars;
  const eveningEvent = toGoogleEvent('Evening', { fromMinutes: 60, toMinutes: 90 });
  calendar?.events.push(eveningEvent);

  await checkScreen(page, 'Schedule with the running block with a long name', async () => {
    await page.goto('/schedule');
    await expect(list.getByRole('link', { name: longName })).toBeVisible();
    await expect(list.getByRole('listitem').nth(1)).toBeVisible();
  });

  await checkScreen(page, 'the week in Schedule', async () => {
    await page.getByRole('radio', { name: 'Week' }).click();
    const evening = list.getByRole('link', { name: /Evening, 5 min of 30 min$/ });
    await expect(evening.first()).toBeVisible();
  });

  await checkScreen(page, 'Overbooked in Schedule with a long name', async () => {
    await page.getByRole('radio', { name: 'Overbooked' }).click();
    const overbooked = page.getByRole('list', { name: 'Blocks with too much work' });
    await expect(overbooked.getByRole('link', { name: longName }).first()).toBeVisible();
    await expect(overbooked.getByRole('link', { name: /Evening/ })).toBeHidden();
  });

  await checkScreen(page, 'the last day that was read in Schedule', async () => {
    await page.getByRole('radio', { name: 'Day' }).click();
    await nextDay.click();
    await nextDay.click();
    await expect(page.getByText(/^Your calendar has been read until/)).toBeVisible();
    await expect(page.getByText('No blocks on this day.')).toBeVisible();
  });
}

export async function checkBlockRun(
  page: Page,
  { google, longName }: CalendarBlockSetup
): Promise<void> {
  const { current, done, pause, resume, runBar } = keptRunControls(page);
  const stretch = await addTask(page, { title: `Stretch before ${longName}` });
  const deepWork = await addTask(page, {
    title: 'Deep work',
    steps: [{ title: 'Deep work', estimateSeconds: 7200 }],
  });
  const routineId = await addRoutine(page, longName, [stretch, deepWork]);
  const blockId = await addBlock(page, { name: longName, contents: [{ routineId }] });
  await page.request.patch(`/api/blocks/${blockId}`, {
    data: { bufferMinutes: 5 },
    headers: { 'x-csrf-token': 'orpc' },
    failOnStatusCode: true,
  });
  const longEvent = toGoogleEvent(longName, { fromMinutes: -1, toMinutes: 30 });
  google.calendarEvents.calendars = [{ calendarId: 'calendar-29', events: [longEvent] }];

  await checkScreen(page, 'the message that a block has too much work', async () => {
    await page.goto('/tasks');
    await expect(page.getByRole('status').filter({ hasText: 'is overbooked by' })).toBeVisible();
    await expect(runBar).toBeVisible();
  });

  await checkScreen(page, 'the run of a block with a long name', async () => {
    await runBar.click();
    await expect(current.getByRole('heading', { name: /^Stretch before/ })).toBeVisible();
    for (const button of [done, pause]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  });

  await checkScreen(page, 'the paused run of a block', async () => {
    await pause.click();
    await expect(resume).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole('button', { name: 'Stop', exact: true })).toBeHidden();
  });

  await checkScreen(page, 'the run of a block with a step that needs too much time', async () => {
    await resume.click();
    await done.click();
    await expect(page.getByRole('heading', { name: 'Deep work', exact: true })).toBeVisible();
    await expect(
      page.getByRole('group', { name: /a buffer of 5 min, this needs 2 h$/ })
    ).toBeVisible();
    for (const button of [done, pause, page.getByRole('button', { name: 'Open the step' })]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  });
}

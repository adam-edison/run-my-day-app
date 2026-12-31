import { expect, type Page } from '@playwright/test';

import type { GoogleServiceFake } from '../../apps/server/tests/_fakes/google/google-service.fake';
import { addBlock } from './blocks';
import type { BlockPagesSetup } from './blocks.domain';
import { keptRunControls } from './kept-run';
import { createManualView } from './manual-views';
import { addRoutine, addTask } from './routine-run';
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

  await checkScreen(page, 'a block with a short name and one item', async () => {
    await page.goto(`/blocks/${shortId}`);
    await expect(list.getByRole('listitem')).toHaveCount(1);
  });

  await checkScreen(page, 'a block with a long name and 20 items', async () => {
    await page.goto(`/blocks/${longId}`);
    await expect(list.getByRole('listitem')).toHaveCount(20);
  });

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

export async function checkBlockRun(
  page: Page,
  { google, longName }: { google: GoogleServiceFake; longName: string }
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
  const start = page.getByRole('button', { name: 'Start', exact: true });
  const openStep = page.getByRole('button', { name: 'Open the step' });
  const now = Date.now();
  google.calendarEvents.calendars = [
    {
      calendarId: 'calendar-29',
      events: [
        {
          id: 'long-block',
          status: 'confirmed',
          summary: longName,
          start: { dateTime: new Date(now - 60_000).toISOString() },
          end: { dateTime: new Date(now + 1_800_000).toISOString() },
        },
      ],
    },
  ];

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

  await checkScreen(page, 'the run of a block with a step that waits', async () => {
    await resume.click();
    await done.click();
    await expect(current.getByText('Not started')).toBeVisible();
    for (const button of [start, done, openStep]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  });

  await checkScreen(page, 'the run of a block with a step that needs too much time', async () => {
    await start.click();
    await expect(page.getByRole('heading', { name: 'Deep work', exact: true })).toBeVisible();
    await expect(page.getByRole('group', { name: /this needs 2 h$/ })).toBeVisible();
    for (const button of [done, pause, openStep]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  });
}

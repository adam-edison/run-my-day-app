import { expect, type Page } from '@playwright/test';

import { isAbove } from './boxes';
import { keptRunControls } from './kept-run';
import { addRoutine, addTask, pauseMoreRuns, startRoutine } from './routine-run';
import { checkScreen } from './screen-fit';

export async function checkRunElsewhere(phone: Page, laptop: Page): Promise<void> {
  const longName = `Morning ${'before the early train on weekdays '.repeat(8)}`
    .slice(0, 200)
    .trim();
  await addRoutine(phone, 'Weekend', []);
  const hamstrings = await addTask(phone, { title: 'Hamstrings' });
  await addRoutine(phone, 'Stretch', [hamstrings]);
  await addRoutine(phone, longName, [hamstrings]);
  const longBar = laptop.getByRole('group', { name: `${longName} on another device` });
  const longPausedBar = laptop.getByRole('group', {
    name: `${longName} paused on another device`,
  });
  const shortBar = laptop.getByRole('group', { name: 'Stretch on another device' });
  const runHere = laptop.getByRole('button', { name: 'Run here' }).filter({ visible: true });
  const { current, bottomBar } = keptRunControls(laptop);

  await checkScreen(laptop, 'the bar of the longest routine on another device', async () => {
    await startRoutine(phone, longName);
    await laptop.goto('/routines');
    await expect(longBar).toBeVisible();
    await expect(runHere).toBeInViewport({ ratio: 1 });
    await expect.poll(() => isAbove(longBar, bottomBar)).toBe(true);
    const device = await longBar.getByText('on another device', { exact: true }).boundingBox();
    expect(device?.height).toBeLessThan(24);
  });

  await checkScreen(
    laptop,
    'the bar above the tools of the routine editor, with an error',
    async () => {
      await laptop.getByRole('link', { name: /^Weekend/ }).click();
      await laptop.getByRole('textbox', { name: 'Name' }).fill('');
      await expect(laptop.getByRole('alert')).toBeVisible();
      await expect(runHere).toBeInViewport({ ratio: 1 });
    }
  );

  await checkScreen(laptop, 'a short bar above the bar of the longest paused routine', async () => {
    await startRoutine(phone, 'Stretch');
    await laptop.goBack();
    await expect(shortBar).toBeInViewport({ ratio: 1 });
    await expect(longPausedBar).toBeInViewport({ ratio: 1 });
    await expect(runHere).toHaveCount(2);
    await expect(runHere.first()).toBeInViewport({ ratio: 1 });
    await expect(runHere.last()).toBeInViewport({ ratio: 1 });
    await expect.poll(() => isAbove(shortBar, longPausedBar)).toBe(true);
    await expect.poll(() => isAbove(longPausedBar, bottomBar)).toBe(true);
    const place = longPausedBar.getByText('paused on another device', { exact: true });
    expect((await place.boundingBox())?.height).toBeLessThan(24);
  });

  await checkScreen(laptop, 'three of four bars, and the fourth after a scroll', async () => {
    await pauseMoreRuns(laptop, ['Laundry', 'Errands']);
    await expect(runHere).toHaveCount(4);
    await expect(runHere.nth(2)).toBeInViewport({ ratio: 1 });
    await expect(longPausedBar).not.toBeInViewport();
    await runHere.last().scrollIntoViewIfNeeded();
    await expect(longPausedBar).toBeInViewport({ ratio: 1 });
    await expect.poll(() => isAbove(longPausedBar, bottomBar)).toBe(true);
  });

  await checkScreen(laptop, 'the run after it moved here', async () => {
    await runHere.last().press('Enter');
    await expect(current).toBeVisible();
    await expect(longPausedBar).toBeHidden();
  });
}

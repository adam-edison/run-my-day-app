import { expect, type Page } from '@playwright/test';

import { isAbove } from './boxes';
import { keptRunControls } from './kept-run';
import { addRoutine, addTask, startRoutine } from './routine-run';
import { checkScreen } from './screen-fit';

export async function checkRunElsewhere(phone: Page, laptop: Page): Promise<void> {
  const longName = `Morning ${'before the early train on weekdays '.repeat(8)}`
    .slice(0, 200)
    .trim();
  const weekendId = await addRoutine(phone, 'Weekend', []);
  const hamstrings = await addTask(phone, { title: 'Hamstrings' });
  await addRoutine(phone, 'Stretch', [hamstrings]);
  await addRoutine(phone, longName, [hamstrings]);
  const longBar = laptop.getByRole('group', { name: `${longName} on another device` });
  const shortBar = laptop.getByRole('group', { name: 'Stretch on another device' });
  const runHere = laptop.getByRole('button', { name: 'Run here' }).filter({ visible: true });
  const { current, bottomBar } = keptRunControls(laptop);

  await checkScreen(laptop, 'the bar of the longest routine on another device', async () => {
    await startRoutine(phone, longName);
    await laptop.goto('/tasks');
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
      await laptop.goto(`/routines/${weekendId}`);
      await laptop.getByRole('textbox', { name: 'Name' }).fill('');
      await expect(laptop.getByRole('alert')).toBeVisible();
      await expect(runHere).toBeInViewport({ ratio: 1 });
    }
  );

  await checkScreen(
    laptop,
    'the bar of a short routine above the longest paused routine',
    async () => {
      await startRoutine(phone, 'Stretch');
      await laptop.goto('/');
      await expect(shortBar).toBeVisible();
      await expect(runHere).toBeInViewport({ ratio: 1 });
      const pausedRuns = shortBar.getByText(`Paused ${longName}`);
      await expect(pausedRuns).toBeInViewport({ ratio: 1 });
      await expect.poll(() => isAbove(pausedRuns, bottomBar)).toBe(true);
      const line = await pausedRuns.boundingBox();
      expect(line?.height).toBeLessThan(24);
    }
  );

  await checkScreen(laptop, 'the run after it moved here', async () => {
    await runHere.press('Enter');
    await expect(current).toBeVisible();
    await expect(shortBar).toBeHidden();
  });
}

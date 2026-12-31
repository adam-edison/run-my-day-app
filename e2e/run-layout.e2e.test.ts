import { randomUUID } from 'node:crypto';

import { createAccount } from './_fixtures/account';
import { addLongestTime } from './_fixtures/add-time';
import { checkBackgroundStep, checkLongestBackgroundSteps } from './_fixtures/background-run';
import { isAbove } from './_fixtures/boxes';
import { keptRunControls } from './_fixtures/kept-run';
import { waitForRequestsLeft } from './_fixtures/request-limit';
import {
  addRoutine,
  addTask,
  archiveTask,
  openRunSteps,
  startRoutine,
} from './_fixtures/routine-run';
import { checkRunsByHand } from './_fixtures/run-by-hand-layout';
import { checkScreen } from './_fixtures/screen-fit';
import { expect, test } from './_fixtures/test-with-server';
import { openPauseLengthDialog } from './_fixtures/timed-pause';

test('nothing on the screens of a running routine, step, or task or in their dialogs is cut off, overlaps, or lies under a bar', async ({
  page,
  context,
}) => {
  test.setTimeout(210_000);
  const longName = `Routine ${'before the early train on weekdays '.repeat(8)}`
    .slice(0, 200)
    .trim();
  const longText = `Squats ${'with a slow count and a long hold '.repeat(8)}`.slice(0, 200).trim();
  const { current, overtime, done, pause, resume, minimize } = keptRunControls(page);
  const stop = page.getByRole('button', { name: 'Stop', exact: true });
  const bulb = page.getByRole('button', { name: 'Keep screen awake' });
  const addTime = page.getByRole('dialog', { name: 'Add more time' });
  const message = page.getByRole('status').filter({ hasText: 'is waiting' });
  const [outerGroupId, groupId] = [randomUUID(), randomUUID()];
  await page.clock.install({ time: new Date('2026-12-21T12:00:00.000Z') });
  await createAccount(page, 'run-layout@example.com');
  const skipped = await addTask(page, { title: longText });
  const vitamins = await addTask(page, { title: 'Vitamins' });
  const workout = await addTask(page, {
    title: longText,
    steps: [
      { title: longText, estimateSeconds: 30, waitForDone: true, groupId, loopCount: 20 },
      ...Array.from({ length: 30 }, (_, index) => ({
        title: `Stretch ${index + 1}`,
        estimateSeconds: 60,
      })),
    ],
    groups: [
      { id: outerGroupId, name: longText, loopCount: 10, position: 0 },
      { id: groupId, name: longText, loopCount: 10, position: 0, parentGroupId: outerGroupId },
    ],
  });
  await addRoutine(page, longName, [skipped, vitamins, workout]);
  const otherLongName = `Evening ${longName}`.slice(0, 200).trim();
  const read = await addTask(page, { title: 'Read' });
  const stamps = await addTask(page, { title: 'Buy stamps' });
  await addRoutine(page, 'Bedtime', [read]);
  await addRoutine(page, otherLongName, [skipped]);

  await checkScreen(page, 'a step with the longest title', async () => {
    await startRoutine(page, longName);
    await expect(current.getByRole('heading', { name: longText })).toBeVisible();
  });

  await checkScreen(page, 'a step with a short title', async () => {
    await page.getByRole('button', { name: 'Skip', exact: true }).click();
    await expect(current.getByRole('heading', { name: 'Vitamins' })).toBeVisible();
    await expect(page.getByText('Could not download')).toBeVisible();
  });

  await checkScreen(page, 'a step that went over time while the app was closed', async () => {
    const runAddress = page.url();
    await page.goto('about:blank');
    await page.clock.fastForward('06:00');
    await page.goto(runAddress);
    await expect(current.getByRole('heading', { name: 'Vitamins' })).toBeVisible();
    await expect(overtime).toHaveText(/^\+[1-9]:\d\d$/);
    for (const button of [done, pause]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  });

  await checkScreen(page, 'the longest step in overtime, offline, and with a notice', async () => {
    await archiveTask(page, vitamins);
    await done.click();
    await expect(page.getByRole('alert')).toContainText('“Vitamins” was not saved');
    await context.setOffline(true);
    await expect(page.getByRole('button', { name: /^Offline/ })).toBeVisible();
    await page.clock.fastForward('01:00:31');
    await expect(overtime).toHaveText(/^\+1:00:0\d$/);
    for (const button of [done, pause]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  });

  await checkScreen(page, 'the menu of the light bulb', async () => {
    await bulb.click();
    const menu = page.getByRole('menu', { name: 'Keep screen awake' });
    const message = page.getByText('The app could not keep the screen on');
    await expect(message).toBeVisible();
    await expect.poll(() => isAbove(menu, message)).toBe(true);
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the menu of the run', async () => {
    await page.getByRole('button', { name: 'More', exact: true }).click();
    await expect(page.getByRole('menuitem', { name: 'Pause for a set time' })).toBeVisible();
  });
  await page.keyboard.press('Escape');

  await checkScreen(page, 'the window for the length of a pause, with an error', async () => {
    const dialog = await openPauseLengthDialog(page);
    await page.keyboard.press('0');
    await dialog.getByRole('button', { name: 'Pause', exact: true }).click();
    await expect(dialog.getByRole('alert')).toBeVisible();
    await page.keyboard.type('999999');
  });

  await checkScreen(page, 'the longest pause', async () => {
    await page.keyboard.press('Enter');
    await expect(current.getByText(/^Paused, resumes in 100:40:3\d$/)).toBeVisible();
    for (const button of [done, resume, stop]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  });

  await checkScreen(page, 'the page of 33 steps, with a skipped step', async () => {
    const rows = (await openRunSteps(page)).getByRole('listitem');
    await expect(rows.last()).toContainText('Stretch 30');
    await expect(rows.first()).toContainText('skipped');
  });
  await page.getByRole('button', { name: 'Back', exact: true }).click();

  await checkScreen(page, 'the menu to add time', async () => {
    await page.getByRole('button', { name: 'Add more time' }).click();
    await expect(page.getByRole('menu', { name: 'Add more time' })).toBeVisible();
  });

  await checkScreen(page, 'the window to add time, with an error', async () => {
    await page.getByRole('menuitem').last().click();
    await addTime.getByRole('button', { name: 'Add', exact: true }).click();
    await expect(addTime.getByRole('alert')).toBeVisible();
  });

  await checkScreen(page, 'the step with the most time left', async () => {
    await addLongestTime(page);
    await expect(page.getByRole('timer', { name: 'Time left' })).toHaveText(/^100:40:/);
  });

  await checkScreen(page, 'a short routine with the longest routine paused', async () => {
    await minimize.click();
    await page.getByRole('button', { name: 'Start Bedtime' }).click();
    await expect(current.getByRole('heading', { name: 'Read' })).toBeVisible();
    await expect(page.getByRole('button', { name: `Resume ${longName}` })).toBeVisible();
    for (const button of [done, pause]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  });

  await checkScreen(page, 'the longest step with a short routine paused', async () => {
    await minimize.click();
    await page.getByRole('button', { name: `Start ${otherLongName}` }).click();
    await expect(current.getByRole('heading', { name: longText })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Resume Bedtime' })).toBeVisible();
    for (const button of [done, pause]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  });

  await checkScreen(page, 'the message that a short routine is waiting', async () => {
    await done.click();
    await expect(message).toHaveText(/ complete\. Bedtime is waiting\.$/);
    for (const button of [done, resume, stop]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  });

  await page.waitForTimeout(300);
  await checkScreen(page, 'the message that the longest routine is waiting', async () => {
    await done.click();
    await expect(message).toHaveText(/^Bedtime complete\. Routine .+… is waiting\.$/);
    for (const button of [done, resume, stop]) {
      await expect(button).toBeInViewport({ ratio: 1 });
    }
  });

  await checkScreen(page, 'the question before the run stops', async () => {
    await stop.click();
    await expect(page.getByRole('dialog', { name: `Stop ${longName}?` })).toBeVisible();
  });

  await checkScreen(page, 'the end of the run', async () => {
    await page.getByRole('dialog').getByRole('button', { name: 'Stop' }).click();
    await expect(page.getByRole('heading', { name: `${longName} stopped` })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Back to routines' })).toBeInViewport({
      ratio: 1,
    });
  });

  await context.setOffline(false);
  await checkRunsByHand(page, { shortTask: stamps, longTask: workout });
  await waitForRequestsLeft(page, 110);
  await checkBackgroundStep(page);
  await checkLongestBackgroundSteps(page, longText);
});

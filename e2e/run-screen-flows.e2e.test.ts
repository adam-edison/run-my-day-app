import { randomUUID } from 'node:crypto';

import { createAccount } from './_fixtures/account';
import { addLongestTime, checkAddTimeLayout, readRunButtonsLayout } from './_fixtures/add-time';
import { isInsideScreen, readBox } from './_fixtures/boxes';
import { keptRunControls } from './_fixtures/kept-run';
import { laidOut } from './_fixtures/parts-layout';
import {
  addRoutine,
  addTask,
  archiveTask,
  openRunSteps,
  readRunScreenLayout,
  readRunStepsLayout,
  startRoutine,
} from './_fixtures/routine-run';
import { runScreenLaidOut, runStepsLaidOut } from './_fixtures/run-screen';
import { expect, test } from './_fixtures/test-with-server';

test.use({ timezoneId: 'America/New_York' });

test.describe('the layout of the run screen', () => {
  test('fits the longest names with an hour of overtime, a pause, the offline badge, a notice, and the menu and dialog for more time, and still finishes and stops offline', async ({
    page,
    context,
  }) => {
    test.setTimeout(60_000);
    const longName = `Routine ${'before the early train on weekdays '.repeat(8)}`
      .slice(0, 200)
      .trim();
    const longText = `Squats ${'with a slow count and a long hold '.repeat(8)}`
      .slice(0, 200)
      .trim();
    const { current, overtime, done, pause } = keptRunControls(page);
    const stop = page.getByRole('button', { name: 'Stop', exact: true });
    const question = page.getByRole('dialog', { name: `Stop ${longName}?` });
    const groupId = randomUUID();
    await page.clock.install({ time: new Date('2026-12-21T12:00:00.000Z') });
    await createAccount(page, 'run-longest@example.com');
    const longFirst = `Vitamins ${'with a glass of water and a snack '.repeat(8)}`
      .slice(0, 200)
      .trim();
    const vitamins = await addTask(page, { title: longFirst });
    const workout = await addTask(page, {
      title: longText,
      steps: [{ title: longText, estimateSeconds: 30, waitForDone: true, groupId, loopCount: 20 }],
      groups: [{ id: groupId, name: longText, loopCount: 100, position: 0 }],
    });
    await addRoutine(page, longName, [vitamins, workout]);
    await startRoutine(page, longName);
    await expect(current.getByRole('heading', { name: longFirst })).toBeVisible();
    await archiveTask(page, vitamins);
    await done.click();
    const notice = page.getByRole('alert');
    await expect(notice).toContainText('was not saved, because its task');
    expect(await notice.evaluate(text => text.scrollHeight <= text.clientHeight)).toBe(true);
    await expect(current.getByText('1 of 100, Loop 1 of 20', { exact: true })).toBeVisible();
    await context.setOffline(true);
    await expect(page.getByRole('button', { name: /^Offline/ })).toBeVisible();
    await expect.poll(() => readRunButtonsLayout(page)).toEqual(laidOut);
    await page.clock.fastForward('01:00:31');
    await pause.click();
    await expect(overtime).toHaveText(/^\+1:00:0\d$/);

    await expect.poll(() => readRunScreenLayout(page)).toEqual(runScreenLaidOut);
    await expect.poll(() => readRunButtonsLayout(page)).toEqual(laidOut);
    const badge = await readBox(page.getByRole('button', { name: /^Offline/ }));
    const title = await readBox(page.getByRole('heading', { level: 1 }));
    expect(title.x + title.width).toBeLessThanOrEqual(badge.x);

    await openRunSteps(page);
    await expect.poll(() => readRunStepsLayout(page)).toEqual(runStepsLaidOut);
    await page.getByRole('button', { name: 'Back', exact: true }).click();

    await checkAddTimeLayout(page);
    await addLongestTime(page);
    await expect(page.getByRole('timer', { name: 'Time left' })).toHaveText('100:40:39');
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runScreenLaidOut);

    await done.click();
    await expect(current.getByText('1 of 100, Loop 2 of 20', { exact: true })).toBeVisible();
    await pause.click();
    await stop.click();
    await expect.poll(() => isInsideScreen(page, question)).toBe(true);
    await question.getByRole('button', { name: 'Stop' }).click();
    const stopped = page.getByRole('heading', { name: `${longName} stopped` });
    await expect(stopped).toBeVisible();
    expect(await isInsideScreen(page, stopped)).toBe(true);
    await expect(page.getByRole('button', { name: 'Back to routines' })).toBeInViewport({
      ratio: 1,
    });
  });
});

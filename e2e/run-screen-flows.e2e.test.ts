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
  readTask,
  saveRoutine,
  saveTask,
  startRoutine,
} from './_fixtures/routine-run';
import { runScreenLaidOut, runStepsLaidOut } from './_fixtures/run-screen';
import { expect, test } from './_fixtures/test-with-server';

test.use({ timezoneId: 'America/New_York' });

test.describe('the run screen when time passes, saves fail, and the device is offline', () => {
  test('moves the end time later in overtime and during a pause, shows the overtime with Paused, and ends the pause on Done', async ({
    page,
  }) => {
    const { current, overtime, done, pause } = keptRunControls(page);
    await page.clock.install({ time: new Date('2026-12-21T12:00:00.000Z') });
    await createAccount(page, 'run-end-moves@example.com');
    const pack = await addTask(page, {
      title: 'Pack gym bag',
      steps: [{ title: 'Pack gym bag', estimateSeconds: 300, waitForDone: true }],
    });
    const shoes = await addTask(page, { title: 'Put on shoes' });
    await addRoutine(page, 'Gym routine', [pack, shoes]);
    await startRoutine(page, 'Gym routine');
    await expect(page.getByText('ends 07:10')).toBeVisible();
    await expect.poll(() => readRunButtonsLayout(page)).toEqual(laidOut);

    await page.clock.fastForward('07:00');
    await expect(overtime).toHaveText(/^\+2:0\d$/);
    await expect(page.getByText('ends 07:12')).toBeVisible();
    await page.clock.fastForward('01:00');
    await expect(page.getByText('ends 07:13')).toBeVisible();

    await pause.click();
    await expect(current.getByText('Paused')).toBeVisible();
    const pausedOvertime = await overtime.innerText();
    await page.clock.fastForward('05:00');
    await expect(overtime).toHaveText(pausedOvertime);
    await expect(page.getByText('ends 07:18')).toBeVisible();
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runScreenLaidOut);

    await done.click();
    await expect(current.getByRole('heading', { name: 'Put on shoes' })).toBeVisible();
    await expect(pause).toBeVisible();
    await expect(current.getByText('Paused')).toHaveCount(0);
  });

  test('keeps the run paused each time the Stop question is closed with its X, Escape, or a press outside', async ({
    page,
  }) => {
    const { resume, pause } = keptRunControls(page);
    const stop = page.getByRole('button', { name: 'Stop', exact: true });
    const question = page.getByRole('dialog', { name: 'Stop Morning routine?' });
    await createAccount(page, 'run-stop-question@example.com');
    const shower = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [shower]);
    await startRoutine(page, 'Morning routine');
    await pause.click();

    for (const close of [
      () => question.getByRole('button', { name: 'Close' }).click(),
      () => page.keyboard.press('Escape'),
      () => page.mouse.click(196, 40),
    ]) {
      await stop.click();
      await expect(question).toBeVisible();
      const stopBox = await readBox(question.getByRole('button', { name: 'Stop' }));
      const keepBox = await readBox(question.getByRole('button', { name: 'Keep running' }));
      expect(stopBox.y).toBe(keepBox.y);
      expect(stopBox.x).toBeLessThan(keepBox.x);
      await close();
      await expect(question).toBeHidden();
      await expect(resume).toBeVisible();
    }
    expect((await readTask(page, shower)).steps[0]?.status).toBe('ready');
  });

  test('names a step deleted on another device, shows one notice at a time, and shows the notice of the last step with the end of the run', async ({
    page,
  }) => {
    const { current, done } = keptRunControls(page);
    const notice = page.getByRole('alert');
    const ok = page.getByRole('button', { name: 'OK' });
    await createAccount(page, 'run-notices@example.com');
    const drinks = await addTask(page, {
      title: 'Drinks',
      steps: [
        { title: 'Take vitamins', estimateSeconds: 60 },
        { title: 'Drink water', estimateSeconds: 60 },
      ],
    });
    const shower = await addTask(page, { title: 'Shower' });
    const stretch = await addTask(page, { title: 'Stretch' });
    const routineId = await addRoutine(page, 'Morning routine', [drinks, shower, stretch]);
    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Take vitamins' })).toBeVisible();

    await saveTask(
      page,
      { id: drinks.id, steps: drinks.steps.slice(1) },
      { title: 'Drinks', steps: [{ title: 'Drink water', estimateSeconds: 60 }] }
    );
    await saveRoutine(page, {
      id: routineId,
      name: 'Renamed routine',
      contents: [drinks, shower, stretch],
    });
    await done.click();
    await expect(notice).toHaveText(
      '“Take vitamins” was not saved, because it or its task was deleted.'
    );
    await expect(page.getByRole('heading', { level: 1, name: 'Morning routine' })).toBeVisible();
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runScreenLaidOut);
    await ok.click();
    await expect(notice).toHaveCount(0);

    await done.click();
    await archiveTask(page, shower);
    await archiveTask(page, stretch);
    await done.click();
    await expect(notice).toContainText('“Shower” was not saved');
    await done.click();

    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect(notice).toHaveCount(1);
    await expect(notice).toContainText('“Shower” was not saved');
    await ok.click();
    await expect(notice).toContainText('“Stretch” was not saved');
    await ok.click();
    await expect(notice).toHaveCount(0);
    expect((await readTask(page, drinks)).steps.map(step => step.status)).toEqual(['done']);
  });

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

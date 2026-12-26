import { createAccount } from './_fixtures/account';
import { isEachInside, isInsideScreen, readBox } from './_fixtures/boxes';
import {
  addRoutine,
  addTask,
  readRunScreenLayout,
  readTask,
  startRoutine,
} from './_fixtures/routine-run';
import { expect, test } from './_fixtures/test-with-server';

const runLaidOut = {
  isPageInsideScreenWidth: true,
  arePartsOnScreen: true,
  arePartsApart: true,
  areTextsInsideTheirCards: true,
};

test.describe('pausing and stopping a run in each way', () => {
  test('pauses in overtime with the longest names by keyboard alone, keeps running from the Stop dialog, and stops', async ({
    page,
  }) => {
    const longTitle = `Get ready ${'for the early gym class downtown '.repeat(7)}`
      .slice(0, 200)
      .trim();
    const longStep = `Pack ${'the gym bag with shoes and a towel '.repeat(6)}`.slice(0, 200).trim();
    const longName = `Gym routine ${'before the early train on weekdays '.repeat(3)}`.trim();
    const pause = page.getByRole('button', { name: 'Pause', exact: true });
    const resume = page.getByRole('button', { name: 'Resume', exact: true });
    const stop = page.getByRole('button', { name: 'Stop', exact: true });
    const overtime = page.getByRole('timer', { name: /overtime$/ });
    const dialog = page.getByRole('dialog', { name: `Stop ${longName}?` });
    await page.clock.install();
    await createAccount(page, 'stop-run-keyboard@example.com');
    const task = await addTask(page, {
      title: longTitle,
      steps: [{ title: longStep, estimateSeconds: 30, waitForDone: true }],
    });
    await addRoutine(page, longName, [task]);
    await startRoutine(page, longName);
    await expect(pause).toBeVisible();
    await page.clock.fastForward('01:00:31');
    await expect(overtime).toHaveText(/^\+1:00:0\d$/);

    await pause.focus();
    await page.keyboard.press('Enter');

    await expect(resume).toBeVisible();
    const pausedText = await overtime.innerText();
    await page.clock.fastForward('05:00');
    await expect(overtime).toHaveText(pausedText);
    await expect.poll(() => readRunScreenLayout(page)).toEqual(runLaidOut);
    expect(await isInsideScreen(page, stop)).toBe(true);

    await resume.focus();
    await page.keyboard.press('Tab');
    await expect(stop).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    expect(await isInsideScreen(page, dialog)).toBe(true);
    expect(await isEachInside(dialog.getByRole('button'), dialog)).toBe(true);
    const stopBox = await readBox(dialog.getByRole('button', { name: 'Stop' }));
    const keepBox = await readBox(dialog.getByRole('button', { name: 'Keep running' }));
    expect(stopBox.y).toBe(keepBox.y);
    expect(stopBox.x).toBeLessThan(keepBox.x);
    await dialog.getByRole('button', { name: 'Keep running' }).focus();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(resume).toBeVisible();

    await stop.focus();
    await page.keyboard.press('Enter');
    await dialog.getByRole('button', { name: 'Stop' }).focus();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('heading', { name: `${longName} stopped` })).toBeVisible();
    expect((await readTask(page, task)).steps[0]?.status).toBe('ready');
  });
});

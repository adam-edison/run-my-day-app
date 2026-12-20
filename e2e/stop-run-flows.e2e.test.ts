import { createAccount } from './_fixtures/account';
import { isEachInside, isInsideScreen } from './_fixtures/boxes';
import {
  addRoutine,
  addTask,
  markFirstStepDone,
  readRunScreenLayout,
  readTask,
  startRoutine,
} from './_fixtures/routine-run';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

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
    await dialog.getByRole('button', { name: 'Keep running' }).focus();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(resume).toBeVisible();

    await stop.focus();
    await page.keyboard.press('Enter');
    await dialog.getByRole('button', { name: 'Stop' }).focus();
    await page.keyboard.press('Enter');

    await expect(page.getByRole('heading', { name: `${longName} stopped` })).toBeVisible();
    await expect
      .poll(async () => (await readTask(page, task)).steps[0]?.status)
      .toBe('interrupted');
  });

  test('leaves a paused run with the back arrow without stopping it, so the step stays Ready', async ({
    page,
  }) => {
    await createAccount(page, 'stop-run-back@example.com');
    const task = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    await page.getByRole('button', { name: 'Pause', exact: true }).click();

    await page.getByRole('button', { name: 'Back to routines' }).click();

    await expect(page.getByRole('button', { name: 'Start Morning routine' })).toBeVisible();
    expect((await readTask(page, task)).steps[0]?.status).toBe('ready');
    await page.getByRole('button', { name: 'Start Morning routine' }).click();
    await expect(page.getByRole('timer', { name: 'Time left' })).toHaveText(/^5:00$|^4:5\d$/);
    await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  });

  test('stops a run offline, and sends the interrupted step once the app is back online', async ({
    page,
    context,
  }) => {
    await createAccount(page, 'stop-run-offline@example.com');
    const task = await addTask(page, { title: 'Shower' });
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await context.setOffline(true);

    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Stop' }).click();

    await expect(page.getByRole('heading', { name: 'Morning routine stopped' })).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);

    await context.setOffline(false);

    await expect
      .poll(async () => (await readTask(page, task)).steps[0]?.status)
      .toBe('interrupted');
  });

  test('keeps Counters done when another device marked it done before the run stops in it', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    await createAccount(page, 'stop-run-done-elsewhere@example.com');
    const task = await addTask(page, {
      title: 'Clean kitchen',
      steps: [
        { title: 'Counters', estimateSeconds: 300 },
        { title: 'Floor', estimateSeconds: 600 },
      ],
    });
    await addRoutine(page, 'Cleaning', [task]);
    await startRoutine(page, 'Cleaning');
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await markFirstStepDone(page, task);

    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Stop' }).click();
    await expect(page.getByRole('heading', { name: 'Cleaning stopped' })).toBeVisible();
    await startRoutine(page, 'Cleaning');

    await expect(current.getByText('Step 1 of 1')).toBeVisible();
    await expect(current.getByRole('heading', { name: 'Floor' })).toBeVisible();
    expect((await readTask(page, task)).steps.map(step => step.status)).toEqual(['done', 'ready']);
  });

  test('renames an interrupted step and shortens it under its elapsed time, and the next run goes straight to Floor', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    await page.clock.install();
    await createAccount(page, 'stop-run-edit@example.com');
    const task = await addTask(page, {
      title: 'Clean kitchen',
      steps: [
        { title: 'Counters', estimateSeconds: 300 },
        { title: 'Floor', estimateSeconds: 600 },
      ],
    });
    await addRoutine(page, 'Cleaning', [task]);
    await startRoutine(page, 'Cleaning');
    await expect(current.getByRole('heading', { name: 'Counters' })).toBeVisible();
    await page.clock.fastForward('02:05');
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await page.getByRole('button', { name: 'Stop', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Stop' }).click();
    await expect(page.getByRole('heading', { name: 'Cleaning stopped' })).toBeVisible();

    await page.goto(`/tasks/${task.id}`);
    await expect(page.getByRole('button', { name: /^Step settings of Counters/ })).toBeVisible();
    const [counters, floor] = task.steps;
    await page.request.patch(`/api/tasks/${task.id}`, {
      data: {
        title: 'Clean kitchen',
        steps: [
          { id: counters?.id, title: 'Wipe counters', estimateSeconds: 60 },
          { id: floor?.id, title: 'Floor', estimateSeconds: 600 },
        ],
        due: null,
        repeat: null,
      },
      headers: { 'x-csrf-token': 'orpc' },
      failOnStatusCode: true,
    });
    await startRoutine(page, 'Cleaning');

    await expect(current.getByRole('heading', { name: 'Floor' })).toBeVisible();
    await expect.poll(async () => (await readTask(page, task)).steps[0]?.status).toBe('done');
  });
});

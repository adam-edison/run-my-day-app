import { historyRow, readHistoryFieldTexts, stepRunRow } from './_fixtures/history';
import { createAccount } from './_fixtures/account';
import { failNextRequest } from './_fixtures/failed-request';
import { addRoutine, archiveTask, startRoutine } from './_fixtures/routine-run';
import {
  addTabata,
  checkOffStep,
  openTask,
  readGroupedTask,
  setGroupLoops,
  stopRun,
} from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';
import { chooseInEditorMenu } from './_fixtures/editor-menu';

test.describe('continuing loops after a stop', () => {
  test('continues at Rest of round 3 after a stop there, ends after a lowered round 3, and shows each finished loop in History', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const timer = page.getByRole('timer', { name: 'Time left' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await createAccount(page, 'loops-continue@example.com');
    const task = await addTabata(page, 8);
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    for (let step = 1; step <= 5; step += 1) {
      await expect(current.getByText(`Step ${step} of 17`)).toBeVisible();
      await done.click();
    }
    await expect(current.getByRole('heading', { name: 'Rest' })).toBeVisible();
    await expect(current.getByText('3 of 8', { exact: true })).toBeVisible();
    await stopRun(page, 'Morning routine');

    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Rest' })).toBeVisible();
    await expect(current.getByText('3 of 8', { exact: true })).toBeVisible();
    await expect(timer).toHaveText(/^0:10$|^0:0\d$/);
    await stopRun(page, 'Morning routine');

    await openTask(page, task);
    await setGroupLoops(page, { name: 'Round', from: 8, to: 3 });
    await expect(page.getByText('All changes saved')).toBeVisible();
    await startRoutine(page, 'Morning routine');
    await expect(current.getByText('3 of 3', { exact: true })).toBeVisible();
    await done.click();
    await expect(current.getByRole('heading', { name: 'Set break' })).toBeVisible();
    await done.click();
    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect.poll(async () => (await readGroupedTask(page, task)).status).toBe('done');

    await page.goto('/history');
    await expect(stepRunRow(page, 'Work')).toHaveCount(3);
    await expect(stepRunRow(page, 'Rest')).toHaveCount(3);
    await expect(historyRow(page, { title: 'Rest', change: 'Interrupted' })).toHaveCount(2);
    await expect(historyRow(page, { title: 'Round', change: 'Edited' })).toHaveCount(1);
    const runEnd = { title: 'Morning routine', change: 'Run ended' };
    const results = await readHistoryFieldTexts(page, runEnd, 'Result');
    expect(results).toEqual(['ResultComplete', 'ResultIncomplete', 'ResultIncomplete']);
  });

  test('keeps the task open when no loops are left, and completes it at the next start', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    await createAccount(page, 'loops-none-left@example.com');
    const task = await addTabata(page, 8);
    await addRoutine(page, 'Morning routine', [task]);
    await openTask(page, task);
    await page.getByRole('button', { name: 'Expand Round' }).click();
    for (const count of [1, 2]) {
      await checkOffStep(page, 'Work', '20');
      await expect(page.getByText(`${count} of 8`, { exact: true })).toBeVisible();
    }
    await checkOffStep(page, 'Rest', '10');
    await checkOffStep(page, 'Rest', '10');
    await expect(page.getByText('2 of 8', { exact: true })).toHaveCount(2);

    await setGroupLoops(page, { name: 'Round', from: 8, to: 2 });
    await expect(page.getByText('All changes saved')).toBeVisible();
    expect((await readGroupedTask(page, task)).steps[0]?.status).toBe('ready');

    await startRoutine(page, 'Morning routine');
    await expect(current.getByRole('heading', { name: 'Set break' })).toBeVisible();
    await expect(current.getByText('Step 1 of 1')).toBeVisible();
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps.map(step => step.status))
      .toEqual(['done', 'done', 'ready']);
  });

  test('checking Rest off once by hand after a stop in round 3 starts the next run at Work of round 4', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await createAccount(page, 'loops-by-hand@example.com');
    const task = await addTabata(page, 8);
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    for (let step = 1; step <= 5; step += 1) {
      await expect(current.getByText(`Step ${step} of 17`)).toBeVisible();
      await done.click();
    }
    await stopRun(page, 'Morning routine');
    await openTask(page, task);
    await page.getByRole('button', { name: 'Expand Round' }).click();
    await checkOffStep(page, 'Rest', '10');
    await expect(page.getByText('3 of 8', { exact: true })).toHaveCount(2);

    await startRoutine(page, 'Morning routine');

    await expect(current.getByRole('heading', { name: 'Work' })).toBeVisible();
    await expect(current.getByText('4 of 8', { exact: true })).toBeVisible();
  });

  test('ungrouping a started group plays each step once, and a pasted copy starts at round 1', async ({
    page,
  }) => {
    const bar = page.getByRole('toolbar', { name: 'Selected steps' });
    await createAccount(page, 'loops-ungroup@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);
    await page.getByRole('button', { name: 'Expand Round' }).click();
    await checkOffStep(page, 'Work', '20');
    await expect(page.getByText('1 of 8', { exact: true })).toBeVisible();
    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select group Round' }).click();
    await bar.getByRole('button', { name: 'Copy' }).click();
    await bar.getByRole('button', { name: 'Paste' }).click();
    await page.getByRole('button', { name: 'Paste at the end' }).click();
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps.map(step => step.finishedRounds))
      .toEqual([1, 0, 0, 0, 0]);

    await bar.getByRole('button', { name: 'Done' }).click();
    await chooseInEditorMenu(page, 'Select steps');
    await page.getByRole('checkbox', { name: 'Select group Round' }).first().click();
    await bar.getByRole('button', { name: 'Ungroup' }).click();
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps.map(step => step.finishedRounds))
      .toEqual([0, 0, 0, 0, 0]);
  });

  test('saves a loop once after a lost connection, keeps its loops when another device changes them, and goes on when the task is archived', async ({
    page,
    openOtherDevice,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await createAccount(page, 'loops-connection@example.com');
    const task = await addTabata(page, 3);
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    await expect(current.getByText('Step 1 of 7')).toBeVisible();
    await failNextRequest(page, '**/rpc/tasks/markStepDone');
    await done.click();
    await expect(current.getByRole('heading', { name: 'Rest' })).toBeVisible();
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps.map(step => step.finishedRounds))
      .toEqual([1, 0, 0]);

    const otherDevice = await openOtherDevice();
    await openTask(otherDevice, task);
    await setGroupLoops(otherDevice, { name: 'Round', from: 3, to: 5 });
    await expect(otherDevice.getByText('All changes saved')).toBeVisible();
    await done.click();
    await expect(current.getByText('2 of 3', { exact: true })).toBeVisible();

    await archiveTask(page, task);
    await done.click();
    await expect(current.getByRole('heading', { name: 'Rest' })).toBeVisible();
    await expect(page.getByText(/^“Work” was not saved/)).toBeVisible();
  });
});

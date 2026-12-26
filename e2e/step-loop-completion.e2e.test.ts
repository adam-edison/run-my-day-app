import { readHistoryFieldTexts } from './_fixtures/history';
import { randomUUID } from 'node:crypto';

import { createAccount } from './_fixtures/account';
import { readBox } from './_fixtures/boxes';
import { addTask } from './_fixtures/routine-run';
import {
  addTabata,
  checkOffStep,
  openTask,
  readGroupedTask,
  readOutline,
} from './_fixtures/step-groups';
import { chooseStatus, completeAllSteps } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.describe('finishing loops in the task editor', () => {
  test('completes a step with 1 of 3 loops checked off at 7 min, undoes it back to 1 of 3, and shows one History row for each loop', async ({
    page,
  }) => {
    await createAccount(page, 'loops-complete@example.com');
    const task = await addTask(page, {
      title: 'Workout',
      steps: [{ title: '10 push-ups', estimateSeconds: 120, loopCount: 3 }],
    });
    await openTask(page, task);
    await checkOffStep(page, '10 push-ups', '300');
    await expect(page.getByText('1 of 3', { exact: true })).toBeVisible();

    await completeAllSteps(page, 'Ready');
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps[0])
      .toMatchObject({ status: 'done', timeSpentSeconds: 420 });
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText('1 of 3', { exact: true })).toBeVisible();
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps[0])
      .toMatchObject({ status: 'ready', timeSpentSeconds: 180, finishedLoops: 1 });

    await completeAllSteps(page, 'Ready');
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps[0]?.status)
      .toBe('done');
    await page.goto('/history');
    const rows = page.getByRole('listitem').filter({ hasText: /Loop \d of 3/ });
    await expect(rows).toHaveCount(3);
    const loops = [];
    for (const loop of [1, 2, 3]) {
      const row = { title: '10 push-ups', change: `Loop ${loop} of 3 finished` };
      loops.push(...(await readHistoryFieldTexts(page, row, 'Time spent')));
    }
    expect(loops).toEqual(['Time spent3 min', 'Time spent2 min', 'Time spent2 min']);
  });

  test('completes the task with its last check, and clears every loop and time when it goes back to Ready', async ({
    page,
  }) => {
    await createAccount(page, 'loops-last-check@example.com');
    const task = await addTask(page, {
      title: 'Workout',
      steps: [{ title: '10 push-ups', estimateSeconds: 120, loopCount: 3 }],
    });
    await openTask(page, task);
    await checkOffStep(page, '10 push-ups', '300');
    await expect(page.getByText('1 of 3', { exact: true })).toBeVisible();
    await checkOffStep(page, '10 push-ups', '200');
    await expect(page.getByText('2 of 3', { exact: true })).toBeVisible();
    await checkOffStep(page, '10 push-ups', '200');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps[0])
      .toMatchObject({ status: 'done', timeSpentSeconds: 420 });

    await chooseStatus(page, 'Done', 'Ready');
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps[0])
      .toMatchObject({
        status: 'ready',
        timeSpentSeconds: null,
        finishedRounds: 0,
        finishedLoops: 0,
      });
  });

  test('completes a started group with an estimate for each loop left, beside an empty group', async ({
    page,
  }) => {
    const groupId = randomUUID();
    await createAccount(page, 'loops-group-complete@example.com');
    const task = await addTask(page, {
      title: 'Tabata',
      steps: [
        { title: 'Work', estimateSeconds: 20, groupId },
        { title: 'Rest', estimateSeconds: 10, groupId },
      ],
      groups: [
        { id: groupId, name: 'Round', loopCount: 8, position: 0 },
        { id: randomUUID(), name: 'Empty', loopCount: 2, position: 2 },
      ],
    });
    await openTask(page, task);
    await page.getByRole('button', { name: 'Expand Round' }).click();
    await checkOffStep(page, 'Work', '30');
    await expect(page.getByText('1 of 8', { exact: true })).toBeVisible();

    await completeAllSteps(page, 'Ready');

    await expect.poll(async () => (await readGroupedTask(page, task)).status).toBe('done');
    await expect
      .poll(async () =>
        (await readGroupedTask(page, task)).steps.map(step => step.timeSpentSeconds)
      )
      .toEqual([170, 80]);
  });

  test('keeps a group through the completion of a repeating task, with its steps Ready again', async ({
    page,
  }) => {
    const groupId = randomUUID();
    await createAccount(page, 'loops-repeat@example.com');
    const task = await addTask(page, {
      title: 'Tabata',
      steps: [{ title: 'Work', estimateSeconds: 20, groupId }],
      groups: [{ id: groupId, name: 'Round', loopCount: 2, position: 0 }],
      due: { date: '2026-12-01', time: null, isOptional: false },
      repeat: {
        type: 'dueDates',
        ifMissed: 'oweAll',
        rule: { frequency: 'daily', interval: 1, skipWeekends: false },
        ends: { type: 'never' },
      },
    });
    await openTask(page, task);
    await page.getByRole('button', { name: 'Expand Round' }).click();
    await checkOffStep(page, 'Work', '20');
    await expect(page.getByText('1 of 2', { exact: true })).toBeVisible();
    await checkOffStep(page, 'Work', '20');

    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps[0])
      .toMatchObject({ status: 'ready', finishedRounds: 0, timeSpentSeconds: null });
    expect(await readOutline(page, task)).toEqual(['Round x 2: Work']);
  });

  test('completes a step of 999 loops with one History row for each loop, and History stays usable', async ({
    page,
  }) => {
    await createAccount(page, 'loops-many@example.com');
    const task = await addTask(page, {
      title: 'Workout',
      steps: [{ title: 'Jump', estimateSeconds: 1, loopCount: 999 }],
    });
    await openTask(page, task);
    await completeAllSteps(page, 'Ready');
    await expect.poll(async () => (await readGroupedTask(page, task)).status).toBe('done');

    await page.goto('/history');
    await expect(page.getByText('Loop 999 of 999 finished', { exact: true })).toBeVisible();
    expect(await page.getByRole('listitem').count()).toBeLessThanOrEqual(40);
    await page.getByRole('list', { name: 'History' }).hover();
    await page.mouse.wheel(0, 100_000);
    await expect(page.getByText('Loop 1 of 999 finished', { exact: true })).toBeInViewport();
    await page.getByRole('tab', { name: 'Plan' }).click();
    await expect(page).toHaveURL(/\/(tasks|routines)/);
  });

  test('shows a group on a Done task with none of its controls working', async ({ page }) => {
    await createAccount(page, 'group-locked@example.com');
    const task = await addTabata(page, 2);
    await openTask(page, task);
    await completeAllSteps(page, 'Ready');
    await expect(page.getByRole('button', { name: 'Status, Done' })).toBeVisible();

    await expect(page.getByRole('textbox', { name: 'Group name' })).not.toBeEditable();
    await expect(page.getByRole('button', { name: 'Move Round down' })).toBeDisabled();
    await expect(
      page.getByRole('button', { name: 'Change the loop count of Round, 2 loops' })
    ).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Add group' })).toBeDisabled();
    const button = page.getByRole('button', { name: 'Expand Round' });
    await button.scrollIntoViewIfNeeded();
    const expand = await readBox(button);
    await page.mouse.click(expand.x + expand.width / 2, expand.y + expand.height / 2);
    await expect(page.getByText('Work', { exact: true })).toBeVisible();
  });
});

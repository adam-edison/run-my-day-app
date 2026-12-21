import { randomUUID } from 'node:crypto';

import { createAccount } from './_fixtures/account';
import { addRoutine, addTask, startRoutine } from './_fixtures/routine-run';
import {
  addTabata,
  openTask,
  readGroupedTask,
  readOutline,
  setGroupLoops,
  stopRun,
} from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('changing a group between two runs', () => {
  test('plays a step added to the group from round 2 on, and ends after a raised round 3', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await createAccount(page, 'loops-added-step@example.com');
    const task = await addTabata(page, 2);
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    for (const step of [1, 2]) {
      await expect(current.getByText(`Step ${step} of 5`)).toBeVisible();
      await done.click();
    }
    await expect(current.getByText('2 of 2', { exact: true })).toBeVisible();
    await stopRun(page, 'Morning routine');

    await openTask(page, task);
    await setGroupLoops(page, { name: 'Round', from: 2, to: 3 });
    await page.getByRole('button', { name: 'Expand Round' }).click();
    await page.getByRole('button', { name: 'Insert step' }).click();
    await page.getByRole('button', { name: 'Insert a step at the end of the group Round' }).click();
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Round x 3: Work, Rest, Step 3', 'Set break']);

    await startRoutine(page, 'Morning routine');
    for (const [name, round] of [
      ['Work', '2 of 3'],
      ['Rest', '2 of 3'],
      ['Step 3', '2 of 3'],
      ['Work', '3 of 3'],
      ['Rest', '3 of 3'],
      ['Step 3', '3 of 3'],
    ]) {
      await expect(current.getByRole('heading', { name })).toBeVisible();
      await expect(current.getByText(round ?? '', { exact: true })).toBeVisible();
      await done.click();
    }
    await expect(current.getByRole('heading', { name: 'Set break' })).toBeVisible();
  });

  test('deletes a started group and keeps its finished loops in History', async ({ page }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await createAccount(page, 'loops-deleted-group@example.com');
    const task = await addTabata(page, 8);
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    for (const step of [1, 2, 3]) {
      await expect(current.getByText(`Step ${step} of 17`)).toBeVisible();
      await done.click();
    }
    await stopRun(page, 'Morning routine');

    await openTask(page, task);
    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select group Round' }).click();
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(['Set break']);

    await page.goto('/history');
    const entries = page.getByRole('listitem');
    await expect(entries.filter({ hasText: /Work.*real .*Done/ })).toHaveCount(2);
    await expect(entries.filter({ hasText: /Rest.*real .*Done/ })).toHaveCount(1);
  });

  test('starts a repeating task at round 1 again after a run completes it', async ({ page }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    const groupId = randomUUID();
    await createAccount(page, 'loops-repeat-run@example.com');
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
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    await expect(current.getByText('1 of 2', { exact: true })).toBeVisible();
    await done.click();
    await expect(current.getByText('2 of 2', { exact: true })).toBeVisible();
    await done.click();
    await expect(page.getByRole('heading', { name: 'Morning routine complete' })).toBeVisible();
    await expect
      .poll(async () => (await readGroupedTask(page, task)).steps[0])
      .toMatchObject({ status: 'ready', finishedRounds: 0 });

    await startRoutine(page, 'Morning routine');

    await expect(current.getByText('Step 1 of 2')).toBeVisible();
    await expect(current.getByText('1 of 2', { exact: true })).toBeVisible();
  });

  test('saves each loop finished without a connection once', async ({ page, context }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    await createAccount(page, 'loops-offline@example.com');
    const task = await addTabata(page, 3);
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');
    await expect(current.getByText('Step 1 of 7')).toBeVisible();

    await context.setOffline(true);
    for (const step of [1, 2, 3]) {
      await expect(current.getByText(`Step ${step} of 7`)).toBeVisible();
      await done.click();
    }
    await expect(current.getByText('Step 4 of 7')).toBeVisible();
    await context.setOffline(false);

    await expect
      .poll(
        async () => (await readGroupedTask(page, task)).steps.map(step => step.finishedRounds),
        { timeout: 20_000 }
      )
      .toEqual([2, 1, 0]);
    await stopRun(page, 'Morning routine');
    await page.goto('/history');
    const entries = page.getByRole('listitem');
    await expect(entries.filter({ hasText: /Work.*real .*Done/ })).toHaveCount(2);
    await expect(entries.filter({ hasText: /Rest.*real .*Done/ })).toHaveCount(1);
  });

  test('shows the round in the step list in the first, middle, and last round, and checks off only finished lines', async ({
    page,
  }) => {
    const current = page.getByRole('region', { name: 'Current step' });
    const done = page.getByRole('button', { name: 'Done', exact: true });
    const sheet = page.getByRole('dialog', { name: 'Morning routine steps' });
    const rows = sheet.getByRole('listitem');
    await createAccount(page, 'loops-list@example.com');
    const task = await addTabata(page, 3);
    await addRoutine(page, 'Morning routine', [task]);
    await startRoutine(page, 'Morning routine');

    for (const round of [1, 2, 3]) {
      await expect(current.getByText(`${round} of 3`, { exact: true })).toBeVisible();
      await done.click();
      await expect(current.getByRole('heading', { name: 'Rest' })).toBeVisible();
      await page.getByRole('button', { name: /^Morning routine/ }).click();
      await expect(rows).toHaveCount(6);
      await expect(rows.nth(2)).toContainText('Round');
      await expect(rows.nth(2)).toContainText(`${round} of 3`);
      await expect(rows.nth(3).getByLabel('Done')).toBeVisible();
      await expect(rows.nth(4)).toHaveAttribute('aria-current', 'step');
      await expect(sheet.getByLabel('Done')).toHaveCount(1);
      await sheet.getByRole('button', { name: 'Close steps' }).click();
      await expect(sheet).toBeHidden();
      await done.click();
    }

    await expect(current.getByRole('heading', { name: 'Set break' })).toBeVisible();
    await page.getByRole('button', { name: /^Morning routine/ }).click();
    await expect(rows.nth(2).getByLabel('Done')).toBeVisible();
  });
});

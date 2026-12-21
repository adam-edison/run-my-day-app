import { randomUUID } from 'node:crypto';

import { createAccount } from './_fixtures/account';
import { historyField, openHistoryEntry } from './_fixtures/history';
import { addTask, markFirstStepDone } from './_fixtures/routine-run';
import { addTabata, openTask, readGroupedTask, readOutline } from './_fixtures/step-groups';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('groups beside done steps, other groups, and closed tasks', () => {
  test('moves and ungroups a group with a done step, then moves and deletes the done step, and keeps its time in History', async ({
    page,
  }) => {
    const bar = page.getByRole('toolbar', { name: 'Selected steps' });
    await createAccount(page, 'done-step-moves@example.com');
    const task = await addTabata(page, 1);
    await markFirstStepDone(page, task);
    await openTask(page, task);

    await page.getByRole('button', { name: 'Move Round down' }).click();
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Set break', 'Round x 1: Work, Rest']);
    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select group Round' }).click();
    await bar.getByRole('button', { name: 'Ungroup' }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(['Set break', 'Work', 'Rest']);
    expect((await readGroupedTask(page, task)).steps[1]).toMatchObject({
      status: 'done',
      timeSpentSeconds: 60,
    });

    await bar.getByRole('button', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Move Work up' }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(['Work', 'Set break', 'Rest']);
    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select Work' }).click();
    await page.getByRole('button', { name: 'Delete selected steps' }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(['Set break', 'Rest']);

    await page.goto('/history');
    const details = await openHistoryEntry(page, { title: 'Work', change: 'Status changed' });
    await expect(historyField(details, 'Time spent')).toContainText('1 min');
  });

  test('moves a group past another group, and pastes a copy of an empty group', async ({
    page,
  }) => {
    const bar = page.getByRole('toolbar', { name: 'Selected steps' });
    const [warmUp, round, empty] = [randomUUID(), randomUUID(), randomUUID()];
    await createAccount(page, 'group-past-group@example.com');
    const task = await addTask(page, {
      title: 'Workout',
      steps: [
        { title: 'Jog', estimateSeconds: 60, groupId: warmUp },
        { title: 'Work', estimateSeconds: 20, groupId: round },
        { title: 'Rest', estimateSeconds: 10, groupId: round },
      ],
      groups: [
        { id: warmUp, name: 'Warm-up', loopCount: 2, position: 0 },
        { id: round, name: 'Round', loopCount: 8, position: 1 },
        { id: empty, name: 'Later', loopCount: 5, position: 3 },
      ],
    });
    await openTask(page, task);

    await page.getByRole('button', { name: 'Move Round up' }).click();
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Round x 8: Work, Rest', 'Warm-up x 2: Jog', 'Later x 5: ']);

    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select group Later' }).click();
    await bar.getByRole('button', { name: 'Copy' }).click();
    await bar.getByRole('button', { name: 'Paste' }).click();
    await page.getByRole('button', { name: 'Paste at the end' }).click();
    await expect
      .poll(() => readOutline(page, task))
      .toEqual(['Round x 8: Work, Rest', 'Warm-up x 2: Jog', 'Later x 5: ', 'Later x 5: ']);
  });

  for (const { status, label } of [
    { status: 'canceled', label: 'Canceled' },
    { status: 'archived', label: 'Archived' },
  ]) {
    test(`shows a group on a task with the status ${label} with none of its controls working`, async ({
      page,
    }) => {
      const roundId = randomUUID();
      await createAccount(page, `group-${status}@example.com`);
      const task = await addTask(page, {
        title: 'Tabata',
        steps: [{ title: 'Work', estimateSeconds: 20, groupId: roundId }],
        groups: [{ id: roundId, name: 'Round', loopCount: 8, position: 0 }],
        status,
      });
      await openTask(page, task);

      await expect(page.getByRole('button', { name: `Status, ${label}` })).toBeVisible();
      await expect(page.getByRole('textbox', { name: 'Group name' })).not.toBeEditable();
      await expect(
        page.getByRole('button', { name: 'Change the loop count of Round, 8 loops' })
      ).toBeDisabled();
      await expect(page.getByRole('button', { name: 'Add group' })).toBeDisabled();
    });
  }
});

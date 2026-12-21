import { createAccount } from './_fixtures/account';
import { historyRow } from './_fixtures/history';
import { addRoutine, addTask } from './_fixtures/routine-run';
import { addTabata, dragRow, openTask, readOutline, setGroupLoops } from './_fixtures/step-groups';
import { openHistory } from './_fixtures/tasks';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('step groups in History, the outline, and saves', () => {
  test('records a rename and a loop change as one edit of the group, and a step moved into it as an edit of the task only', async ({
    page,
  }) => {
    const saved = page.getByText('All changes saved');
    await createAccount(page, 'group-history@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);
    await page.getByRole('textbox', { name: 'Group name' }).fill('Set');
    await setGroupLoops(page, { name: 'Set', from: 8, to: 4 });
    await expect(saved).toBeVisible();
    await openHistory(page);
    await expect(historyRow(page, { title: 'Set', change: 'Edited' })).toHaveCount(1);

    await openTask(page, task);
    await page.getByRole('button', { name: 'Expand Set' }).click();
    await dragRow(page, { name: 'Set break', to: 'Rest', offset: 0 });
    await expect.poll(() => readOutline(page, task)).toEqual(['Set x 4: Work, Set break, Rest']);
    await openHistory(page);
    await expect(historyRow(page, { title: 'Tabata', change: 'Edited' })).toHaveCount(2);
    await expect(historyRow(page, { title: 'Set', change: 'Edited' })).toHaveCount(1);

    await openTask(page, task);
    await page.getByRole('button', { name: 'Select steps' }).click();
    await page.getByRole('checkbox', { name: 'Select group Set' }).click();
    await page.getByRole('button', { name: 'Ungroup' }).click();
    await expect.poll(() => readOutline(page, task)).toEqual(['Work', 'Set break', 'Rest']);
    await page.getByRole('button', { name: 'Done', exact: true }).click();
    await openHistory(page);
    await expect(historyRow(page, { title: 'Set', change: 'Deleted' })).toHaveCount(1);
  });

  test('shows a group once in the outline with its loops and total time', async ({ page }) => {
    const dialog = page.getByRole('dialog', { name: 'Outline' });
    await createAccount(page, 'group-outline@example.com');
    const task = await addTabata(page, 8);
    const routineId = await addRoutine(page, 'Morning routine', [task]);

    for (const address of [`/tasks/${task.id}`, `/routines/${routineId}`]) {
      await page.goto(address);
      await page.getByRole('button', { name: 'Outline', exact: true }).click();
      const line = dialog.getByRole('button', { name: 'Round, Step group' });
      await expect(line).toHaveCount(1);
      await expect(line).toContainText('× 8');
      await expect(line).toContainText('4 min');
      await expect(dialog.getByRole('button', { name: 'Work, Step', exact: true })).toHaveCount(1);
      await dialog.getByRole('button', { name: 'Close outline' }).click();
      await expect(dialog).toBeHidden();
    }
  });

  test('sends a group change made without a connection, and keeps one that the server failed to save', async ({
    page,
    context,
  }) => {
    await createAccount(page, 'group-offline@example.com');
    const task = await addTabata(page, 8);
    await openTask(page, task);
    await expect(page.getByRole('button', { name: 'Expand Round' })).toBeVisible();

    await context.setOffline(true);
    await setGroupLoops(page, { name: 'Round', from: 8, to: 5 });
    await expect(page.getByText('× 5')).toBeVisible();
    await context.setOffline(false);
    await expect
      .poll(() => readOutline(page, task), { timeout: 20_000 })
      .toEqual(['Round x 5: Work, Rest', 'Set break']);

    await page.route('**/rpc/tasks/update', route => route.fulfill({ status: 500, body: '{}' }), {
      times: 1,
    });
    await page.getByRole('textbox', { name: 'Group name' }).fill('Set');
    await expect
      .poll(() => readOutline(page, task), { timeout: 20_000 })
      .toEqual(['Set x 5: Work, Rest', 'Set break']);
  });

  test('refuses group loops that make a routine with the task longer than 24 hours', async ({
    page,
  }) => {
    await createAccount(page, 'group-routine-limit@example.com');
    const task = await addTabata(page, 8);
    const sleep = await addTask(page, {
      title: 'Sleep',
      steps: [{ title: 'Sleep', estimateSeconds: 82_800 }],
    });
    await addRoutine(page, 'Day', [task, sleep]);
    await openTask(page, task);

    await setGroupLoops(page, { name: 'Round', from: 8, to: 200 });

    await expect(page.getByText(/^Day would be longer than 24 hours/)).toBeVisible();
    expect(await readOutline(page, task)).toEqual(['Round x 8: Work, Rest', 'Set break']);
  });
});

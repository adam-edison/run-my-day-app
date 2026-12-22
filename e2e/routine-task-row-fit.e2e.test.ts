import { createAccount } from './_fixtures/account';
import { isBoxLeftOf, isEachInside, isPageInsideScreenWidth } from './_fixtures/boxes';
import { dayFromToday, toIsoDate } from './_fixtures/dates';
import { addRoutine, addTask } from './_fixtures/routine-run';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 } });

test.describe('a task row inside a routine', () => {
  test('keeps a long overdue date and a long step total apart and inside the row at 393 and 360 pixels', async ({
    page,
  }) => {
    const lastYear = dayFromToday(-400);
    const steps = Array.from({ length: 12 }, (_, index) => ({
      title: `Step ${index + 1}`,
      estimateSeconds: index === 0 ? 480 : 450,
    }));
    await createAccount(page, 'routine-row-fit@example.com');
    const task = await addTask(page, {
      title: 'Clean the garage',
      due: { date: toIsoDate(lastYear), time: '08:00', isOptional: false },
      steps,
    });
    const routineId = await addRoutine(page, 'Weekend', [task]);
    await page.goto(`/routines/${routineId}`);
    const row = page.getByRole('link', { name: 'Clean the garage', exact: true });
    const list = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const due = row.getByRole('img', { name: /, overdue$/ });
    const total = row.getByText('12 steps · 1 h 30 min 30 s', { exact: true });
    await expect(total).toBeVisible();

    for (const width of [393, 360]) {
      await page.setViewportSize({ width, height: 659 });
      await page.reload();
      await expect(due).toBeVisible();
      expect(await isEachInside(row, list)).toBe(true);
      expect(await isEachInside(due, row)).toBe(true);
      expect(await isEachInside(total, row)).toBe(true);
      expect(isBoxLeftOf(await due.boundingBox(), await total.boundingBox())).toBe(true);
      expect(await isPageInsideScreenWidth(page)).toBe(true);
    }
  });
});

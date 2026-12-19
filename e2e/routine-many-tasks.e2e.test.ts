import { isInsideScreen } from './_fixtures/boxes';
import { openRoutineWithTasks } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

test.use({ viewport: { width: 393, height: 659 }, hasTouch: true });

test.describe('routine with many tasks', () => {
  test('adds sixteen tasks at phone size, keeps the add field and bar reachable, and opens a task by touch', async ({
    page,
  }) => {
    const titles = Array.from({ length: 16 }, (_, index) => `Task ${index + 1}`);
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const field = page.getByRole('button', { name: 'Add a task or routine' });
    await openRoutineWithTasks(page, 'routine-many-tasks@example.com', titles);

    await expect(
      page.getByRole('form', { name: 'Edit routine' }).getByText('16 tasks · 16 steps · 1 h 20 min')
    ).toBeVisible();
    await expect(entries.getByRole('listitem')).toHaveCount(16);

    await field.scrollIntoViewIfNeeded();

    await expect(field).toBeInViewport();
    await expect
      .poll(() => isInsideScreen(page, page.getByRole('toolbar', { name: 'Routine actions' })))
      .toBe(true);

    await entries.getByRole('link', { name: 'Task 12', exact: true }).tap();

    await expect(page.getByLabel('Title', { exact: true })).toHaveValue('Task 12');
  });
});

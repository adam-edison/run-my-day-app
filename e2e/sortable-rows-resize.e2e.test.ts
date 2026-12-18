import { isEachAsWideAs, isPageInsideScreenWidth } from './_fixtures/boxes';
import { openRoutineWithTasks } from './_fixtures/routines';
import { expect, test } from './_fixtures/test-with-server';

const desktop = { width: 1280, height: 800 };
const phone = { width: 393, height: 659 };
const shrinkThenGrowThenShrink = [phone, desktop, phone];

test.describe('sortable rows after a window resize', () => {
  test('keeps routine editor rows and step rows as wide as their list after shrinking and growing', async ({
    page,
  }) => {
    const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
    const entryRows = entries.getByRole('listitem');
    const steps = page.getByRole('list', { name: 'Steps' });
    const stepRows = steps.getByRole('listitem');
    await page.setViewportSize(desktop);
    await openRoutineWithTasks(page, 'sortable-resize@example.com', [
      'Make the bed',
      'Drink water',
    ]);
    await expect(entryRows).toHaveCount(2);
    await expect.poll(() => isEachAsWideAs(entryRows, entries)).toBe(true);

    for (const viewport of shrinkThenGrowThenShrink) {
      await page.setViewportSize(viewport);
      await expect.poll(() => isEachAsWideAs(entryRows, entries)).toBe(true);
      await expect.poll(() => isPageInsideScreenWidth(page)).toBe(true);
    }

    await page.setViewportSize(desktop);
    await entries.getByText('Make the bed', { exact: true }).click();
    await page.getByRole('button', { name: 'Add step' }).click();
    await page.getByRole('button', { name: 'Add step' }).click();
    await expect(stepRows).toHaveCount(3);
    await expect.poll(() => isEachAsWideAs(stepRows, steps)).toBe(true);

    for (const viewport of shrinkThenGrowThenShrink) {
      await page.setViewportSize(viewport);
      await expect.poll(() => isEachAsWideAs(stepRows, steps)).toBe(true);
      await expect.poll(() => isPageInsideScreenWidth(page)).toBe(true);
    }
  });
});

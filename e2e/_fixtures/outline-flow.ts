import { expect, type Page } from '@playwright/test';

import { addRoutineThroughApi, addThroughPicker } from './routines';
import { readOutlineLayout, readPageShift } from './outline-layout';
import { addToSteps, renameItem, setLoops } from './step-list';

export async function createOutlineFixture(page: Page): Promise<void> {
  await addRoutineThroughApi(page, 'Circuit', []);
  await addRoutineThroughApi(page, 'Morning routine', []);
  await page.goto('/routines');
  await expect(page.getByRole('link', { name: 'Circuit' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Morning routine' })).toBeVisible();

  await page.getByRole('link', { name: 'Circuit' }).click();
  await addThroughPicker(page, 'Tabata');
  await expect(page.getByText('Tabata', { exact: true })).toBeVisible();

  await page.getByText('Tabata', { exact: true }).click();
  await renameItem(page, 'Tabata', 'Work');
  await addToSteps(page, 'Step', 'Rest');
  await expect(page.getByText('All changes saved').filter({ visible: true })).toBeVisible();
  await expect(page.getByLabel('Step 2')).toHaveText('Rest');

  await setLoops(page, { name: 'Work', to: 3 });
  await expect(page.getByRole('img', { name: 'Loops: 3' })).toBeVisible();

  await page.getByRole('link', { name: 'Routines' }).click();
  await page.getByRole('link', { name: 'Morning routine' }).click();
  const entries = page.getByRole('list', { name: 'Tasks and routines in this routine' });
  await page.getByRole('button', { name: 'Add a task or routine' }).click();
  await page.getByRole('combobox', { name: 'Task or routine' }).fill('Circuit');
  await page.getByRole('option', { name: 'Add Circuit' }).click();
  await expect(entries.getByText('Circuit', { exact: true })).toBeVisible();
  await addThroughPicker(page, 'Stretch');
  await expect(entries.getByText('Stretch', { exact: true })).toBeVisible();
}

export async function expectOutlineLayout(page: Page): Promise<void> {
  const layout = await readOutlineLayout(page);
  expect(isInside(layout.bar, layout.width, layout.height)).toBe(true);
  expect(isInside(layout.dialog, layout.width, layout.height)).toBe(true);
  expect(layout.barOverflow).toBeLessThanOrEqual(1);
  expect(layout.dialogOverflow).toBeLessThanOrEqual(1);
}

export async function expectPageNotShifted(page: Page, isAtTop: boolean): Promise<void> {
  await page.waitForTimeout(600);
  const shift = await readPageShift(page);
  expect(shift.scrolls).toEqual([0, 0, 0]);
  expect(shift.unexpectedScrolls).toEqual([]);
  if (isAtTop) {
    expect(shift.topBarTop).toBeGreaterThanOrEqual(0);
  }

  expect(shift.barBottom).toBe(shift.height);
}

function isInside(
  box: { left: number; top: number; right: number; bottom: number } | null,
  width: number,
  height: number
): boolean {
  if (!box) {
    return false;
  }
  return box.left >= -1 && box.top >= -1 && box.right <= width + 1 && box.bottom <= height + 1;
}

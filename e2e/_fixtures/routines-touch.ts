import { expect, type Page } from '@playwright/test';

import { readBox } from './boxes';
import { addRoutine, addTask } from './routine-run';
import { holdRowOver } from './step-groups';
import { dragStepByTouch } from './touch';

export async function useRoutineByTouch(page: Page): Promise<void> {
  const name = page.getByRole('textbox', { name: 'Name' });
  const list = page.getByRole('list', { name: 'Tasks and routines in this routine' });
  const rows = list.getByRole('listitem');
  const wash = await addTask(page, { title: 'Wash up', status: 'ready' });
  await addRoutine(page, 'Tidy up', [wash]);
  await addRoutine(page, 'Morning routine', [wash]);
  await page.goto('/routines');

  await page.getByRole('link', { name: 'Morning routine' }).tap();
  await page.getByRole('button', { name: 'Add a task or routine' }).tap();
  await page.getByRole('option', { name: 'Add Tidy up' }).tap();
  await expect(rows).toHaveText([/Wash up/, /Tidy up/]);

  await page.getByRole('link', { name: /^Tidy up, Included routine/ }).tap();
  await expect(name).toHaveValue('Tidy up');
  const trail = page.getByRole('navigation', { name: 'Breadcrumbs' }).filter({ visible: true });
  await trail.getByRole('link', { name: 'Morning routine' }).tap();
  await expect(name).toHaveValue('Morning routine');

  await dragStepByTouch(page, 'Wash up', 'Tidy up');
  await expect(rows).toHaveText([/Tidy up/, /Wash up/]);
  await holdRowOver(page, { name: 'Wash up', to: 'Tidy up', part: 0.6 });
  const held = await readBox(rows.filter({ hasText: 'Wash up' }));
  expect(held.x).toBeGreaterThanOrEqual(0);
  expect(held.x + held.width).toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
  await page.mouse.up();

  await page.getByRole('button', { name: 'More', exact: true }).tap();
  await page.getByRole('menuitem', { name: 'Select', exact: true }).tap();
  await page.getByRole('checkbox', { name: 'Select Wash up' }).tap();
  await page.getByRole('button', { name: 'Remove from routine' }).tap();
  await page.getByRole('button', { name: 'Done', exact: true }).tap();
  await expect(rows).toHaveText([/Tidy up/]);
}
